import {drawStage02Monster} from '../core/stage02MonsterSprite.js';
import {isDashInvincible,applyPlayerDamage} from '../core/playerDamage.js';
import {createDashEffects,clearDashEffects,updateDashEffects,drawDashEffects} from '../core/dashEffects.js';
import {resetJump,updateJump,afterLanding,applyJumpCut} from '../core/playerJump.js';
import {touchMarkup,bindTouchControls} from '../core/touchControls.js';
import {drawBoss,bossAttackEffect,drawBossEffect} from '../core/bossSprite.js';
import {updateBoss} from '../systems/bossCombat.js';
import {damageNumber,drawDamageNumber} from '../core/damageNumber.js';
import {setMusic,sfx,setGamePaused} from '../core/audio.js';
import {paintBackground,paintFloor,paintPlatform,paintHeal,paintChest,paintPortal,paintDanger,shadow} from '../core/environment.js';
import {animate,drawHero} from '../core/sprite.js';
import {attackEffect,impactEffect,drawEffect} from '../core/effects.js';
import {show,screen,onLeave,setChrome,showAudioSettings,openModal,closeModal} from '../scene.js';
import {CONFIG as C} from '../config.js';
import {GARBAGE as G,WEAPONS as W,MONSTERS as M,BOSSES as B,CATEGORIES as CAT} from '../data.js';
import {keys,pressed,clearInput,consumeJumpPress} from '../core/input.js';
import {near,clamp,land} from '../core/collision.js';
import {bindQuizKeyboard} from '../core/quizKeyboard.js';
import {hit} from '../systems/combat.js';
import {question} from '../systems/quiz.js';

const monsterSources={
  newspaper:new URL('../../img/monsters/newspaper.png',import.meta.url).href,
  cardboard:new URL('../../img/monsters/cardboard.png',import.meta.url).href,
  tissue:new URL('../../img/monsters/tissue.png',import.meta.url).href,
  wrapper:new URL('../../img/monsters/wrapper.png',import.meta.url).href
};
const monsterImages=new Map();
function img(src){if(!monsterImages.has(src)){const i=new Image();i.src=src;monsterImages.set(src,i)}return monsterImages.get(src)}
function getMonsterImage(type){return img(monsterSources[type]||new URL(`../../img/monsters/${type}.png`,import.meta.url).href)}


