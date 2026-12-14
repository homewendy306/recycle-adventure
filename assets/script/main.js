import {initMobile} from './core/mobile.js';
import {initFullscreen,toggleFullscreen,fullscreenLabel,isFullscreen} from './core/fullscreen.js';
import {setMusic,sfx} from './core/audio.js';
import {LEVELS} from './data.js';
import {CONFIG,stageFullScore} from './config.js';
import {show,button,setChrome,openModal,closeModal} from './scene.js';
import {POWERS} from '../data/powers.js';
import {CAMPUS_LOCATIONS,campusPosition} from '../data/campusMap.js';
import {load,record,collection,claimFinal,saveSummary,ensureGame} from './systems/save.js';
import {battle} from './scenes/battleScene.js';
import {sorting} from './scenes/sortingScene.js';
import {api,auth} from './api.js';
import {showApiError} from './message.js';
import {online,readOnline,loadOnline,begin,finish,abandon,isCurrent,retryCompletion,memberFallback} from './systems/online.js';
import {accountDialog,leaderboardDialog,esc} from './onlineUI.js';
let playMode='guest',mapSeq=0,starting=false,memberFinal=false,homeNotice='';
const member=()=>playMode==='member'&&!!auth.snapshot().user;
const account=()=>accountDialog({onLogin:()=>{playMode='member';home()},onGuest:()=>{playMode='guest';home()}});
const ranking=()=>leaderboardDialog(member()||!!auth.snapshot().user&&!!document.getElementById('accountBar'),account);
function updateHomeAccount(){const area=document.getElementById('accountBar');if(!area)return;const state=auth.snapshot();area.innerHTML=`<span>${state.user?'會員 · '+esc(state.user.displayName||state.user.username)+(state.authState==='checking'?' · 憑證更新中':state.reason==='restoreUnavailable'?' · 連線待確認':''):state.authState==='checking'?'恢復登入中 · 可直接訪客遊玩':'訪客模式 · 可直接遊玩'}</span><button id="accountBtn" class="ghost-btn">${state.user?'登出':'登入／註冊'}</button><button id="rankingBtn" class="ghost-btn">排行榜</button>${state.user?'<button id="guestStart" class="ghost-btn">訪客遊玩</button>':''}`;button('accountBtn',()=>{if(!state.user){account();return}playMode='guest';const pending=api.logout();homeNotice='已在本機登出';home();void pending.then(r=>{if(!r.revoked)homeNotice='已在本機登出，伺服器撤銷未確認';const el=document.getElementById('homeApiNotice');if(el)el.textContent=homeNotice}).catch(error=>{showApiError(error);homeNotice='已在本機登出，伺服器撤銷未確認';const el=document.getElementById('homeApiNotice');if(el)el.textContent=homeNotice})});button('rankingBtn',ranking);button('guestStart',()=>{playMode='guest';if(!isFullscreen())void toggleFullscreen();ensureGame();stageInfo()});}
auth.subscribe(state=>{if(!state.user)memberFinal=false;updateHomeAccount();updateHomeProgress()});
online.subscribe(updateHomeProgress);
function updateHomeProgress(){const slot=document.querySelector('.save-home .save-slot');if(!slot)return;const signed=!!auth.snapshot().user,d=signed?remoteCollection():null,local=saveSummary();const heading=slot.querySelector('.save-slot-top span'),state=slot.querySelector('.save-slot-top b'),value=slot.querySelector('.save-slot-progress strong'),meter=slot.querySelector('.save-slot-meter'),note=slot.querySelector('small');if(!heading||!state||!value||!meter||!note)return;heading.textContent=signed?'會員線上冒險':'訪客本次冒險';state.textContent=signed?(d?(online.cache.collections.stale?'資料未更新':'線上紀錄'):'尚未取得'):(local.final?'已破關':local.hasSave?'進行中':'尚未開始');const count=signed?d?.collected:local.count,total=signed?d?.total:local.total;value.textContent=count===undefined?'— / —':`${count} / ${total}`;meter.setAttribute('aria-valuemax',String(total??1));meter.setAttribute('aria-valuenow',String(count??0));meter.querySelector('i').style.width=count===undefined?'0%':`${count/total*100}%`;note.textContent=signed?'線上保存須經伺服器確認，訪客資料不會上傳。':'訪客進度於重新整理後歸零。';}

