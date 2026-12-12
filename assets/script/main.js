import {initFullscreen,toggleFullscreen,fullscreenLabel,isFullscreen} from './core/fullscreen.js';
import {setMusic,sfx} from './core/audio.js';
import {LEVELS} from './data.js';
import {CONFIG} from './config.js';
import {show,button,setChrome,openModal,closeModal} from './scene.js';
import {POWERS} from '../data/powers.js';
import {CAMPUS_LOCATIONS,campusPosition} from '../data/campusMap.js';
import {load,record,collection,claimFinal,saveSummary,ensureGame} from './systems/save.js';
import {battle} from './scenes/battleScene.js';
import {sorting} from './scenes/sortingScene.js';

const stageNumber=id=>String(id).padStart(2,'0');
const levelFor=id=>LEVELS.find(l=>l.id===id);
const gem=(p,owned=true)=>`<span class="power-gem ${owned?'':'unowned'}" style="--power-color:${p.color}" aria-hidden="true"><img src="assets/img/ui/power-${p.asset}.png" alt=""></span>`;
initFullscreen(false);

function showRecords(onClose){
  const s=load();
  openModal(`<h2>本次遊戲紀錄</h2><table class="record-table"><thead><tr><th>關卡</th><th>是否通關</th><th>最高分</th></tr></thead><tbody>${POWERS.map(p=>`<tr><td>${stageNumber(p.id)} ${levelFor(p.id)?.name||'製作中'}</td><td>${s[p.id]?.cleared?'已通關':levelFor(p.id)?'尚未通關':'尚未開放'}</td><td>${s[p.id]?.highScore||0}</td></tr>`).join('')}</tbody></table><div class="dialog-actions"><button id="closeModalBtn">關閉</button></div>`,onClose);
  document.getElementById('closeModalBtn').onclick=()=>closeModal();
}

