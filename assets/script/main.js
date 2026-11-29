import {initFullscreen,toggleFullscreen,fullscreenLabel} from './core/fullscreen.js';
import {setMusic,sfx} from './core/audio.js';
import {LEVELS} from './data.js';
import {CONFIG} from './config.js';
import {show,button,setChrome,openModal,closeModal} from './scene.js';
import {POWERS} from '../data/powers.js';
import {load,record,collection,claimFinal,saveSummary,newGame,ensureGame} from './systems/save.js';
import {battle} from './scenes/battleScene.js';
import {sorting} from './scenes/sortingScene.js';

const stageNumber=id=>String(id).padStart(2,'0');
const levelFor=id=>LEVELS.find(l=>l.id===id);
const gem=(p,owned=true)=>`<span class="power-gem ${owned?'':'unowned'}" style="--power-color:${p.color}" aria-hidden="true">${owned?p.symbol:'?'}</span>`;
initFullscreen();

function showRecords(onClose){
  const s=load();
  openModal(`<h2>遊戲紀錄</h2><table class="record-table"><thead><tr><th>關卡</th><th>是否通關</th><th>最高分</th></tr></thead><tbody>${POWERS.map(p=>`<tr><td>${stageNumber(p.id)} ${levelFor(p.id)?.name||'製作中'}</td><td>${s[p.id]?.cleared?'已通關':levelFor(p.id)?'尚未通關':'尚未開放'}</td><td>${s[p.id]?.highScore||0}</td></tr>`).join('')}</tbody></table><div class="dialog-actions"><button id="closeModalBtn">關閉</button></div>`,onClose);
  document.getElementById('closeModalBtn').onclick=()=>closeModal();
}