function remoteCollection(){const d=online.cache.collections?.data;return d&&Array.isArray(d.items)?d:null}
function collectionView(){const d=member()?remoteCollection():null;return d?{owned:d.items.filter(i=>i.isCollected).map(i=>i.stageId),count:d.collected,total:d.total,ready:d.isAllCollected===true,final:memberFinal&&d.isAllCollected===true,remote:true,items:d.items}:collection()}


const stageNumber=id=>String(id).padStart(2,'0');
const levelFor=id=>LEVELS.find(l=>l.id===id);
const gem=(p,owned=true)=>`<span class="power-gem ${owned?'':'unowned'}" style="--power-color:${p.color}" aria-hidden="true"><img src="assets/img/ui/power-${p.asset}.png" alt=""></span>`;
initMobile();
initFullscreen(false);

function showRecords(onClose){
  const s=load(), useMember=member()||!!auth.snapshot().user&&!!document.getElementById('accountBar'), snapshot=auth.snapshot();
  openModal(`<section class="online-dialog"><h2>${useMember?'會員個人紀錄':'訪客 · 本次遊戲紀錄'}</h2><p id="recordsStatus" role="status"></p><div id="recordBody" class="online-table-scroll"></div><div class="dialog-actions"><button id="closeModalBtn">關閉</button></div></section>`,onClose);
  const body=document.getElementById('recordBody'),status=document.getElementById('recordsStatus');
  const local=()=>{status.textContent=useMember?'線上資料未取得 · 以下為訪客本次遊戲成果':'訪客成績不會上傳';body.innerHTML=`<table class="record-table"><thead><tr><th>關卡</th><th>是否通關</th><th>最高分</th></tr></thead><tbody>${POWERS.map(p=>`<tr><td>${stageNumber(p.id)} ${levelFor(p.id)?.name||'製作中'}</td><td>${s[p.id]?.cleared?'已通關':'尚未通關'}</td><td>${s[p.id]?.highScore??'—'}</td></tr>`).join('')}</tbody></table>`};
  const render=entry=>{if(!body.isConnected)return;const d=entry?.data;if(!d||!Array.isArray(d.records)){local();return}status.textContent=`已通關 ${d.clearedStages} / ${d.totalStages} · 最高分合計 ${d.totalHighScore}${entry.stale?' · 資料未更新':''}`;body.innerHTML=`<table class="record-table"><thead><tr><th>關卡</th><th>是否通關</th><th>最高分</th></tr></thead><tbody>${d.records.map(r=>`<tr><td>${esc(String(r.stageName??'').trim())}</td><td>${r.isCleared?'已通關':'尚未通關'}</td><td>${esc(r.highScore??'—')}</td></tr>`).join('')}</tbody></table>`;};
  button('closeModalBtn',()=>closeModal());if(useMember){status.textContent='取得線上紀錄…';if(online.cache.records)render(online.cache.records);void readOnline('records').then(entry=>{if(body.isConnected&&snapshot.generation===auth.snapshot().generation)render(entry);else if(body.isConnected)local()})}else local();
}