function home(){
  setMusic('home');
  setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
  const slot=saveSummary();
  show(`<section class="home-screen save-home"><div class="home-wind" aria-hidden="true"></div><div class="home-art" aria-hidden="true"><div class="hero-crystal-figure"><img class="hero-crystal-body" src="assets/img/ui/hero-crystal-clean.png" alt=""><img class="hero-blink" src="assets/img/ui/hero-blink.svg" alt=""><div class="hero-crystal-float"><img class="hero-crystal-fx" src="assets/img/ui/hero-crystal-hover.png" alt=""></div></div><img class="enemy-two" src="assets/img/monsters/newspaper.png"><img class="enemy-figure" src="assets/img/monsters/cardboard.png"></div><div class="home-panel"><header class="home-brand"><div class="home-main-logo-wrap"><img class="home-main-logo" src="assets/img/ui/main-logo.png" alt="垃圾分類大冒險｜校園資源回收之旅，為環境盡一份心"><span class="home-main-logo-flash" aria-hidden="true"></span></div><h1 class="sr-only">垃圾分類大冒險</h1><div class="sr-only">${POWERS.length} 種資源回收之力 · 嘉商校園冒險</div></header><div class="home-menu"><section class="save-slot" aria-label="本次冒險進度"><div class="save-slot-top"><span>本次冒險</span><b>${slot.final?'已破關':slot.hasSave?'進行中':'尚未開始'}</b></div><div class="save-slot-progress"><span>資源回收之力</span><strong>${slot.count} / ${slot.total}</strong></div><div class="save-slot-meter" role="progressbar" aria-label="資源回收之力蒐集進度" aria-valuemin="0" aria-valuemax="${slot.total}" aria-valuenow="${slot.count}"><i style="width:${slot.count/slot.total*100}%"></i></div><small>重新開啟或整理網頁後，進度歸零。</small></section><div class="home-actions save-actions fresh-save"><button id="start" class="primary-btn">▶ 開始遊戲</button><button id="powersHome" class="secondary-btn" >資源回收之力</button><button id="rules" class="ghost-btn">操作說明</button><button id="homeFullscreen" class="ghost-btn">⛶ ${fullscreenLabel()}</button></div><p class="fullscreen-tip">按開始遊戲進入全螢幕 · Esc 退出</p></div></div></section>`);
  button('start',()=>{if(!isFullscreen())void toggleFullscreen();ensureGame();stageInfo()});
  button('powersHome',powerRoom);
  button('rules',rules);
  button('homeFullscreen',toggleFullscreen);
}
function rules(){
  const controls=[['←|→','左右移動'],['↑','跳躍／二段跳'],['↓','蹲下'],['↓|↑','下穿平台'],['Shift','衝刺（短暫無敵）'],['Esc','退出全螢幕'],['1|2|3|4','寶箱答題'],['Enter','確認／拉動拉桿']];
  openModal(`<section class="rules-dialog rules-enhanced rule-notebook" aria-labelledby="rules-title"><header class="rules-banner"><span class="rule-recycle" aria-hidden="true">♻</span><h2 id="rules-title">遊戲規則</h2><span class="rule-leaf" aria-hidden="true">✦</span></header><div class="rule-columns"><section class="rule-sheet"><h3 class="rule-tab">操作按鍵</h3><div class="control-grid">${controls.map(([key,label])=>`<div><span class="rule-keys">${key.split('|').map(k=>`<kbd>${k}</kbd>`).join('')}</span><span>${label}</span></div>`).join('')}</div></section><section class="rule-sheet rule-skill-sheet"><h3 class="rule-tab">技能說明</h3><div class="rules-skills"><article class="rules-skill recycle-skill"><div><h3><kbd>A</kbd> 資源回收</h3><p>遠攻：攻擊資源回收怪物</p></div><img src="assets/img/garbage/bottle.svg" alt="" /></article><article class="rules-skill general-skill"><div><h3><kbd>S</kbd> 一般垃圾</h3><p>第一關遠攻；第二、三關近戰</p></div><img src="assets/img/garbage/lamp.svg" alt="" /></article></div><p class="rules-tip"><b>小提示</b> 對應技能傷害更高！<br><small>燈管寶劍為虛構技能；廢燈管須單獨回收。</small></p></section></div><div class="toolbar"><button id="back" class="primary-btn">關閉</button></div></section>`);
  button('back',()=>closeModal());
}

