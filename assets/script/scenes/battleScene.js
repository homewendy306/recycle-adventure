import {isDeviceSuspended} from '../core/mobile.js';
import {playerContact,projectileTouches,meleeTouches,updateRoamer,advanceBoomerang,boomerangTouches,thrustTouches,thrustGrip,lampPose} from '../core/skillPhysics.js';
import {drawThrown,drawSwing,drawBoomerang,drawThrust} from '../core/skillArt.js';
import {drawStage02Monster,drawStage03Monster} from '../core/stage02MonsterSprite.js';
import {isDashInvincible,applyPlayerDamage} from '../core/playerDamage.js';
import {createDashEffects,clearDashEffects,updateDashEffects,drawDashEffects} from '../core/dashEffects.js';
import {resetJump,updateJump,afterLanding,applyJumpCut} from '../core/playerJump.js';
import {touchMarkup,bindTouchControls} from '../core/touchControls.js';
import {drawBoss,bossAttackEffect,drawBossEffect,bossForm,preloadBossReassembly,BOSS_FORM_CHANGE_SECONDS} from '../core/bossSprite.js';
import {updateBoss} from '../systems/bossCombat.js';
import {damageNumber,drawDamageNumber} from '../core/damageNumber.js';
import {setMusic,sfx,setGamePaused} from '../core/audio.js';
import {paintBackground,paintFloor,paintPlatform,paintHeal,paintChest,paintPortal,paintDanger,shadow} from '../core/environment.js';
import {animate,drawHero} from '../core/sprite.js';
import {impactEffect,drawEffect,groundMotion,drawGroundMotion} from '../core/effects.js';
import {show,screen,onLeave,setChrome,showAudioSettings,openModal,closeModal} from '../scene.js';
import {CONFIG as C} from '../config.js';
import {GARBAGE as G,WEAPONS as W,MONSTERS as M,BOSSES as B,CATEGORIES as CAT} from '../data.js';
import {keys,pressed,clearInput,consumeJumpPress} from '../core/input.js';
import {near,clamp,land} from '../core/collision.js';
import {bindQuizKeyboard} from '../core/quizKeyboard.js';
import {hit} from '../systems/combat.js';
import {question} from '../systems/quiz.js';
import {applyChestReward,CHEST_ATTACK_MULTIPLIER,mountChestSlots} from '../systems/chestSlots.js';

const monsterSources={
  newspaper:new URL('../../img/monsters/newspaper.png',import.meta.url).href,
  cardboard:new URL('../../img/monsters/cardboard.png',import.meta.url).href,
  tissue:new URL('../../img/monsters/tissue.png',import.meta.url).href,
  wrapper:new URL('../../img/monsters/wrapper.png',import.meta.url).href
};
const monsterImages=new Map();
function img(src){if(!monsterImages.has(src)){const i=new Image();i.src=src;monsterImages.set(src,i)}return monsterImages.get(src)}
function getMonsterImage(type){return img(monsterSources[type]||new URL(`../../img/monsters/${type}.png`,import.meta.url).href)}

function randomizeMonsters(level,map){
  const list=level.monsters.map(monster=>({...monster}));
  const ordered=list.map((monster,index)=>({monster,index})).sort((a,b)=>a.monster.x-b.monster.x);
  const minGap=Math.max(95,(level.monsterDefaults?.spacing??84)-10);
  const margin=34;
  let lastByPlatform=new Map();
  for(const entry of ordered){
    const m=entry.monster;
    const key=m.platform ?? -1;
    let minX,maxX;
    if(key>=0&&map.platforms[key]){
      const platform=map.platforms[key];
      minX=platform.x+margin;
      maxX=platform.x+platform.width-margin;
    }else{
      minX=130;
      maxX=(map.width??4200)-130;
    }
    const span=Math.max(0,Math.min(170,Math.floor((maxX-minX)/5)));
    let candidate=m.x+(Math.random()*2-1)*span;
    candidate=Math.max(minX,Math.min(maxX,candidate));
    const prev=lastByPlatform.get(key);
    if(prev!==undefined&&candidate-prev<minGap) candidate=Math.min(maxX,prev+minGap+Math.random()*30);
    lastByPlatform.set(key,candidate);
    m.x=Math.round(candidate);
  }
  return list;
}