function home(){
  abandon();mapSeq++;starting=false;
  setMusic('home');
  setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
  const slot=saveSummary();
  show(`<section class="home-screen save-home"><div class="home-wind" aria-hidden="true"></div><div class="home-art" aria-hidden="true"><div class="hero-crystal-figure"><img class="hero-crystal-body" src="assets/img/ui/hero-crystal-clean.png" alt=""><img class="hero-blink" src="assets/img/ui/hero-blink.svg" alt=""><div class="hero-crystal-float"><img class="hero-crystal-fx" src="assets/img/ui/hero-crystal-hover.png" alt=""></div></div><img class="enemy-two" src="assets/img/monsters/newspaper.png"><img class="enemy-figure" src="assets/img/monsters/cardboard.png"></div><div class="home-panel"><header class="home-brand"><div class="home-main-logo-wrap"><img class="home-main-logo" src="assets/img/ui/main-logo.png" alt="垃圾分類大冒險｜校園資源回收之旅，為環境盡一份心"><span class="home-main-logo-flash" aria-hidden="true"></span></div><h1 class="sr-only">垃圾分類大冒險</h1><div class="sr-only">${POWERS.length} 種資源回收之力 · 嘉商校園冒險</div></header><div class="home-menu"><section class="save-slot" aria-label="本次冒險進度"><div class="save-slot-top"><span>訪客本次冒險</span><b>${slot.final?'已破關':slot.hasSave?'進行中':'尚未開始'}</b></div><div class="save-slot-progress"><span>資源回收之力</span><strong>${slot.count} / ${slot.total}</strong></div><div class="save-slot-meter" role="progressbar" aria-label="資源回收之力蒐集進度" aria-valuemin="0" aria-valuemax="${slot.total}" aria-valuenow="${slot.count}"><i style="width:${slot.count/slot.total*100}%"></i></div><small>訪客進度於重新整理後歸零。</small></section><div class="home-actions save-actions fresh-save"><button id="start" class="primary-btn">▶ 開始遊戲</button><button id="powersHome" class="secondary-btn" >資源回收之力</button><button id="rules" class="ghost-btn">操作說明</button><button id="homeFullscreen" class="ghost-btn">⛶ ${fullscreenLabel()}</button></div><div id="accountBar" class="account-bar"></div><p id="homeApiNotice" class="home-api-notice" role="status">${esc(homeNotice)}</p><p class="fullscreen-tip">按開始遊戲進入全螢幕 · Esc 退出</p></div></div></section>`);
  button('start',()=>{playMode=auth.snapshot().user?'member':'guest';if(!isFullscreen())void toggleFullscreen();ensureGame();stageInfo()});
  updateHomeAccount();updateHomeProgress();
  button('powersHome',()=>{playMode=auth.snapshot().user?'member':'guest';powerRoom()});
  button('rules',rules);
  button('homeFullscreen',toggleFullscreen);
}
function rules(){
  const controls=[['←|→','左右移動'],['↑','跳躍／二段跳'],['↓','蹲下'],['↓|↑','下穿平台'],['Shift','衝刺（短暫無敵）'],['Esc','退出全螢幕'],['1|2|3|4','寶箱答題'],['Enter','確認／拉動拉桿']];
  openModal(`<section class="rules-dialog rules-enhanced rule-notebook" aria-labelledby="rules-title"><header class="rules-banner"><span class="rule-recycle" aria-hidden="true">♻</span><h2 id="rules-title">遊戲規則</h2><span class="rule-leaf" aria-hidden="true">✦</span></header><div class="rule-columns"><section class="rule-sheet"><h3 class="rule-tab">操作按鍵</h3><div class="control-grid">${controls.map(([key,label])=>`<div><span class="rule-keys">${key.split('|').map(k=>`<kbd>${k}</kbd>`).join('')}</span><span>${label}</span></div>`).join('')}</div></section><section class="rule-sheet rule-skill-sheet"><h3 class="rule-tab">技能說明</h3><div class="rules-skills"><article class="rules-skill recycle-skill"><div><h3><kbd>A</kbd> 資源回收</h3><p>遠攻：攻擊資源回收怪物</p></div><img src="assets/img/garbage/bottle.svg" alt="" /></article><article class="rules-skill general-skill"><div><h3><kbd>S</kbd> 一般垃圾</h3><p>第一關遠攻；第二、三關近戰</p></div><img src="assets/img/garbage/lamp.svg" alt="" /></article></div><p class="rules-tip"><b>小提示</b> 對應技能傷害更高！<br><small>燈管寶劍為虛構技能；廢燈管須單獨回收。</small></p></section></div><div class="toolbar"><button id="back" class="primary-btn">關閉</button></div></section>`);
  button('back',()=>closeModal());
}