function home(){
  setMusic('home');
  setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
  const slot=saveSummary();
  const stamp=slot.updatedAt?new Date(slot.updatedAt).toLocaleString('zh-TW',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'舊版紀錄';
  show(`<section class="home-screen save-home"><div class="home-wind" aria-hidden="true"></div><div class="home-art" aria-hidden="true"><div class="hero-crystal-figure"><img class="hero-crystal-body" src="assets/img/ui/hero-crystal-clean.png" alt=""><img class="hero-blink" src="assets/img/ui/hero-blink.svg" alt=""><div class="hero-crystal-float"><img class="hero-crystal-fx" src="assets/img/ui/hero-crystal-hover.png" alt=""></div></div><img class="enemy-two" src="assets/img/monsters/newspaper.png"><img class="enemy-figure" src="assets/img/monsters/cardboard.png"></div><div class="home-panel"><header class="home-brand"><div class="home-main-logo-wrap"><img class="home-main-logo" src="assets/img/ui/main-logo.png" alt="垃圾分類大冒險｜校園回收之旅，為環境盡一份心"><span class="home-main-logo-flash" aria-hidden="true"></span></div><h1 class="sr-only">垃圾分類大冒險</h1><div class="sr-only">${POWERS.length} 種回收之力 · 嘉商校園冒險</div></header><div class="home-menu"><section class="save-slot" aria-label="冒險存檔"><div class="save-slot-top"><span>冒險存檔 01</span><b>${slot.hasSave?slot.final?'已破關':'已建立':'尚無存檔'}</b></div><div class="save-slot-progress"><span>回收之力</span><strong>${slot.count} / ${slot.total}</strong></div><div class="save-slot-meter" role="progressbar" aria-label="回收之力" aria-valuemin="0" aria-valuemax="${slot.total}" aria-valuenow="${slot.count}"><i style="width:${slot.count/slot.total*100}%"></i></div><small>${slot.hasSave?`${slot.lastStage?`最近通關：第 ${slot.lastStage} 關 · `:''}${stamp}`:'開始冒險後自動建立存檔'}</small>${slot.storageOK?'':'<small class="save-warning" role="alert">瀏覽器儲存不可用，進度可能無法保留。</small>'}</section><div class="home-actions save-actions"><button id="start" class="primary-btn" ${slot.hasSave?'':'disabled'}>▶ 繼續進度</button><button id="newGame" class="${slot.hasSave?'ghost-btn':'primary-btn'}">${slot.hasSave?'重新開始':'開始新遊戲'}</button><button id="powersHome" class="secondary-btn">回收之力</button><button id="rules" class="ghost-btn">操作說明</button><button id="homeFullscreen" class="ghost-btn">⛶ ${fullscreenLabel()}</button></div><p class="fullscreen-tip">建議全螢幕遊玩 · 通關自動存檔</p></div></div></section>`);
  button('start',()=>{if(saveSummary().hasSave)stageInfo()});
  button('newGame',requestNewGame);
  button('powersHome',powerRoom);
  button('rules',rules);
  button('homeFullscreen',toggleFullscreen);
}
function requestNewGame(){
  const slot=saveSummary();
  if(!slot.hasSave){if(newGame())stageInfo();else saveError();return}
  openModal(`<h2>重新開始冒險？</h2><p>目前已蒐集 <strong>${slot.count} / ${slot.total}</strong> 種回收之力。</p><p>重新開始會清除這個存檔的所有關卡紀錄、最高分、回收之力與最終破關紀錄，無法復原。音量設定不受影響。</p><div class="dialog-actions reset-actions"><button id="cancelNew">取消，保留進度</button><button id="confirmNew" class="reset-confirm">確認重新開始</button></div>`);
  button('cancelNew',()=>closeModal());
  button('confirmNew',()=>{if(newGame()){closeModal(false);stageInfo()}else saveError()});
}
function saveError(){
  openModal(`<h2>無法建立存檔</h2><p>瀏覽器目前無法寫入本機儲存。原有存檔未被覆蓋，請確認瀏覽器允許網站儲存資料後再試。</p><div class="dialog-actions"><button id="saveErrorClose">返回</button></div>`);
  button('saveErrorClose',()=>closeModal());
}

function rules(){
  setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
  show(`<div class="panel"><h2>遊戲說明</h2><p>建議使用全螢幕與橫向畫面。支援鍵盤及觸控操作；手機可用畫面上的方向與攻擊按鈕。這是一個以垃圾分類為主題的 2D 橫向動作遊戲。你要操作主角，在校園場景中清除垃圾小怪，接著挑戰各關魔王，最後完成垃圾分類。</p><ul class="rules-list"><li>← / →：左右移動</li><li>↑ 或 C：跳躍</li><li>↓：蹲下</li><li>站在平台上時，按住 ↓ 再按 ↑ 或 C：向下穿越平台</li><li>Z：衝刺。衝刺期間（預設 ${CONFIG.dashDuration} 秒）免疫小怪及魔王傷害，可穿過敵人；衝刺結束即恢復正常受傷判定。在地面或平台衝刺後，紅色特效與倒數提示持續 3 秒（此強化不提供無敵）；期間快速按兩次 C 或 ↑ 可二段跳，不必等到跳躍最高點。落地或時間結束後重置。</li><li>X：攻擊（可按住）。1 為遠距離投擲，2 為近距離揮擊（第一關：報紙／衛生紙；第二關：寶特瓶／吸管）。</li><li>數字 1 / 2：切換武器分類</li><li>寶箱答題：數字 1～4 直接選答案，Enter 繼續戰鬥</li><li>每次攻擊只會命中一個目標</li><li>分類正確會造成更高傷害；分類錯誤傷害較低。小怪須正確分類才能擊倒，魔王則可用任何武器擊倒。魔王血條旁會提示當前屬性與建議武器，血量低於或等於 20% 時會優先使用一次大招</li><li>小怪會彼此保留距離，不會重疊</li></ul><div class="toolbar"><button id="back" class="primary-btn">返回首頁</button></div></div>`);
  button('back',home);
}

function adventureChrome(){setMusic('home');setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});}
function stageInfo(){
  adventureChrome();const c=collection();
  show(`<section class="adventure-page stage-map"><header class="adventure-heading"><div><small>RECYCLE ADVENTURE</small><h2>選擇關卡</h2></div><span class="adventure-counter">${c.count} / ${c.total} 回收之力</span></header><div class="adventure-grid">${POWERS.map(p=>{const l=levelFor(p.id),owned=c.owned.includes(p.id);return `<button class="adventure-tile stage-tile ${l?'':'pending'} ${owned?'owned':''}" id="stage${p.id}" ${l?'':'disabled'} style="--power-color:${p.color}">${l?`<img src="${l.background}" alt="">`:''}<span class="tile-number">${stageNumber(p.id)}</span><span class="tile-state">${owned?'✓ 已通關':l?'可挑戰':'製作中'}</span><span class="tile-label"><strong>${l?.name||'尚未開放'}</strong><small>${l?p.name:'預留關卡'}</small></span></button>`}).join('')}</div><div class="adventure-actions"><button id="homeBack" class="ghost-btn">返回首頁</button><button id="powerEntry" class="primary-btn">回收之力收藏</button></div></section>`);
  LEVELS.forEach(l=>button('stage'+l.id,()=>start(l)));button('homeBack',home);button('powerEntry',powerRoom);
}
function powerRoom(){
  adventureChrome();const c=collection();
  show(`<section class="adventure-page power-room"><header class="adventure-heading"><div><small>RECYCLING POWER</small><h2>回收之力收藏</h2></div><span class="adventure-counter">${c.count} / ${c.total}</span></header><div class="power-progress" role="progressbar" aria-label="回收之力蒐集進度" aria-valuemin="0" aria-valuemax="${c.total}" aria-valuenow="${c.count}"><i style="width:${c.count/c.total*100}%"></i></div><div class="adventure-grid power-grid">${POWERS.map(p=>{const owned=c.owned.includes(p.id),l=levelFor(p.id);return `<div class="adventure-tile power-tile ${owned?'owned':'pending'}">${gem(p,owned)}<strong>${p.name}</strong><small>${owned?'已獲得':l?'尚未獲得':'尚未開放'}</small></div>`}).join('')}</div><div class="final-gate"><span class="power-gem final-gem ${c.ready?'':'unowned'}">${c.ready?'♻':'?'}</span><div><strong>最終回收之力</strong><small>${c.final?'已獲得 · 遊戲破關':c.ready?`${c.total} 種力量已集齊！`:`集齊 ${c.total} 種力量即可解鎖`}</small></div><button class="primary-btn" id="finalEntry" ${c.ready?'':'disabled'}>${c.final?'重看結局':c.ready?'喚醒最終之力':'尚未解鎖'}</button></div><div class="adventure-actions"><button id="powerBack" class="ghost-btn">返回首頁</button><button id="powerStages" class="secondary-btn">選擇關卡</button></div></section>`);
  button('powerBack',home);button('powerStages',stageInfo);if(c.ready)button('finalEntry',finale);
}
function finale(){
  if(!claimFinal()){powerRoom();return}adventureChrome();sfx('clear');
  show(`<section class="adventure-page finale"><div class="finale-rays" aria-hidden="true"></div><div class="finale-card"><div class="fusion-visual" aria-hidden="true"><div class="fusion-fragments">${POWERS.map((p,i)=>`<span class="fusion-piece" style="--angle:${360*i/POWERS.length}deg;--reverse:${-360*i/POWERS.length}deg">${gem(p)}</span>`).join('')}</div><div class="fusion-flash"></div><span class="power-gem final-gem">♻</span></div><small>MISSION COMPLETE · ${POWERS.length} / ${POWERS.length}</small><h2>最終回收之力</h2><h3>遊戲破關！</h3><p>所有回收之力匯聚，嘉商校園恢復整潔！</p>${saveSummary().storageOK?'':'<p class="save-warning">存檔失敗：結局紀錄僅保留於目前頁面。</p>'}<div class="adventure-actions"><button id="finalHome" class="ghost-btn">返回首頁</button><button id="finalCollection" class="primary-btn">查看收藏</button></div></div></section>`);button('finalHome',home);button('finalCollection',powerRoom);
}