export function battle(level,callbacks){
  preloadBossReassembly(level.boss?.type);
  show(`<div class="game-wrap"><div class="game-viewport"><canvas id="game" width="1280" height="710"></canvas><div class="stage-center" id="stageCenter"><b>STAGE ${String(level.id).padStart(2,'0')} · ${level.name}</b><span id="left"></span></div><div id="bossHUD" class="boss-hud" hidden><div class="boss-info"><b id="bossName"></b><span id="bossStatus"></span></div><div class="boss-vitals"><div class="boss-meter"><i id="bossFill"></i><span id="bossHP"></span></div><div id="bossWeak" class="boss-attribute" aria-live="polite"><span id="bossCategory" class="boss-category"></span><span class="boss-recommend"><kbd id="bossKey"></kbd><img id="bossWeaponImage" alt=""><span><small>推薦技能</small><strong id="bossWeaponName"></strong></span></span></div></div></div><div class="score-badge" id="score"></div><div class="player-hud"><span id="jumpReady" class="jump-ready" hidden>二段跳就緒</span><span class="chest-effect" id="chestEffect" hidden></span><img class="hud-portrait" src="assets/img/ui/hud-hero-${level.id===3?3:1}.png" alt=""><div class="hud-vitals"><span class="hud-stage-name">${level.name}</span><div class="hp-meter"><i id="hpFill"></i><span id="hp"></span></div></div><div class="weapon-dock" id="weapons"></div></div></div>${touchMarkup(level.weapons)}</div>`);
  const unbindTouch=bindTouchControls(screen);
  setMusic('battle');
  clearInput();
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const bg=new Image();bg.src=level.map.panorama||level.background;const bossBg=new Image();bossBg.src=level.bossBackground||level.background;
  let map=structuredClone(level.map);
  let p={stageId:level.id,x:90,y:map.groundY,vy:0,vx:0,grounded:true,coyote:0,jumpBuffer:0,dashTime:0,dashCooldown:0,attackAnim:0,hurtAnim:0,crouch:false,animTime:0,extraJump:false,jumpStarted:false,hp:C.maxHP,dir:1,inv:0,chestAttackTime:0,chestShieldTime:0};
  const dashVisual=createDashEffects();resetJump(p);
  const jumpReady=document.getElementById('jumpReady');
  let score=0,wi=0,cool=0,phase='small',paused=false,raf=0,last=0,cam=0,fx=[],used=new Set(),stopped=false;
  let enemies=randomizeMonsters(level,map).map((m,i)=>({...M[m.type],...level.monsterDefaults,...m,x:m.x,y:m.platform<0?map.groundY:map.platforms[m.platform].y,home:m.x,platform:m.platform,maxHP:m.hp??level.monsterDefaults?.hp??M[m.type].hp,seed:i,cd:0}));
  let heals=(level.heals??[]).map(a=>({...a,y:map.groundY})),chests=level.chests.map(a=>({...a,y:map.groundY}));
  let boss=null,worldTime=0,pending=null,stepSound=0,victoryDelay=0,modalKeyCleanup=()=>{};
  const weaponsEl=document.getElementById('weapons');
  const chestEffect=document.getElementById('chestEffect');
  const slotSymbols=[...new Set(level.monsters.map(monster=>monster.type))].map(id=>({
    id,name:G[M[id].garbageId].name,
    src:level.id===2||level.id===3?new URL(`../../img/monsters/stage0${level.id}-${id}.png`,import.meta.url).href:getMonsterImage(id).src
  }));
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
      const recommended=level.weapons.map((id,i)=>({id,i})).filter(({id})=>(W[id].battleCategory??G[W[id].garbageId].category)===cat);
      const chosen=recommended.find(({i})=>i===wi)||recommended[0];
      const rec=recommended.map(({i})=>`${i===0?'A 資源回收':'S 一般垃圾'}`).join(' / ');
      const form=bossForm(boss);
      weak.setAttribute('data-form',form.id);
      document.getElementById('bossCategory').textContent=cat==='general'?form.label:`${form.label} · ${CAT[cat].name}`;
      document.getElementById('bossKey').textContent=chosen?(chosen.i===0?'A':'S'):'—';
      const icon=document.getElementById('bossWeaponImage');icon.hidden=!chosen;if(chosen)icon.src=`assets/img/garbage/${chosen.id}.svg`;
      document.getElementById('bossWeaponName').textContent=chosen?(chosen.i===0?'資源回收':'一般垃圾'):'任意技能';
      weak.setAttribute('data-match',String(recommended.some(({i})=>i===wi)));
      weak.setAttribute('aria-label',`${form.label}，分類 ${CAT[cat].name}，推薦技能 ${rec}`);
      document.getElementById('bossStatus').textContent=boss.hp/boss.maxHP<=(boss.ultimateThreshold??.2)?'危險 · 殘血階段':'';
      document.getElementById('bossHP').textContent=`${boss.hp} / ${boss.maxHP}`;document.getElementById('bossFill').style.width=(boss.hp/boss.maxHP*100)+'%';
    }
    screen.querySelectorAll('.touch-actions [data-key]').forEach(btn=>{const i=btn.dataset.key==='KeyA'?0:btn.dataset.key==='KeyS'?1:-1;if(i<0)return;const w=W[level.weapons[i]];btn.classList.toggle('recommended',Boolean(cat&&cat===(w.battleCategory??G[w.garbageId].category)));});
    weaponsEl.innerHTML=level.weapons.map((id,i)=>{const w=W[id],category=w.battleCategory??G[w.garbageId].category,recommended=cat===category;return `<button class="weapon-btn ${i===wi?'active':''} ${recommended?'recommended':''}" data-w="${i}" aria-label="${i===0?'A':'S'} ${i===0?'資源回收':'一般垃圾'}${recommended?' 推薦技能':''}"><kbd class="hud-key">${i===0?'A':'S'}</kbd><img src="assets/img/garbage/${id}.svg" alt=""><span><b>${i===0?'資源回收':'一般垃圾'}</b></span>${recommended?'<span class="recommend-tag">推薦</span>':''}</button>`}).join('');
    weaponsEl.querySelectorAll('button').forEach(b=>b.onclick=()=>{attack(+b.dataset.w);b.blur?.()});
  }
  hud();

  function modal(title,body,setup){
    paused=true;clearInput();
    const el=document.createElement('div');el.className='overlay';
    el.innerHTML=`<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="chestQuizTitle"><h2 id="chestQuizTitle" tabindex="-1">${title}</h2>${body}</div>`;screen.append(el);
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
    modal('知識寶箱',`<p>${q.question}</p><div class="quiz-key-hint"><kbd>1</kbd>～<kbd>4</kbd> 選擇答案 <span>·</span> <kbd>Enter</kbd> 繼續</div><div class="quiz-options">${q.options.map((o,i)=>`<button data-a="${i}"><kbd>${i+1}</kbd><span>${o}</span></button>`).join('')}</div><p class="feedback" aria-live="polite"></p><button id="continue" hidden></button>`,(el,close)=>{
      let correct=null;
      const options=[...el.querySelectorAll('[data-a]')],next=el.querySelector('#continue');
      function choose(index){
        if(correct!==null||!options[index])return;
        correct=index===q.answer;
        sfx(correct?'correct':'wrong');
        if(correct)score+=C.score.chest;
        options.forEach((b,i)=>{b.disabled=true;b.classList.toggle('answer-correct',i===q.answer);b.classList.toggle('answer-wrong',i===index&&!correct)});
        el.querySelector('.feedback').textContent=(correct?`回答正確，+${C.score.chest} 分。`:'答錯了。正確答案：'+q.options[q.answer]+'。')+q.explanation;
        next.innerHTML=`${correct?'前往拉霸機':'繼續戰鬥'} <kbd>Enter</kbd>`;
        next.hidden=false;hud();next.focus?.();
      }
      options.forEach((b,i)=>b.onclick=()=>choose(i));
      next.onclick=()=>{
        if(correct===null)return;
        if(!correct){close();return;}
        modalKeyCleanup();
        modalKeyCleanup=mountChestSlots(el.querySelector('.dialog'),slotSymbols,reward=>{
          const message=applyChestReward(p,reward,C.maxHP);
          if(reward==='potion'){
            sfx('heal');
            fx.push({text:message,x:p.x,y:p.y-110,color:'#a9ffd3',ttl:1});
          }
          hud();updateChestStatus();close();
        },sfx);
      };
      el.querySelector('#chestQuizTitle').focus({preventScroll:true});
      modalKeyCleanup=bindQuizKeyboard({choose,confirm:()=>next.click(),isAnswered:()=>correct!==null});
    });
  }
  function startBoss(){
    phase='boss';setMusic('boss');
    const spec=typeof level.boss==='string'?{type:level.boss}:level.boss;
    const d={...C.bossDefaults,...B[spec.type],...spec};
    map={width:1280,groundY:570,platforms:[],theme:level.map.theme};
    p.x=100;p.y=570;p.vy=0;p.vx=0;p.grounded=true;p.dropPlatform=null;p.landingPose=0;resetJump(p);clearDashEffects(dashVisual);p.dashTime=0;jumpReady.hidden=true;p.inv=1;
    cam=0;pending=null;fx=[];p.attackAnim=0;cool=0;
    boss={...d,x:920,y:570,maxHP:d.hp,garbageId:d.phases[0],dir:-1,cd:1.25,activeAttack:null,nextRegular:'normal',ultimateUsed:false,hurtTime:0};
    heals=[];chests=[];hud();
  }
  function attack(index){
    if(cool>0||p.attackAnim>0||paused||stopped||isDeviceSuspended()||victoryDelay>0)return;
    wi=index;const id=level.weapons[wi],w=W[id];hud();
    const ranged=['projectile','boomerang'].includes(w.attackType),duration=ranged?.6:w.attackType==='thrust'?.48:.42;
    cool=Math.max(duration,w.cooldown/1000);p.attackAnim=duration;p.attackKind=ranged?'skill':'attack';p.attackDir=p.dir;p.anim=p.attackKind;p.animTime=0;
    sfx(ranged?'skill':'attack');if(id==='lamp'){p.lampLunge=0;const pose=lampPose(p,p.dir,0,duration);fx.push({kind:'physicalMelee',id,skill:false,dir:p.dir,phase,...pose,range:w.range,duration,ttl:duration,elapsed:0,hitSet:new Set()});pending=null;}else pending={id,w,skill:false,dir:p.dir,delay:ranged?.23:w.attackType==='thrust'?.10:.15,phase};
  }
  function releaseAttack(a){
    const {id,w,skill,dir}=a,ranged=w.attackType==='projectile';
    const x=p.x+dir*27,y=p.y-(p.crouch?27:47);
    if(w.attackType==='boomerang')fx.push({kind:'boomerang',id,skill,dir,phase,x,prevX:x,y,prevY:y,originY:y,radius:23,range:w.range,travel:0,speed:650,elapsed:0,ttl:1.65,returning:false,hitSet:new Set()});
    else if(ranged)fx.push({kind:'physicalProjectile',id,skill,dir,phase,x,prevX:x,y,radius:26,range:w.range,travel:0,speed:850,elapsed:0,ttl:w.range/850+.02});
    else fx.push({kind:w.attackType==='thrust'?'thrust':'physicalMelee',id,skill,dir,phase,x:p.x+dir*17,y,range:w.range,duration:w.attackType==='thrust'?.36:.28,ttl:w.attackType==='thrust'?.36:.28,elapsed:0,hitSet:new Set()});
  }
  function resolveHit(f){
    const t=f.target;if(!t||t.hp<=0||phase!==f.phase)return;
    const before=t.hp,r=hit(t,f.id,f.skill,{allowWrongKill:true,attackMultiplier:p.chestAttackTime>0?CHEST_ATTACK_MULTIPLIER:1});if(phase==='boss')boss.hurtTime=.24;else if(level.id>=2)t.hurtTime=.24;sfx(r.correct?'hit':'wrong');
    fx.push(impactEffect(t.x,t.y-(phase==='boss'?86:42),f.skill,r.correct));
    fx.push(damageNumber(t.x,t.y-(phase==='boss'?220:112),before-t.hp,r.correct));
    if(t.hp===0){
      sfx('defeat');
      score+=phase==='small'?C.score.monster:C.score.boss;
      hud();
      if(phase==='boss'){
        victoryDelay=.85;
        resetJump(p);p.dashTime=0;clearDashEffects(dashVisual);jumpReady.hidden=true;
        boss.activeAttack=null;
        boss.transformTime=0;
        pending=null;clearInput();
      }
    }else if(phase==='boss'){
      const index=Math.min(boss.phases.length-1,Math.floor((1-boss.hp/boss.maxHP)*boss.phases.length));
      const next=boss.phases[index];
      if(next!==boss.garbageId){
        boss.previousGarbageId=boss.garbageId;
        boss.garbageId=next;
        boss.transformTime=BOSS_FORM_CHANGE_SECONDS;
        boss.activeAttack=null;
        boss.cd=1.0;
        sfx('bossWarn');
      }
      hud();
    }
  }
  function hurt(n){const damage=applyPlayerDamage(p,n,C);if(!damage)return;sfx('hurt');fx.push(damageNumber(p.x,p.y-118,damage,false,true));hud();if(!p.hp){stopped=true;setChrome({onHome:callbacks.exit,onRecord:callbacks.records,onPause:null,pauseEnabled:false});callbacks.lose(score)}}

  function updateDashStatus(){
    const protectedNow=isDashInvincible(p,C),boost=p.dashBoost>0;
    jumpReady.hidden=!(protectedNow||boost);
    jumpReady.setAttribute('data-invincible',String(protectedNow));
    if(jumpReady.hidden)return;
    const label=p.extraJump?(p.jumpStarted?'再按 ↑：二段跳':'二段跳就緒'):'二段跳已使用';
    const value=protectedNow?'衝刺無敵'+(boost?' · '+label:''):`${label} · ${p.dashBoost.toFixed(1)}s`;
    if(jumpReady.textContent!==value)jumpReady.textContent=value;
    jumpReady.setAttribute('data-used',String(!p.extraJump));
    jumpReady.style.setProperty?.('--boost-progress',`${boost?100*p.dashBoost/C.dashBoostDuration:100}%`);
  }

  function updateChestStatus(){
    const active=[];
    if(p.chestAttackTime>0)active.push(`攻擊 +${(CHEST_ATTACK_MULTIPLIER-1)*100}% · ${Math.ceil(p.chestAttackTime)} 秒`);
    if(p.chestShieldTime>0)active.push(`無敵 · ${Math.ceil(p.chestShieldTime)} 秒`);
    const label=active.join(' ｜ ');
    if(chestEffect.textContent!==label)chestEffect.textContent=label;
    chestEffect.hidden=!label;
  }

  function step(dt){
    worldTime+=dt;
    if(victoryDelay>0){
      victoryDelay-=dt;p.attackAnim=Math.max(0,p.attackAnim-dt);p.vx=0;animate(p,dt);
      fx=fx.filter(f=>f.kind!=='pendingHit'&&(f.ttl-=dt)>0);for(const f of fx)if(f.kind)f.elapsed+=dt;
      if(victoryDelay<=0){stopped=true;callbacks.win(score)}return;
    }
    if(p.chestAttackTime>0||p.chestShieldTime>0){
      p.chestAttackTime=Math.max(0,p.chestAttackTime-dt);
      p.chestShieldTime=Math.max(0,p.chestShieldTime-dt);
      updateChestStatus();
    }
    cool=Math.max(0,cool-dt);p.inv=Math.max(0,p.inv-dt);p.attackAnim=Math.max(0,p.attackAnim-dt);p.hurtAnim=Math.max(0,p.hurtAnim-dt);p.dashTime=Math.max(0,p.dashTime-dt);p.dashCooldown=Math.max(0,p.dashCooldown-dt);
    const dir=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));if(dir)p.dir=dir;
    const downHeld=keys.has('ArrowDown');p.crouch=p.grounded&&downHeld;
    updateJump(p,map,dt,{jumpPressed:consumeJumpPress(),downHeld,dashPressed:pressed.has('ShiftLeft')||pressed.has('ShiftRight')},C,sfx);
    const target=dir*(p.crouch?C.crouchSpeed:C.speed),rate=dir?(p.grounded?C.acceleration:C.airAcceleration):C.deceleration;
    p.vx+=clamp(target-p.vx,-rate*dt,rate*dt);if(p.dashTime>0)p.vx=p.dir*C.dash;p.x=clamp(p.x+p.vx*dt,20,map.width-20);
    const lampMotion=fx.find(f=>f.kind==='physicalMelee'&&f.id==='lamp');if(lampMotion&&p.grounded&&p.dashTime<=0){const q=Math.min(1,(lampMotion.elapsed+dt)/lampMotion.duration),advance=36*Math.max(0,Math.min(1,(q-.20)/.38));p.x=clamp(p.x+lampMotion.dir*Math.max(0,advance-(p.lampLunge||0)),20,map.width-20);p.lampLunge=advance;}
    const wasGrounded=p.grounded,old=p.y;
    applyJumpCut(p,keys.has('ArrowUp'),C);
    const fallSpeed=Math.min(C.fallMax,p.vy+C.gravity*dt);
    p.vy=fallSpeed;p.y+=p.vy*dt;p.grounded=false;
    land(p,old,map);
    if(p.y>map.groundY){p.y=map.groundY;p.vy=0;p.grounded=true}
    p.landingPose=Math.max(0,(p.landingPose||0)-dt);
    if(p.grounded&&!wasGrounded&&fallSpeed>150){
      p.landingPose=.16;
      fx.push(groundMotion(p.x,p.y,Math.min(1,fallSpeed/650)));
    }
    afterLanding(p,wasGrounded);updateDashStatus();
    if(pending){pending.delay-=dt;if(pending.delay<=0){const a=pending;pending=null;if(a.phase===phase)releaseAttack(a)}}
    if(pressed.has('KeyA')||keys.has('KeyA'))attack(0);else if(pressed.has('KeyS')||keys.has('KeyS'))attack(1);if(stopped)return;

    if(phase==='small'){
      for(const e of enemies){
        if(e.hp<=0)continue;e.hurtTime=Math.max(0,(e.hurtTime||0)-dt);
        updateRoamer(e,p,enemies,map,dt);
        if(playerContact(p,e))hurt(e.damage);if(stopped)return;
      }
      for(const h of heals)if(!h.used&&p.hp<C.maxHP&&near(p,h)){p.hp=Math.min(C.maxHP,p.hp+h.amount);h.used=true;sfx('heal');hud()}
      for(const ch of chests)if(!ch.used&&near(p,ch)){quiz(ch);if(paused)return;break}
      if(!paused&&enemies.every(e=>e.hp<=0)&&p.x>map.width-110)startBoss();
    }else{
      if(boss.transformTime>0){boss.transformTime=Math.max(0,boss.transformTime-dt);boss.moving=false;boss.activeAttack=null;}else updateBoss(boss,p,dt,{warn:()=>sfx('bossWarn'),fire:(a,didHit)=>{sfx('bossAttack');fx.push(bossAttackEffect(boss,a));if(didHit)hurt(a.damage)}});
      if(boss.hp>0&&playerContact(p,boss,true))hurt(boss.contactDamage??(level.id===2?9:8));
      if(stopped)return;
    }
    stepSound=Math.max(0,stepSound-dt);
    if(p.grounded&&!p.crouch&&p.dashTime<=0&&Math.abs(p.vx)>80&&stepSound===0){
      sfx('step');stepSound=.28;
      fx.push(groundMotion(p.x,p.y,.5,Math.sign(p.vx)));
    }
    animate(p,dt);updateDashEffects(dashVisual,p,dt,C.dashVisual);
    cam+=(clamp(p.x-480,0,Math.max(0,map.width-1280))-cam)*(1-Math.exp(-C.cameraEase*dt));
    const current=fx;fx=[];
    for(const f of current){
      f.ttl-=dt;
      if(['physicalProjectile','physicalMelee','boomerang','thrust'].includes(f.kind)){
        if(f.phase!==phase||victoryDelay>0)continue;
        f.prevElapsed=f.elapsed;f.elapsed+=dt;
        const candidates=(phase==='small'?enemies:[boss]).filter(e=>e&&e.hp>0);
        if(f.kind==='boomerang'){
          const caught=advanceBoomerang(f,p,dt);for(const target of candidates)if(!f.hitSet.has(target)&&boomerangTouches(f,target,phase==='boss')){f.hitSet.add(target);resolveHit({...f,target});if(stopped)return;}
          if(!caught&&f.ttl>0&&victoryDelay<=0)fx.push(f);
        }else if(f.kind==='physicalProjectile'){
          f.prevX=f.x;const distance=Math.min(f.speed*dt,f.range-f.travel);f.x+=distance*f.dir;f.travel+=distance;
          const target=candidates.filter(e=>projectileTouches(f,e,phase==='boss')).sort((a,b)=>Math.abs(a.x-f.prevX)-Math.abs(b.x-f.prevX))[0];
          if(target){resolveHit({...f,target});if(stopped)return;}else if(f.travel<f.range&&f.ttl>0)fx.push(f);
        }else{
          // The strike follows the hero's hand; each touched enemy is damaged once.
          if(f.kind==='thrust'){const grip=thrustGrip(p,f.dir,f.elapsed,f.duration);f.x=grip.x;f.y=grip.y;f.lunge=grip.lunge;}else if(f.id==='lamp'){f.prevAngle=f.angle;Object.assign(f,lampPose(p,f.dir,f.elapsed,f.duration));}else{f.x=p.x+f.dir*17;f.y=p.y-(p.crouch?27:47);}
          for(const target of candidates)if((f.id!=='lamp'||(f.elapsed/f.duration>=.42&&f.elapsed/f.duration<.92))&&!f.hitSet.has(target)&&(f.kind==='thrust'?thrustTouches(f,target,phase==='boss'):meleeTouches(f,target,phase==='boss'))){f.hitSet.add(target);resolveHit({...f,target});if(stopped)return;}
          if(f.ttl>0)fx.push(f);
        }
      }else if(f.kind==='pendingHit'){if(f.ttl<=0)resolveHit(f);else fx.push(f);if(stopped)return}
      else if(f.ttl>0){if(f.kind)f.elapsed+=dt;fx.push(f)}
    }
  }

  function text(s,x,y,size=18,color='#263c33'){ctx.fillStyle=color;ctx.font=`bold ${size}px "Campus TC", "Microsoft JhengHei", system-ui`;ctx.textAlign='center';ctx.fillText(s,x,y)}
  function drawMonsterName(name,x,y){
    const height=21;
    ctx.save();
    ctx.font='bold 14px "Campus TC", "Microsoft JhengHei", system-ui';
    const width=Math.ceil(ctx.measureText(name).width)+14;
    const left=clamp(x-width/2,cam+2,cam+C.width-width-2);

    ctx.beginPath();
    ctx.roundRect(left,y,width,height,4);
    ctx.fillStyle='#152a36e8';
    ctx.fill();
    ctx.strokeStyle='#b5d6db95';
    ctx.lineWidth=1;
    ctx.stroke();
    ctx.clip();
    ctx.strokeStyle='#a7d7e126';
    ctx.beginPath();
    for(let offset=-height;offset<width;offset+=5){
      ctx.moveTo(left+offset,y+height);
      ctx.lineTo(left+offset+height,y);
    }
    ctx.stroke();
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#fffdf1';
    ctx.fillText(name,left+width/2,y+height/2);
    ctx.restore();
  }
  function bar(x,y,w,r){
    ctx.fillStyle='#203b45';
    ctx.beginPath();ctx.roundRect(x,y,w,8,4);ctx.fill();
    const fill=w*clamp(r,0,1);
    if(fill>0){
      ctx.fillStyle='#d87c64';
      ctx.beginPath();ctx.roundRect(x+1,y+1,fill,6,3);ctx.fill();
      ctx.fillStyle='#ffcb9d';ctx.fillRect(x+3,y+2,Math.max(0,fill-4),1);
    }
  }
  function drawEntity(image,x,y,size){if(image.complete&&image.naturalWidth)ctx.drawImage(image,x-size/2,y-size,size,size);else{ctx.fillStyle='#7fb';ctx.fillRect(x-size/2,y-size,size,size)}}

  function draw(){
    paintBackground(ctx,phase==='boss'?bossBg:bg,map,cam,worldTime,phase==='boss');
    ctx.save();ctx.translate(-cam,0);
    paintFloor(ctx,map,cam,phase==='boss');map.platforms.forEach((s,i)=>paintPlatform(ctx,s,i,map.theme));
    for(const f of fx)if(f.kind==='groundMotion')drawGroundMotion(ctx,f);
    for(const h of heals)if(!h.used)paintHeal(ctx,h.x,h.y,worldTime);
    for(const ch of chests)if(!ch.used)paintChest(ctx,ch.x,ch.y,worldTime);
    if(phase==='small'){
      paintPortal(ctx,map.width-72,map.groundY,enemies.every(e=>e.hp<=0),worldTime,level.id);
      for(const e of enemies){
        if(e.hp<=0)continue;
        const bob=Math.abs(e.visualSpeed||0)>3?Math.abs(Math.sin(worldTime*8+e.seed))*5:Math.sin(worldTime*3+e.seed)*1.5;
        shadow(ctx,e.x,e.y,53);
        if(!(level.id===2?drawStage02Monster(ctx,e,worldTime,bob):level.id===3?drawStage03Monster(ctx,e,worldTime,bob):false)){
          ctx.save();
          ctx.translate(e.x,e.y-bob);
          ctx.scale(e.visualDir===1?-1:1,1);
          drawEntity(getMonsterImage(e.type),0,0,92);
          ctx.restore();
        }
        bar(e.x-28,e.y-88-bob,56,e.hp/e.maxHP);
        if(e.x>=cam&&e.x<cam+C.width)drawMonsterName(G[e.garbageId].name,e.x,e.y-113-bob);
      }
    }else{
      shadow(ctx,boss.x,boss.y,160);
      const a=boss.activeAttack;if(a?.stage==='windup'){const center=a.type==='ultimate'?boss.x:boss.x+a.dir*(a.range-22)/2;const radius=a.type==='ultimate'?a.range:(a.range+22)/2;paintDanger(ctx,center,boss.y,radius,worldTime);text('！'+a.name,boss.x,boss.y-270,22,'#fff1bd')}
      drawBoss(ctx,boss,worldTime);
      if(boss.transformTime>0){
        const form=bossForm(boss);
        const material=G[boss.garbageId].name;
        const caption=`${form.label} · ${material}`;
        ctx.font='bold 22px "Campus TC", "Microsoft JhengHei", system-ui';
        const width=ctx.measureText(caption).width+24;
        ctx.fillStyle='#101626e8';
        ctx.fillRect(boss.x-width/2,boss.y-302,width,38);
        text(caption,boss.x,boss.y-275,22,form.color);
      }
    }
    shadow(ctx,p.x,p.y,45);drawDashEffects(ctx,dashVisual,p,worldTime,C);const thrust=fx.find(f=>f.kind==='thrust'),lamp=fx.find(f=>f.kind==='physicalMelee'&&f.id==='lamp');if(thrust)drawThrust(ctx,thrust);ctx.save();if(p.hurtAnim>0)ctx.filter='brightness(1.18)';drawHero(ctx,p,{thrust,lamp});ctx.restore();
    if(p.chestShieldTime>0){
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(p.x,p.y-(p.crouch?29:45),p.crouch?38:34,p.crouch?33:49,0,0,Math.PI*2);
      ctx.strokeStyle='#c4ffed';
      ctx.fillStyle='#8af8cb22';
      ctx.shadowColor='#56ffd3';
      ctx.shadowBlur=11;
      ctx.lineWidth=2;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for(const f of fx){
      if(f.kind==='damageNumber')continue;
      if(f.kind==='boomerang'){drawBoomerang(ctx,f);continue;}
      if(f.kind==='thrust')continue;
      if(f.kind==='physicalProjectile'){drawThrown(ctx,f);continue;}
      if(f.kind==='physicalMelee'){if(f.id!=='lamp')drawSwing(ctx,f);continue;}
      if(f.kind==='bossAttackSprite'){drawBossEffect(ctx,f);continue;}
      if(f.kind==='attackSprite'||f.kind==='impactSprite'||f.kind==='bossPaperWave')drawEffect(ctx,f);
      else if(!f.kind)text(f.text,f.x,f.y-(1-f.ttl)*12,18,f.color);
    }
    for(const f of fx)if(f.kind==='damageNumber')drawDamageNumber(ctx,f);
    ctx.restore();
  }

  function loop(t){if(stopped)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;if(!paused&&!isDeviceSuspended()){let left=dt;while(left>0&&!paused&&!stopped&&!isDeviceSuspended()){const sub=Math.min(left,1/120);step(sub);pressed.clear();left-=sub}}if(stopped)return;draw();raf=requestAnimationFrame(loop)}
  raf=requestAnimationFrame(loop);
  onLeave(()=>{unbindTouch();stopped=true;cancelAnimationFrame(raf);modalKeyCleanup();clearInput();setGamePaused(false);setChrome({onHome:callbacks.exit,onRecord:callbacks.records,onPause:null,pauseEnabled:false})});
}