function adventureChrome(){setMusic('home');setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});}
function stageInfo(refresh=true){
  abandon();starting=false;const seq=++mapSeq;
  adventureChrome();
  const c=collectionView();const useMember=member();const stages=online.cache.stages?.data;const known=useMember&&Array.isArray(stages)&&!online.cache.stages?.stale;
  const stageById=new Map(known?stages.map(stage=>[stage.id,stage]):[]);
  const allowed=id=>!known||stageById.get(id)?.isActive!==false;
  const confirmed=id=>stageById.get(id)?.isActive===true;
  show(`
    <section class="adventure-page stage-map campus-page">
      <header class="adventure-heading">
        <h2>嘉商校園地圖</h2>
        <span class="adventure-counter">${useMember&&!c.remote?'線上收藏未取得':`${c.count} / ${c.total} 資源回收之力`} · ${useMember?"會員挑戰":"訪客"}</span>
      </header>
      <div class="campus-board" aria-label="嘉商校園選關圖">
        <img src="assets/img/ui/campus-map.svg" alt="">
        ${CAMPUS_LOCATIONS.map(location=>{
          const level=levelFor(location.id);
          const passed=c.owned.includes(location.id);
          const pin=`style="${campusPosition(location)}"`;
          const name=esc(String(stageById.get(location.id)?.name??'').trim()||location.name);
          const onlineStatus=confirmed(location.id)?'線上已開放':!allowed(location.id)?'線上未開放':'';
          if(!level){
            return `<span class="campus-pin campus-future" ${pin} id="stage${location.id}"><span>${name}</span><small>開發中${onlineStatus?' · '+onlineStatus:''}</small></span>`;
          }
          const status=!allowed(location.id)?'線上未開放':useMember&&!confirmed(location.id)?'可訪客挑戰':passed?'已通關':'可挑戰';
          return `<button class="campus-pin stage-tile ${passed?'owned':''}" ${pin} id="stage${location.id}" ${allowed(location.id)?'':'disabled'}><span>${name}</span><small>${status}</small></button>`;
        }).join('')}
        <span class="campus-street campus-street-east">民樂街</span>
        <span class="campus-street campus-street-main">新生路</span>
        <span class="campus-gate">校門</span>
      </div>
      <div class="adventure-actions">
        <button id="homeBack" class="ghost-btn">返回首頁</button>
        <button id="powerEntry" class="primary-btn">資源回收之力收藏</button><button id="mapRanking" class="ghost-btn">排行榜</button>${auth.snapshot().user?`<button id="mapMode" class="ghost-btn">${useMember?"改為訪客挑戰":"改為會員挑戰"}</button>`:""}<span id="mapApiStatus" role="status" class="map-api-status">${useMember&&!known?"線上關卡資料未確認；仍可訪客遊玩":""}</span>
      </div>
    </section>`);
  LEVELS.forEach(level=>{if(allowed(level.id))button('stage'+level.id,()=>start(level))});
  button('mapRanking',ranking);button('mapMode',()=>{playMode=useMember?'guest':'member';stageInfo()});
  if(useMember&&refresh)void readOnline('stages').then(()=>{if(seq===mapSeq&&!starting&&document.querySelector('.campus-page')&&document.getElementById('overlay').hidden)stageInfo(false)});
  button('homeBack',home);
  button('powerEntry',powerRoom);
}
function powerRoom(refresh=true,localOnly=false){
  abandon();starting=false;mapSeq++;
  adventureChrome();
  const useMember=member()&&!localOnly;const fallback=memberFallback();const c=localOnly==='memberLocal'?{owned:Object.keys(fallback.records).map(Number),count:fallback.count,total:fallback.total,ready:false,final:false}:useMember?collectionView():collection();const remote=c.remote;const items=remote?c.items.map(i=>({...POWERS.find(p=>p.id===i.stageId),id:i.stageId,name:i.powerName,color:POWERS.find(p=>p.id===i.stageId)?.color||'#bdc8d0',isActive:i.isActive})):POWERS;const label=localOnly==='memberLocal'?'會員本次本機成果 · 非線上收藏':remote?(online.cache.collections.stale?'會員收藏 · 未更新':'會員線上收藏'):useMember?'線上未取得 · 訪客本次收藏':'訪客本次收藏';
  const status=c.final?'已獲得 · 遊戲破關':c.ready?`${c.total} 種力量已集齊！`:`集齊 ${c.total} 種力量即可解鎖`;
  const action=c.final?'重看結局':c.ready?'喚醒最終之力':'尚未解鎖';
  show(`
    <section class="adventure-page power-room ${remote?"member-collection":""}">
      <header class="adventure-heading">
        <div><small>${label}</small><h2>資源回收之力收藏</h2></div>
        <span class="adventure-counter">${c.count} / ${c.total}</span>
      </header>
      <div class="power-progress" role="progressbar" aria-label="資源回收之力蒐集進度" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.count}">
        <i style="width:${c.count/c.total*100}%"></i>
      </div>
      <div class="adventure-grid power-grid">
        ${items.map(p=>{
          const owned=c.owned.includes(p.id),level=levelFor(p.id);
          return `<div class="adventure-tile power-tile ${owned?'owned':'pending'}" style="--power-color:${p.color}">
            <div class="collection-jewel" data-power="${p.asset??''}">
              ${owned?'<span class="collection-energy" aria-hidden="true"><i></i><i></i><i></i></span>':''}
              ${p.asset?gem(p,owned):`<span class="unknown-gem ${owned?"":"unowned"}" aria-hidden="true">♻</span>`}
            </div>
            <div class="power-copy"><strong class="reward-ribbon">${esc(p.name)}</strong><small>${owned?'已獲得':'尚未獲得'}${remote&&p.isActive===false?' · 線上未開放':''}${remote&&!level?' · 開發中':''}</small></div>
          </div>`;
        }).join('')}
      </div>
      <div class="final-gate">
        <span class="power-gem final-gem ${c.ready?'':'unowned'}"><img src="assets/img/ui/power-final.png" alt=""></span>
        <div><strong>最終資源回收之力</strong><small>${status}</small></div>
      </div>
      <footer class="adventure-actions">
        <button id="powerBack" class="ghost-btn">返回首頁</button>
        <button class="primary-btn" id="finalEntry" ${c.ready?'':'disabled'}>${action}</button>
        <button id="powerStages" class="secondary-btn">選擇關卡</button>${auth.snapshot().user?`<button id="powerMode" class="ghost-btn">${localOnly||!useMember?"會員收藏":"訪客收藏"}</button>`:""}${useMember&&fallback.count?'<button id="memberLocalView" class="ghost-btn">本次本機成果</button>':""}<span id="localMemberNotice" class="local-member-notice">${localOnly==='memberLocal'?"僅本機通關結果，不代表線上已保存。":""}</span>
      </footer>
    </section>`);
  button('powerBack',home);
  button('powerStages',stageInfo);
  if(c.ready)button('finalEntry',()=>finale(remote));
  button('powerMode',()=>{if(localOnly||!useMember){playMode='member';powerRoom()}else powerRoom(true,true)});button('memberLocalView',()=>powerRoom(false,'memberLocal'));
  const page=document.querySelector('.power-room');if(useMember&&refresh)void readOnline('collections').then(()=>{if(page.isConnected&&document.getElementById('overlay').hidden)powerRoom(false,localOnly)});
}