function start(l){
  ensureGame();
  battle(l,{records:showRecords,exit:home,lose:score=>{
    setMusic('home');sfx('lose');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    show(`<div class="panel"><h2>挑戰失敗</h2><p>再試一次就有機會通關！</p><div class="result-stat">${score}</div><p>本次得分 ${score}</p><div class="toolbar"><button id="retry" class="primary-btn">重新挑戰</button><button id="backHome" class="ghost-btn">返回首頁</button></div></div>`);
    button('retry',()=>start(l));button('backHome',home);
  },win:score=>{
    setMusic('home');
    setChrome({onHome:home,onRecord:showRecords,onPause:null,pauseEnabled:false});
    sorting(l,score,(total,earned,reward)=>result(l,total,earned,reward),(total)=>record(l.id,total));
  }});
}

function result(l,total,earned,reward){
  adventureChrome();const r=reward??record(l.id,total),p=POWERS.find(p=>p.id===l.id);const c=collection();
  show(`<section class="panel stage-result power-result"><div class="stage-result-card"><h2>第 ${l.id} 關完成！</h2><div class="result-power">${gem(p)}<div><small>${r.first?'新獲得！':'已收藏'}</small><strong>${p.name}</strong></div><b>${c.count} / ${c.total}</b></div><div class="result-stat">${total}</div><p class="stage-result-details"><span>分類加分：${earned}</span><span>最高分：${r.highScore}</span>${r.storageOK===false?'<span class="save-warning">存檔失敗：本次進度僅保留在目前頁面</span>':''}</p><div class="toolbar"><button id="resultPowers" class="primary-btn">${c.ready&&!c.final?'喚醒最終之力':'查看回收之力'}</button><button id="retry" class="ghost-btn">再次挑戰</button><button id="homeBtn2" class="ghost-btn">選擇關卡</button></div></div></section>`);
  button('resultPowers',c.ready&&!c.final?finale:powerRoom);button('retry',()=>start(l));button('homeBtn2',stageInfo);
}

home();