function adventureChrome(){setMusic('home');setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});}
function stageInfo(){
  adventureChrome();
  const c=collection();
  show(`
    <section class="adventure-page stage-map campus-page">
      <header class="adventure-heading">
        <h2>嘉商校園地圖</h2>
        <span class="adventure-counter">${c.count} / ${c.total} 資源回收之力</span>
      </header>
      <div class="campus-board" aria-label="嘉商校園選關圖">
        <img src="assets/img/ui/campus-map.svg" alt="">
        ${CAMPUS_LOCATIONS.map(location=>{
          const level=levelFor(location.id);
          const passed=c.owned.includes(location.id);
          const pin=`style="${campusPosition(location)}"`;
          return level
            ? `<button class="campus-pin stage-tile ${passed?'owned':''}" ${pin} id="stage${location.id}"><span>${location.name}</span><small>${passed?'已通關':'可挑戰'}</small></button>`
            : `<span class="campus-pin campus-future" ${pin}><span>${location.name}</span><small>未開放</small></span>`;
        }).join('')}
        <span class="campus-street campus-street-east">民樂街</span>
        <span class="campus-street campus-street-main">新生路</span>
        <span class="campus-gate">校門</span>
      </div>
      <div class="adventure-actions">
        <button id="homeBack" class="ghost-btn">返回首頁</button>
        <button id="powerEntry" class="primary-btn">資源回收之力收藏</button>
      </div>
    </section>`);
  LEVELS.forEach(level=>button('stage'+level.id,()=>start(level)));
  button('homeBack',home);
  button('powerEntry',powerRoom);
}
function powerRoom(){
  adventureChrome();
  const c=collection();
  const status=c.final?'已獲得 · 遊戲破關':c.ready?`${c.total} 種力量已集齊！`:`集齊 ${c.total} 種力量即可解鎖`;
  const action=c.final?'重看結局':c.ready?'喚醒最終之力':'尚未解鎖';
  show(`
    <section class="adventure-page power-room">
      <header class="adventure-heading">
        <div><small>RESOURCE RECYCLING POWER</small><h2>資源回收之力收藏</h2></div>
        <span class="adventure-counter">${c.count} / ${c.total}</span>
      </header>
      <div class="power-progress" role="progressbar" aria-label="資源回收之力蒐集進度" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.count}">
        <i style="width:${c.count/c.total*100}%"></i>
      </div>
      <div class="adventure-grid power-grid">
        ${POWERS.map(p=>{
          const owned=c.owned.includes(p.id),level=levelFor(p.id);
          return `<div class="adventure-tile power-tile ${owned?'owned':'pending'}" style="--power-color:${p.color}">
            <div class="collection-jewel"><span class="reward-orbit"></span>${gem(p,owned)}</div>
            <div class="power-copy"><strong class="reward-ribbon">${p.name}</strong><small>${owned?'已獲得':level?'尚未獲得':'尚未開放'}</small></div>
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
        <button id="powerStages" class="secondary-btn">選擇關卡</button>
      </footer>
    </section>`);
  button('powerBack',home);
  button('powerStages',stageInfo);
  if(c.ready)button('finalEntry',finale);
}

function finale(){
  if(!claimFinal()){powerRoom();return}
  adventureChrome();
  sfx('clear');
  show(`
    <section class="adventure-page finale">
      <div class="finale-rays" aria-hidden="true"></div>
      <div class="finale-card">
        <header class="finale-copy">
          <small>MISSION COMPLETE · ${POWERS.length} / ${POWERS.length}</small>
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

function start(l){
  ensureGame();
  battle(l,{records:showRecords,exit:home,lose:score=>{
    setMusic('home');sfx('lose');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    show(`<section class="defeat-view" data-stage="${l.id}" aria-label="挑戰失敗"><img class="defeat-art" src="assets/img/ui/${({1:'defeat-hero-scene.webp',2:'defeat-hero-hongdao.webp',3:'defeat-hero-pool.webp'})[l.id]}" alt="主角在${({1:'中正堂',2:'弘道樓',3:'游泳池'})[l.id]}前跪地痛哭"><div class="defeat-content"><h2>挑戰<span>失敗</span></h2><div class="defeat-points"><small>本次得分</small><strong>${score}</strong></div><div class="defeat-actions"><button id="retry" type="button">重新挑戰</button><button id="backHome" type="button">返回首頁</button></div></div></section>`);
    button('retry',()=>start(l));button('backHome',home);
  },win:score=>{
    setMusic('home');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    sorting(l,score,(total,earned,reward)=>result(l,total,earned,reward),(total)=>record(l.id,total));
  }});
}

function result(l,total,earned,reward){
  adventureChrome();
  const r=reward??record(l.id,total);
  const p=POWERS.find(p=>p.id===l.id);
  const c=collection();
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
                <small>${r.first?'獲得資源回收之力！':'資源回收之力已收藏'}</small>
              </div>
              <div class="result-score-board">
                <div class="total-score-label">本關總得分</div>
                <div class="result-stat">${total}<small> 分</small></div>
                <div class="result-score-lines">
                  <div><span>戰鬥與答題</span><b>${total-earned-CONFIG.score.clear}</b></div>
                  <div><span>分類加分</span><b>+${earned}</b></div>
                  <div><span>通關獎勵</span><b>+${CONFIG.score.clear}</b></div>
                  <div><span>本次冒險最高分</span><b>${r.highScore}</b></div>
                </div>
                <div class="result-owned">資源回收之力　${c.count} / ${c.total}</div>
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
  button('resultPowers',c.ready&&!c.final?finale:powerRoom);button('retry',()=>start(l));button('homeBtn2',stageInfo);
}

home();