function finale(remote=false){
  if(remote){if(!member()||remoteCollection()?.isAllCollected!==true){powerRoom();return}memberFinal=true}else if(!claimFinal()){powerRoom();return}
  adventureChrome();
  sfx('clear');
  show(`
    <section class="adventure-page finale">
      <div class="finale-rays" aria-hidden="true"></div>
      <div class="finale-card">
        <header class="finale-copy">
          <small>MISSION COMPLETE · ${remote?remoteCollection().total:POWERS.length} / ${remote?remoteCollection().total:POWERS.length}</small>
          <h2>最終資源回收之力</h2>
          <h3>遊戲破關！</h3>
          <p>所有資源回收之力匯聚，嘉商校園恢復整潔！</p>
        </header>
        <div class="fusion-visual">
          <div class="fusion-fragments" aria-hidden="true">
            ${POWERS.map((p,i)=>`<span class="fusion-piece" style="--angle:${360*i/POWERS.length}deg;--reverse:${-360*i/POWERS.length}deg">${gem(p)}</span>`).join('')}
          </div>
          <div class="fusion-flash" aria-hidden="true"></div>
          <span class="power-gem final-gem"><img src="assets/img/ui/power-final.png" alt="喚醒後的最終資源回收水晶"></span>
        </div>
        <footer class="adventure-actions">
          <button id="finalHome" class="ghost-btn">返回首頁</button>
          <button id="finalCollection" class="primary-btn">查看收藏</button>
        </footer>
      </div>
    </section>`);
  button('finalHome',home);
  button('finalCollection',powerRoom);
}