export function battle(level,callbacks){
  show(`<div class="game-wrap"><div class="game-viewport"><canvas id="game" width="1280" height="710"></canvas><div class="stage-center" id="stageCenter"><b>STAGE ${String(level.id).padStart(2,'0')} · ${level.name}</b><span id="left"></span></div><div id="bossHUD" class="boss-hud" hidden><div class="boss-info"><b id="bossName"></b><span id="bossStatus"></span></div><div class="boss-vitals"><div class="boss-meter"><i id="bossFill"></i><span id="bossHP"></span></div><div id="bossWeak" class="boss-attribute" aria-live="polite"><span id="bossCategory" class="boss-category"></span><span class="boss-recommend"><kbd id="bossKey"></kbd><img id="bossWeaponImage" alt=""><span><small>推薦武器</small><strong id="bossWeaponName"></strong></span></span></div></div></div><div class="score-badge" id="score"></div><div class="player-hud"><span id="jumpReady" class="jump-ready" hidden>二段跳就緒</span><div class="hp-meter"><i id="hpFill"></i><span id="hp"></span></div><div class="weapon-dock" id="weapons"></div></div></div>${touchMarkup()}</div>`);
  bindTouchControls(screen);
  setMusic('battle');
  clearInput();
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const bg=new Image();bg.src=level.background;const bossBg=new Image();bossBg.src=level.bossBackground||level.background;
  let map=structuredClone(level.map);
  let p={x:90,y:map.groundY,vy:0,vx:0,grounded:true,coyote:0,jumpBuffer:0,dashTime:0,dashCooldown:0,attackAnim:0,hurtAnim:0,crouch:false,animTime:0,extraJump:false,jumpStarted:false,hp:C.maxHP,dir:1,inv:0};
  const dashVisual=createDashEffects();resetJump(p);
  const jumpReady=document.getElementById('jumpReady');
  let score=0,wi=0,cool=0,phase='small',paused=false,raf=0,last=0,cam=0,fx=[],used=new Set(),stopped=false;
  let enemies=level.monsters.map((m,i)=>({...M[m.type],...level.monsterDefaults,...m,x:m.x,y:m.platform<0?map.groundY:map.platforms[m.platform].y,home:m.x,platform:m.platform,maxHP:m.hp??level.monsterDefaults?.hp??M[m.type].hp,seed:i,cd:0}));
  let heals=level.heals.map(a=>({...a,y:map.groundY})),chests=level.chests.map(a=>({...a,y:map.groundY}));
  let boss=null,worldTime=0,pending=null,stepSound=0,victoryDelay=0,modalKeyCleanup=()=>{};
  const weaponsEl=document.getElementById('weapons');
  function pauseForDialog(open){if(paused)return;paused=true;clearInput();open(()=>{paused=false;clearInput()})}
  setChrome({onHome:callbacks.exit,onRecord:()=>pauseForDialog(callbacks.records),onSound:()=>pauseForDialog(showAudioSettings),onPause:pause,pauseEnabled:true});

  function hud(){
    document.getElementById('hp').textContent=`HP ${p.hp}/${C.maxHP}`;
    document.getElementById('hpFill').style.width=(p.hp/C.maxHP*100)+'%';
    document.getElementById('score').textContent=`分數 ${score}`;
    document.getElementById('left').textContent=phase==='small'?`剩餘小怪 ${enemies.filter(e=>e.hp>0).length}`:`BOSS 戰：${boss?.name||''}`;
    document.getElementById('stageCenter').hidden=phase==='boss';
    document.getElementById('bossHUD').hidden=phase!=='boss';
    const cat=boss?G[boss.garbageId].category:null;
    if(boss){
      document.getElementById('bossName').textContent=boss.name;
      const weak=document.getElementById('bossWeak');
      const recommended=level.weapons.map((id,i)=>({id,i})).filter(({id})=>G[W[id].garbageId].category===cat);
      const chosen=recommended.find(({i})=>i===wi)||recommended[0];
      const rec=recommended.map(({id,i})=>`${i+1} ${W[id].name}`).join(' / ');
      document.getElementById('bossCategory').textContent=`當前：${CAT[cat].name}`;
      document.getElementById('bossKey').textContent=chosen?String(chosen.i+1):'—';
      const icon=document.getElementById('bossWeaponImage');icon.hidden=!chosen;if(chosen)icon.src=`assets/img/weapons/${chosen.id}.png`;
      document.getElementById('bossWeaponName').textContent=chosen?W[chosen.id].name:'任意武器';
      weak.setAttribute('data-match',String(recommended.some(({i})=>i===wi)));weak.style.setProperty?.('--category-color',CAT[cat].color);
      weak.setAttribute('aria-label',`當前屬性 ${CAT[cat].name}，推薦武器 ${rec}`);
      document.getElementById('bossStatus').textContent=boss.hp/boss.maxHP<=(boss.ultimateThreshold??.2)?'危險 · 殘血階段':'';
      document.getElementById('bossHP').textContent=`${boss.hp} / ${boss.maxHP}`;document.getElementById('bossFill').style.width=(boss.hp/boss.maxHP*100)+'%';
    }
    weaponsEl.innerHTML=level.weapons.map((id,i)=>{const w=W[id],category=G[w.garbageId].category,recommended=cat===category;return `<button class="weapon-btn ${i===wi?'active':''} ${recommended?'recommended':''}" data-w="${i}" aria-label="${i+1} ${w.name}${recommended?' 推薦武器':''}"><img src="assets/img/weapons/${id}.png" alt=""><span><b>${i+1}. ${w.name}</b><small>${CAT[category].name} · ${w.attackType==='projectile'?'遠攻':'近戰'}</small></span>${recommended?'<span class="recommend-tag">推薦</span>':''}</button>`}).join('');
    weaponsEl.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(wi!==+b.dataset.w){wi=+b.dataset.w;sfx('switch');hud()}b.blur?.()});
  }
  hud();

  function modal(title,body,setup){
    paused=true;clearInput();
    const el=document.createElement('div');el.className='overlay';
    el.innerHTML=`<div class="dialog"><h2>${title}</h2>${body}</div>`;screen.append(el);
    setup(el,()=>{modalKeyCleanup();modalKeyCleanup=()=>{};el.remove();paused=false;clearInput()});
  }
  function pause(){
    if(paused||stopped)return;
    paused=true;clearInput();setGamePaused(true);
    openModal('<h2>遊戲暫停</h2><p>背景音樂及操作音效已暫時靜音。</p><div class="dialog-actions"><button id="resume">繼續遊戲</button><button id="quit">返回首頁</button></div>',()=>{paused=false;clearInput();setGamePaused(false)});
    document.getElementById('resume').onclick=()=>closeModal();
    document.getElementById('quit').onclick=callbacks.exit;
  }
  function quiz(ch){
    const q=question(ch.questionIds,used);ch.used=true;if(!q)return;
    used.add(q.id);sfx('chest');
    modal('知識寶箱 · 答對可加分',`<p>${q.question}</p><div class="quiz-key-hint"><kbd>1</kbd>～<kbd>4</kbd> 選擇答案 <span>·</span> <kbd>Enter</kbd> 繼續戰鬥</div><div class="quiz-options">${q.options.map((o,i)=>`<button data-a="${i}"><kbd>${i+1}</kbd><span>${o}</span></button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button id="continue" hidden>繼續戰鬥 <kbd>Enter</kbd></button>`,(el,close)=>{
      let answered=false;
      const options=[...el.querySelectorAll('[data-a]')],next=el.querySelector('#continue');
      function choose(index){
        if(answered||!options[index])return;
        answered=true;
        const ok=index===q.answer;sfx(ok?'correct':'wrong');if(ok)score+=C.score.chest;
        options.forEach((b,i)=>{b.disabled=true;b.classList.toggle('answer-correct',i===q.answer);b.classList.toggle('answer-wrong',i===index&&!ok)});
        el.querySelector('.feedback').textContent=(ok?`回答正確，+${C.score.chest} 分。`:'答錯了，這題不加分。正確答案：'+q.options[q.answer]+'。')+q.explanation;
        next.hidden=false;hud();next.focus?.();
      }
      options.forEach((b,i)=>b.onclick=()=>choose(i));
      next.onclick=()=>{if(answered)close()};
      modalKeyCleanup=bindQuizKeyboard({choose,confirm:()=>next.click(),isAnswered:()=>answered});
    });
  }
  function startBoss(){
    phase='boss';setMusic('boss');
    const spec=typeof level.boss==='string'?{type:level.boss}:level.boss;
    const d={...C.bossDefaults,...B[spec.type],...spec};
    map={width:1280,groundY:570,platforms:[]};
    p.x=100;p.y=570;p.vy=0;p.vx=0;p.grounded=true;p.dropPlatform=null;resetJump(p);clearDashEffects(dashVisual);p.dashTime=0;jumpReady.hidden=true;p.hp=Math.min(C.maxHP,p.hp+d.entryHeal);p.inv=1;
    cam=0;pending=null;fx=[];p.attackAnim=0;
    boss={...d,x:920,y:570,maxHP:d.hp,garbageId:d.phases[0],dir:-1,cd:1.25,activeAttack:null,nextRegular:'normal',ultimateUsed:false,hurtTime:0};
    heals=[];chests=[];hud();
  }
  function attack(){
    const id=level.weapons[wi],w=W[id];
    if(cool>0||p.attackAnim>0)return;
    const ranged=w.attackType==='projectile',duration=ranged?.6:.42;
    cool=Math.max(duration,w.cooldown/1000);p.attackAnim=duration;p.attackKind=ranged?'skill':'attack';p.attackDir=p.dir;p.anim=p.attackKind;p.animTime=0;
    sfx(ranged?'skill':'attack');pending={id,w,skill:false,dir:p.dir,delay:ranged?.23:.15,phase};
  }
  function releaseAttack(a){
    const {id,w,skill,dir}=a,range=w.range*(skill?1.18:1);
    const targets=(phase==='small'?enemies:[boss]).filter(e=>e&&e.hp>0&&Math.abs(e.y-p.y)<(phase==='boss'?118:88)&&Math.abs(e.x-p.x)<=range&&(e.x-p.x)*dir>=-15).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
    const target=targets[0];
    const projectile=w.attackType==='projectile';
    const duration=projectile?Math.max(.16,Math.min(.34,(target?Math.abs(target.x-p.x):range)/900)):.28;
    fx.push(attackEffect({x:p.x+dir*28,y:p.y-(p.crouch?28:46),dir,category:G[w.garbageId].category,range,skill,projectile,duration,target}));
    if(target)fx.push({kind:'pendingHit',target,id,skill,phase,ttl:projectile?duration*.8:.045});
  }
  function resolveHit(f){
    const t=f.target;if(!t||t.hp<=0||phase!==f.phase)return;
    const before=t.hp,r=hit(t,f.id,f.skill,{allowWrongKill:phase==='boss'});if(phase==='boss')boss.hurtTime=.24;else if(level.id===2)t.hurtTime=.24;sfx(r.correct?'hit':'wrong');
    fx.push(impactEffect(t.x,t.y-(phase==='boss'?86:42),f.skill));
    fx.push(damageNumber(t.x,t.y-(phase==='boss'?220:112),before-t.hp,r.correct));
    if(t.hp===0){sfx('defeat');score+=phase==='small'?C.score.monster:C.score.boss;hud();if(phase==='boss'){victoryDelay=.85;resetJump(p);p.dashTime=0;clearDashEffects(dashVisual);jumpReady.hidden=true;boss.activeAttack=null;pending=null;clearInput();return}}else if(phase==='boss'){const index=Math.min(boss.phases.length-1,Math.floor((1-boss.hp/boss.maxHP)*boss.phases.length));boss.garbageId=boss.phases[index];hud()}
  }
  function hurt(n){const damage=applyPlayerDamage(p,n,C);if(!damage)return;sfx('hurt');fx.push(damageNumber(p.x,p.y-118,damage,false,true));hud();if(!p.hp){stopped=true;setChrome({onHome:callbacks.exit,onRecord:callbacks.records,onPause:null,pauseEnabled:false});callbacks.lose(score)}}

  function updateDashStatus(){
    const protectedNow=isDashInvincible(p,C),boost=p.dashBoost>0;
    jumpReady.hidden=!(protectedNow||boost);
    jumpReady.setAttribute('data-invincible',String(protectedNow));
    if(jumpReady.hidden)return;
    const label=p.extraJump?(p.jumpStarted?'再按 C / ↑：二段跳':'二段跳就緒'):'二段跳已使用';
    const value=protectedNow?'衝刺無敵'+(boost?' · '+label:''):`${label} · ${p.dashBoost.toFixed(1)}s`;
    if(jumpReady.textContent!==value)jumpReady.textContent=value;
    jumpReady.setAttribute('data-used',String(!p.extraJump));
    jumpReady.style.setProperty?.('--boost-progress',`${boost?100*p.dashBoost/C.dashBoostDuration:100}%`);
  }

  function step(dt){
    worldTime+=dt;if(pressed.has('Escape')){pause();return}
    if(victoryDelay>0){
      victoryDelay-=dt;p.attackAnim=Math.max(0,p.attackAnim-dt);p.vx=0;animate(p,dt);
      fx=fx.filter(f=>f.kind!=='pendingHit'&&(f.ttl-=dt)>0);for(const f of fx)if(f.kind)f.elapsed+=dt;
      if(victoryDelay<=0){stopped=true;callbacks.win(score)}return;
    }
    for(let i=0;i<level.weapons.length;i++)if(pressed.has('Digit'+(i+1))||pressed.has('Numpad'+(i+1))){if(wi!==i){wi=i;sfx('switch');hud()}}
    cool=Math.max(0,cool-dt);p.inv=Math.max(0,p.inv-dt);p.attackAnim=Math.max(0,p.attackAnim-dt);p.hurtAnim=Math.max(0,p.hurtAnim-dt);p.dashTime=Math.max(0,p.dashTime-dt);p.dashCooldown=Math.max(0,p.dashCooldown-dt);
    const dir=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));if(dir)p.dir=dir;
    const downHeld=keys.has('ArrowDown');p.crouch=p.grounded&&downHeld;
    updateJump(p,map,dt,{jumpPressed:consumeJumpPress(),downHeld,dashPressed:pressed.has('KeyZ')},C,sfx);
    const target=dir*(p.crouch?C.crouchSpeed:C.speed),rate=dir?(p.grounded?C.acceleration:C.airAcceleration):C.deceleration;
    p.vx+=clamp(target-p.vx,-rate*dt,rate*dt);if(p.dashTime>0)p.vx=p.dir*C.dash;p.x=clamp(p.x+p.vx*dt,20,map.width-20);
    const wasGrounded=p.grounded,old=p.y;applyJumpCut(p,keys.has('KeyC')||keys.has('ArrowUp'),C);p.vy=Math.min(C.fallMax,p.vy+C.gravity*dt);p.y+=p.vy*dt;p.grounded=false;land(p,old,map);if(p.y>map.groundY){p.y=map.groundY;p.vy=0;p.grounded=true}afterLanding(p,wasGrounded);updateDashStatus();
    if(pending){pending.delay-=dt;if(pending.delay<=0){const a=pending;pending=null;if(a.phase===phase)releaseAttack(a)}}
    if(keys.has('KeyX'))attack();if(stopped)return;

    if(phase==='small'){
      for(const e of enemies){
        if(e.hp<=0)continue;const oldX=e.x;e.hurtTime=Math.max(0,(e.hurtTime||0)-dt);const plat=e.platform<0?{x:0,width:map.width}:map.platforms[e.platform];const spread=e.patrolRange??(e.platform<0?100:65);
        let next=e.home+Math.sin(worldTime*(e.speed/65)+e.seed)*spread;if(e.ai==='chase'&&Math.abs(e.x-p.x)<180&&Math.abs(e.y-p.y)<55)next=e.x+Math.sign(p.x-e.x)*e.speed*dt;next=clamp(next,plat.x+22,plat.x+plat.width-22);
        if(!enemies.some(o=>o!==e&&o.hp>0&&Math.abs(o.y-e.y)<10&&Math.abs(o.x-next)<(e.spacing??76)))e.x=next;
        e.visualSpeed=(e.x-oldX)/dt;if(Math.abs(e.visualSpeed)>3)e.visualDir=Math.sign(e.visualSpeed);
        if(near(p,e,42,p.crouch?30:44))hurt(e.damage);if(stopped)return;
      }
      for(const h of heals)if(!h.used&&p.hp<C.maxHP&&near(p,h)){p.hp=Math.min(C.maxHP,p.hp+h.amount);h.used=true;sfx('heal');hud()}
      for(const ch of chests)if(!ch.used&&near(p,ch)){quiz(ch);break}
      if(!paused&&enemies.every(e=>e.hp<=0)&&p.x>map.width-110)startBoss();
    }else{
      updateBoss(boss,p,dt,{warn:()=>sfx('bossWarn'),fire:(a,didHit)=>{sfx('bossAttack');fx.push(bossAttackEffect(boss,a));if(didHit)hurt(a.damage)}});
      if(stopped)return;
    }
    stepSound=Math.max(0,stepSound-dt);if(p.grounded&&!p.crouch&&p.dashTime<=0&&Math.abs(p.vx)>80&&stepSound===0){sfx('step');stepSound=.28}animate(p,dt);updateDashEffects(dashVisual,p,dt,C.dashVisual);
    cam+=(clamp(p.x-480,0,Math.max(0,map.width-1280))-cam)*(1-Math.exp(-C.cameraEase*dt));
    const current=fx;fx=[];
    for(const f of current){
      f.ttl-=dt;
      if(f.kind==='pendingHit'){if(f.ttl<=0)resolveHit(f);else fx.push(f);if(stopped)return}
      else if(f.ttl>0){if(f.kind)f.elapsed+=dt;fx.push(f)}
    }
  }

  function text(s,x,y,size=18,color='#263c33'){ctx.fillStyle=color;ctx.font=`bold ${size}px Noto Sans TC, system-ui`;ctx.textAlign='center';ctx.fillText(s,x,y)}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function bar(x,y,w,r){rect(x,y,w,8,'#34443d');rect(x,y,w*clamp(r,0,1),8,'#e36a65')}
  function drawEntity(image,x,y,size){if(image.complete&&image.naturalWidth)ctx.drawImage(image,x-size/2,y-size,size,size);else{ctx.fillStyle='#7fb';ctx.fillRect(x-size/2,y-size,size,size)}}

  function draw(){
    paintBackground(ctx,phase==='boss'?bossBg:bg,map,cam,worldTime,phase==='boss');
    ctx.save();ctx.translate(-cam,0);
    paintFloor(ctx,map,cam,phase==='boss');map.platforms.forEach((s,i)=>paintPlatform(ctx,s,i));
    for(const h of heals)if(!h.used)paintHeal(ctx,h.x,h.y,worldTime);
    for(const ch of chests)if(!ch.used)paintChest(ctx,ch.x,ch.y,worldTime);
    if(phase==='small'){
      paintPortal(ctx,map.width-55,map.groundY,enemies.every(e=>e.hp<=0),worldTime);
      for(const e of enemies)if(e.hp>0){const bob=e.ai==='jump'?Math.abs(Math.sin(worldTime*3.3+e.seed))*8:Math.sin(worldTime*4+e.seed)*1.6;shadow(ctx,e.x,e.y,53);if(level.id!==2||!drawStage02Monster(ctx,e,worldTime,bob))drawEntity(getMonsterImage(e.type),e.x,e.y-bob,92);bar(e.x-28,e.y-88-bob,56,e.hp/e.maxHP);ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=3;text(G[e.garbageId].name,e.x,e.y-99-bob,14);ctx.restore()}
    }else{
      shadow(ctx,boss.x,boss.y,160);
      const a=boss.activeAttack;if(a?.stage==='windup'){const center=a.type==='ultimate'?boss.x:boss.x+a.dir*(a.range-22)/2;const radius=a.type==='ultimate'?a.range:(a.range+22)/2;paintDanger(ctx,center,boss.y,radius,worldTime);text('！'+a.name,boss.x,boss.y-270,22,'#fff1bd')}
      drawBoss(ctx,boss,worldTime);
    }
    shadow(ctx,p.x,p.y,45);drawDashEffects(ctx,dashVisual,p,worldTime,C);ctx.save();if(p.hurtAnim>0)ctx.filter='brightness(1.18)';drawHero(ctx,p);ctx.restore();
    for(const f of fx){if(f.kind==='damageNumber')continue;if(f.kind==='bossAttackSprite'){drawBossEffect(ctx,f);continue;}if(f.kind==='attackSprite'||f.kind==='impactSprite'||f.kind==='bossPaperWave')drawEffect(ctx,f);else if(!f.kind)text(f.text,f.x,f.y-(1-f.ttl)*12,18,f.color)}
    for(const f of fx)if(f.kind==='damageNumber')drawDamageNumber(ctx,f);
    ctx.restore();
  }

  function loop(t){if(stopped)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;if(!paused){let left=dt;while(left>0&&!paused&&!stopped){const sub=Math.min(left,1/120);step(sub);pressed.clear();left-=sub}}if(stopped)return;draw();raf=requestAnimationFrame(loop)}
  raf=requestAnimationFrame(loop);
  onLeave(()=>{stopped=true;cancelAnimationFrame(raf);modalKeyCleanup();clearInput();setGamePaused(false);setChrome({onHome:callbacks.exit,onRecord:callbacks.records,onPause:null,pauseEnabled:false})});
}