async function start(l){
  if(starting)return;starting=true;const seq=++mapSeq;const want=member();
  const status=document.getElementById('mapApiStatus');if(status)status.textContent=want?'建立線上挑戰…':'開始挑戰';
  // Stage detail and start are checked sequentially within one shared API budget.
  const attempt=await begin(l,want);if(seq!==mapSeq||!isCurrent(attempt))return;starting=false;
  if(attempt.mode==='guest')playMode='guest';ensureGame();
  battle(l,{records:showRecords,exit:home,lose:score=>{
    abandon();
    setMusic('home');sfx('lose');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    show(`<section class="defeat-view" data-stage="${l.id}" aria-label="挑戰失敗"><img class="defeat-art" src="assets/img/ui/${({1:'defeat-hero-scene.webp',2:'defeat-hero-hongdao.webp',3:'defeat-hero-pool.webp'})[l.id]}" alt="主角在${({1:'中正堂',2:'弘道樓',3:'游泳池'})[l.id]}前跪地痛哭"><div class="defeat-content"><h2>挑戰<span>失敗</span></h2><div class="defeat-points"><small>本次得分</small><strong>${score}</strong></div><div class="defeat-actions"><button id="retry" type="button">重新挑戰</button><button id="backHome" type="button">返回首頁</button></div></div></section>`);
    button('retry',()=>start(l));button('backHome',home);
  },win:score=>{
    setMusic('home');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    sorting(l,score,(total,earned,reward)=>result(l,total,earned,reward,attempt),(total)=>finish(attempt,total));
  }});
}

function result(l,total,earned,reward,attempt){
  adventureChrome();
  const r=attempt.reward??reward??finish(attempt,total);
  const fullScore=stageFullScore(l);
  const p=POWERS.find(p=>p.id===l.id);
  const c=attempt.mode==='member'?collectionView():collection();
  show(`
    <section class="panel stage-result power-result reward-scene result-full" data-power="${p.asset}" style="--power-color:${p.color}">
      <div class="stage-result-card">
        <div class="score-scroll">
          <div class="result-content">
            <header class="result-banner">
              <small>STAGE ${stageNumber(l.id)} · ${l.name}</small>
              <h2>♻ 關卡完成！</h2>
            </header>
            <div class="result-full-grid">
              <div class="result-crystal">
                <div class="result-crystal-art"><span class="reward-orbit"></span>${gem(p)}</div>
                <strong class="reward-ribbon">${p.name}</strong>
                <small>${attempt.mode==='member'?'本次本機通關':r.first?'獲得資源回收之力！':'資源回收之力已收藏'}</small>
              </div>
              <div class="result-score-board">
                <div class="total-score-label">本次得分</div>
                <div class="result-stat">${total}<small> 分</small></div>
                <div class="total-score-label">關卡滿分 <strong>${fullScore} 分</strong>${total===fullScore?' · 達成滿分！':''}</div>
                <div class="result-score-lines">
                  <div><span>戰鬥與答題</span><b>${total-earned-CONFIG.score.clear}</b></div>
                  <div><span>分類加分</span><b>+${earned}</b></div>
                  <div><span>通關獎勵</span><b>+${CONFIG.score.clear}</b></div>
                  <div><span id="resultBestLabel">${attempt.mode==='member'?'本次本機最高分':'訪客最高分'}</span><b id="resultBest">${r.highScore}</b></div>
                </div>
                <div class="result-owned" id="resultSync" role="status"></div><button id="retrySync" type="button" class="ghost-btn" hidden>重試同一場次結算</button>
              </div>
            </div>
          </div>
        </div>
        <footer class="toolbar score-actions">
          <button id="resultPowers" class="primary-btn">${c.ready&&!c.final?'喚醒最終之力':'查看資源回收之力'}</button>
          <button id="retry" class="ghost-btn">再次挑戰</button>
          <button id="homeBtn2" class="ghost-btn">選擇關卡</button>
        </footer>
      </div>
    </section>`);
  const update=()=>{const el=document.getElementById('resultSync');if(!el)return;const retry=document.getElementById('retrySync');const state=attempt.syncStatus;const server=attempt.serverResult;if(state==='saved'&&server){document.getElementById('resultBestLabel').textContent='會員最高分';document.getElementById('resultBest').textContent=server.highScore;}el.textContent=attempt.mode==='guest'?'訪客 · 本次遊戲成果不上傳':state==='saved'?`線上已保存 · 會員最高分 ${server.highScore}${server.isNewRecord?' · 新紀錄':''}${server.isNewPower?' · 首次取得資源回收之力':''}`:state==='syncing'?'本機已通關 · 線上同步中':state==='unconfirmed'?'本次結算結果未確認 · 本機通關有效':'本機已通關 · 本次成績尚未同步';retry.hidden=!(auth.snapshot().user?.id===attempt.owner&&state==='unconfirmed'&&['SESSION_TOO_SHORT','TIMEOUT','NETWORK','OFFLINE','INVALID_RESPONSE','INTERNAL_ERROR','SERVER_UNAVAILABLE','API_ERROR'].includes(attempt.error));};
  update();const unsubscribe=online.subscribe(update);const resultPage=document.querySelector('.result-full');const observer=new MutationObserver(()=>{if(!resultPage.isConnected){unsubscribe();observer.disconnect()}});observer.observe(document.getElementById('screen'),{childList:true});
  button('retrySync',()=>retryCompletion(attempt));button('resultPowers',()=>{if(attempt.mode==='guest'&&collection().ready&&!collection().final)finale();else if(attempt.mode==='member'&&attempt.syncStatus!=='saved'&&auth.snapshot().user)powerRoom(false,'memberLocal');else if(attempt.mode==='guest'){playMode='guest';powerRoom()}else powerRoom()});button('retry',()=>start(l));button('homeBtn2',stageInfo);
}

home();
// Restore only a previously logged-in account, without blocking the homepage or changing an active guest challenge.
function resumeAccount(){void api.restore().then(data=>{if(data?.user?.id===auth.snapshot().user?.id&&data?.user)void loadOnline()}).catch(error=>{if(!['CANCELED','STALE'].includes(error?.code))showApiError(error)})}
resumeAccount();
window.addEventListener('online',()=>{if(document.getElementById('accountBar'))resumeAccount()});
