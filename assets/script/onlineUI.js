import {api,auth,validateCredentials} from './api.js';
import {API_ENV} from './config.js';
import {formatError} from './apiErrors.js';
import {showApiError} from './message.js';
import {online,loadOnline} from './systems/online.js';
import {openModal,closeModal,button} from './scene.js';
import {CAMPUS_LOCATIONS} from '../data/campusMap.js';

export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Load icon CSS only when needed; the form remains usable offline.
let iconsRequested=false;
function ensureIcons(){
 if(iconsRequested)return;iconsRequested=true;
 const link=document.createElement('link');link.rel='stylesheet';
 link.href='https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css';
 link.crossOrigin='anonymous';link.referrerPolicy='no-referrer';
 link.onload=async()=>{try{const fonts=await document.fonts.load('900 16px "Font Awesome 6 Free"');if(fonts.length)document.documentElement.classList.add('fa-ready')}catch{}};
 document.head.append(link);
}
const icon=name=>`<i class="fa-solid fa-${name} fa-ui" aria-hidden="true"></i>`;
const eyeSvg=visible=>visible
 ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.1 12s3.6-6 9.9-6 9.9 6 9.9 6-3.6 6-9.9 6-9.9-6-9.9-6Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>`
 : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M9.9 5.7A11.6 11.6 0 0 1 12 5.5c6.3 0 9.9 6.5 9.9 6.5a18.6 18.6 0 0 1-3.6 4.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M6.2 8.1A19.2 19.2 0 0 0 2.1 12s3.6 6.5 9.9 6.5c1.5 0 2.8-.3 4-.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.6 10.6A2.1 2.1 0 0 0 9.9 12c0 1.2 1 2.1 2.1 2.1.5 0 1-.2 1.4-.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const eyeIcon=visible=>icon(visible?'eye':'eye-slash')+eyeSvg(visible);
const passwordButton=(id,label)=>`<button type="button" class="eye-toggle is-hidden" data-eye="${id}" aria-label="顯示${label}" aria-pressed="false" title="顯示${label}">${eyeIcon(false)}</button>`;

function setEyeState(button,input){
 const hidden=input.type==='password';
 button.classList.toggle('is-hidden',hidden);
 button.classList.toggle('is-visible',!hidden);
 button.innerHTML=eyeIcon(!hidden);
 button.setAttribute('aria-pressed',String(!hidden));
 button.setAttribute('aria-label',hidden?`顯示${button.dataset.label||'密碼'}`:`隱藏${button.dataset.label||'密碼'}`);
 button.title=hidden?`顯示${button.dataset.label||'密碼'}`:`隱藏${button.dataset.label||'密碼'}`;
}

function bindPasswordToggles(form){
 for(const button of form.querySelectorAll('[data-eye]')){
  const input=document.getElementById(button.dataset.eye);
  button.dataset.label=button.dataset.eye==='accountConfirm'?'確認密碼':'密碼';
  setEyeState(button,input);
  button.onclick=()=>{
   const isHidden=input.type==='password';
   input.type=isHidden?'text':'password';
   setEyeState(button,input);
   input.focus({preventScroll:true});
   const end=input.value.length;
   try{input.setSelectionRange(end,end)}catch{}
  };
 }
}

// Remember only an explicitly chosen username, separately for each API environment.
const rememberedKey='recycle-remembered-username-'+API_ENV;
const readRemembered=()=>{try{const value=localStorage.getItem(rememberedKey)||'';return /^[a-z0-9_]{4,20}$/.test(value)?value:''}catch{return ''}};
function rememberUsername(username,enabled){try{if(enabled)localStorage.setItem(rememberedKey,username);else localStorage.removeItem(rememberedKey)}catch{}}
function accountDialogMarkup(register,prefill,notice){
 const passwordField=(id,label,autocomplete,placeholder)=>`<div class="auth-field">
  <label class="field-label" for="${id}">${label}</label>
  <div class="password-row input-shell">${icon('lock')}
   <input id="${id}" name="${id==='accountConfirm'?'confirmPassword':'password'}" type="password" autocomplete="${autocomplete}" required placeholder="${placeholder}" spellcheck="false" aria-describedby="${id}Help">
   ${passwordButton(id,label)}
  </div>
  <span class="field-help" id="${id}Help">${id==='accountConfirm'?'請輸入相同密碼。':'至少 8 個字元。'}</span>
 </div>`;
 return `<section class="online-dialog account-dialog ${register?'is-register':'is-login'}" aria-labelledby="accountTitle">
  <div class="account-layout">
   <aside class="account-hero" aria-label="會員功能">
    <div class="account-brand"><img src="assets/img/ui/main-logo.png" alt="垃圾分類大冒險"></div>
    <div class="account-hero-copy"><span class="account-kicker">RECYCLE ADVENTURE</span><h2>你的校園冒險<br>由此開始</h2><p>保存通關成績、蒐集資源回收之力，與其他玩家一較高下。</p></div>
    <div class="account-feature-list"><span>${icon('cloud')} 雲端紀錄</span><span>${icon('gem')} 晶石收藏</span><span>${icon('trophy')} 關卡排行</span></div>
   </aside>
   <div class="account-content">
    <header class="account-header"><div><span class="account-kicker">玩家會員中心</span><h2 id="accountTitle">${register?'建立玩家帳號':'歡迎回來'}</h2></div><button type="button" id="accountClose" class="account-close" aria-label="關閉會員視窗" title="返回">${icon('xmark')}<span class="fa-fallback">×</span></button></header>
    <div class="auth-tabs" role="group" aria-label="選擇會員操作"><button type="button" class="auth-tab ${register?'':'active'}" ${register?'id="accountSwitch"':'disabled aria-current="true"'}>${icon('right-to-bracket')} 登入</button><button type="button" class="auth-tab ${register?'active':''}" ${register?'disabled aria-current="true"':'id="accountSwitch"'}>${icon('user-plus')} 註冊</button></div>
    <form id="accountForm" class="auth-form" novalidate>
     <div class="auth-field"><label class="field-label" for="accountName">帳號</label><div class="input-shell">${icon('user')}<input id="accountName" name="username" autocomplete="username" required maxlength="20" value="${esc(prefill)}" placeholder="請輸入帳號" autocapitalize="none" spellcheck="false" aria-describedby="accountNameHelp"></div><span id="accountNameHelp" class="field-help">4–20 個小寫英數或底線。</span></div>
     ${passwordField('accountPassword','密碼',register?'new-password':'current-password','請輸入密碼')}
     ${register?passwordField('accountConfirm','確認密碼','new-password','請再次輸入密碼'):''}
     ${register?'':`<label class="remember-account" for="rememberAccount"><input type="checkbox" id="rememberAccount" ${readRemembered()?'checked':''}><span>記住帳號</span><small>僅保存帳號，不保存密碼</small></label>`}
     <p class="account-message" id="accountMessage" role="status" data-kind="${notice?'success':'info'}">${esc(notice)}</p>
     <button type="submit" id="accountSubmit" class="primary-btn account-submit">${icon(register?'user-plus':'right-to-bracket')}<span>${register?'建立帳號':'登入遊戲'}</span></button>
    </form>
    <button type="button" id="accountGuest" class="account-guest">${icon('gamepad')} 訪客遊玩</button>
    <div class="server-box"><div class="server-line"><span>${icon('server')} 線上服務</span><button id="accountWake" type="button" class="server-check-btn">${icon('rotate')} 檢查／喚醒</button></div><p id="wakeStatus" role="status" class="account-message wake-message"></p><small>免費服務首次連線可能較久，等待時仍可訪客遊玩。</small></div>
   </div>
  </div>
 </section>`;
}

export function accountDialog({onLogin,onGuest},register=false,prefill='',notice=''){
 ensureIcons();
 api.interruptRestore();
 const dialogController=new AbortController();
 const newOperation=()=>{const controller=new AbortController();const stop=()=>controller.abort('dialogClosed');if(dialogController.signal.aborted)stop();else dialogController.signal.addEventListener('abort',stop,{once:true});return {controller,dispose:()=>dialogController.signal.removeEventListener('abort',stop)}};
 openModal(accountDialogMarkup(register,prefill||(!register?readRemembered():''),notice),()=>dialogController.abort('dialogClosed'));
 const form=document.getElementById('accountForm');
 const message=document.getElementById('accountMessage');
 const submit=document.getElementById('accountSubmit');
 let pending=false;
 const switchButton=document.getElementById('accountSwitch');
 const setMessage=(text,kind='info')=>{message.textContent=text;message.dataset.kind=kind};
 const setPending=value=>{pending=value;submit.disabled=value;switchButton.disabled=value;form.setAttribute('aria-busy',String(value));submit.querySelector('span').textContent=value?'處理中…':register?'建立帳號':'登入遊戲'};
 bindPasswordToggles(form);
 const remember=document.getElementById('rememberAccount');
 remember?.addEventListener('change',()=>{if(!remember.checked)rememberUsername('',false)});
 (document.getElementById('accountName').value&&!register?document.getElementById('accountPassword'):document.getElementById('accountName')).focus({preventScroll:true});
 form.addEventListener('input',()=>{if(!pending&&message.dataset.kind==='error'){setMessage('');for(const input of form.querySelectorAll('input'))input.removeAttribute('aria-invalid')}});

 const wake=document.getElementById('accountWake');
 const wakeStatus=document.getElementById('wakeStatus');
 let waking=false;
 let wakeFlight=null;
 const ensureWake=()=>{
  if(wakeFlight)return wakeFlight;
  waking=true;
  wake.disabled=true;
  const operation=newOperation();
  wakeFlight=api.checkConnection(operation.controller,(i,total)=>{
   if(form.isConnected){wakeStatus.textContent=`正在喚醒伺服器（${i}/${total}），可隨時返回或訪客遊玩。`;wakeStatus.dataset.kind='info'}
  }).finally(()=>{
   operation.dispose();
   waking=false;
   wakeFlight=null;
   if(form.isConnected)wake.disabled=false;
  });
  return wakeFlight;
 };

 wake.onclick=async()=>{
  if(waking||pending)return;
  try{
   await ensureWake();
   if(form.isConnected){wakeStatus.textContent='伺服器已回應，可繼續登入。';wakeStatus.dataset.kind='success'}
  }catch(error){
   if(form.isConnected){wakeStatus.textContent=formatError(error);wakeStatus.dataset.kind='error'}
  }finally{
   waking=false;
   if(form.isConnected)wake.disabled=false;
  }
 };

 button('accountClose',()=>closeModal());
 button('accountGuest',()=>{closeModal();onGuest()});
 button('accountSwitch',()=>{
  if(!pending)accountDialog({onLogin,onGuest},!register,document.getElementById('accountName').value);
 });

 form.onsubmit=async event=>{
  event.preventDefault();
  if(pending)return;
  const passwordInput=document.getElementById('accountPassword');
  const confirmInput=document.getElementById('accountConfirm');
  const result=validateCredentials(document.getElementById('accountName').value,passwordInput.value,confirmInput?.value);
  if(result.error){
   setMessage('HTTP —（未送出請求） · '+result.error,'error');
   const name=document.getElementById('accountName');
   const invalid=!/^[a-z0-9_]{4,20}$/.test(name.value.trim().toLowerCase())?name:passwordInput.value.length<8||new TextEncoder().encode(passwordInput.value).length>256?passwordInput:confirmInput||passwordInput;
   invalid.setAttribute('aria-invalid','true');invalid.focus();return;
  }
  setPending(true);
  setMessage('連線中…');
  try{
   if(wakeFlight||api.needsWake()){
    try{
     await ensureWake();
     if(form.isConnected){wakeStatus.textContent='伺服器已回應。';wakeStatus.dataset.kind='success'}
    }catch(error){
     if(dialogController.signal.aborted)return;
     if(form.isConnected){wakeStatus.textContent=formatError(error)+' · 仍會嘗試帳號服務一次。';wakeStatus.dataset.kind='error'}
    }
   }
   if(!form.isConnected||dialogController.signal.aborted)return;
   message.textContent=register?'正在註冊（最多 30 秒）…':'正在登入（最多 30 秒）…';
   const operation=newOperation();
   try{if(register){
    await api.register(result.username,result.password,operation.controller);
    if(form.isConnected)accountDialog({onLogin,onGuest},false,result.username,'註冊成功，請登入。');
   }else{
    const shouldRemember=Boolean(remember?.checked);
    await api.login(result.username,result.password,operation.controller);
    if(form.isConnected){
      rememberUsername(result.username,shouldRemember&&Boolean(remember?.checked));
      closeModal();
      onLogin();
      void loadOnline();
    }
   }}finally{operation.dispose()}
  }catch(error){
   if(form.isConnected){
    setMessage(formatError(error),'error');
    if(error.code==='USERNAME_EXISTS')document.getElementById('accountName').setAttribute('aria-invalid','true');
    if(error.code==='INVALID_CREDENTIALS')passwordInput.setAttribute('aria-invalid','true');
   }
  }finally{
   pending=false;
   if(form.isConnected){
    setPending(false);
    passwordInput.value='';passwordInput.type='password';
    if(confirmInput){confirmInput.value='';confirmInput.type='password'}
    bindPasswordToggles(form);
   }
  }
 };
}

export function leaderboardDialog(member,onLogin){
 const stagesById=new Map((online.cache.stages?.data??[]).map(stage=>[stage.id,stage]));
 const ids=CAMPUS_LOCATIONS.map(({id,name})=>({
  id,name:String(stagesById.get(id)?.name??'').trim()||name
 })).sort((a,b)=>a.id-b.id);

 openModal(`
  <section class="leaderboard-dialog" aria-labelledby="leaderboardTitle">
   <header class="leaderboard-header">
    <span class="leaderboard-crest" aria-hidden="true">♻</span>
    <div class="leaderboard-heading">
     <h2 id="leaderboardTitle">關卡排行榜</h2>
     <p id="rankStatus" role="status"></p>
    </div>
    <label class="leaderboard-stage">選擇關卡
     <select id="rankStage">${ids.map(({id,name})=>`<option value="${id}">${esc(name)}</option>`).join('')}</select>
    </label>
   </header>
   <div id="rankTable" class="leaderboard-scroll" role="region" aria-label="排行榜名次與分數" tabindex="0"></div>
   <footer class="leaderboard-footer">
    <p id="myRank" class="leaderboard-personal">我的排名：—</p>
    <div class="leaderboard-actions">
     ${!member?'<button id="rankLogin" type="button">會員登入</button>':''}
     <button id="rankClose" type="button">關閉</button>
    </div>
   </footer>
  </section>`);

 const sel=document.getElementById('rankStage');
 const status=document.getElementById('rankStatus');
 const table=document.getElementById('rankTable');
 const mine=document.getElementById('myRank');
 let seq=0;
 const scoreFormat=new Intl.NumberFormat('zh-TW');
 const showScore=value=>Number.isFinite(value)?scoreFormat.format(value):'—';

 button('rankClose',()=>closeModal());
 button('rankLogin',()=>{closeModal();onLogin?.()});

 const render=async()=>{
  const req=++seq;
  const id=Number(sel.value);
  const gen=auth.snapshot().generation;
  table.replaceChildren();
  table.scrollTop=0;
  mine.textContent='我的排名：—';
  if(!member||!auth.snapshot().user){
   status.textContent='訪客不上榜';
   return;
  }
  status.textContent='取得排行榜…';
  try{
   const d=await api.getLeaderboard(id);
   if(!sel.isConnected||req!==seq||gen!==auth.snapshot().generation)return;
   if(d.stageId!==id||!Array.isArray(d.rankings))throw Error();
   status.textContent=`共 ${d.totalPlayers} 位玩家 · 前 ${d.limit} 名`;
   if(d.rankings.length){
    table.innerHTML=`
     <table class="leaderboard-table">
      <colgroup><col class="leaderboard-rank-col"><col><col class="leaderboard-score-col"></colgroup>
      <thead><tr><th scope="col">名次</th><th scope="col">玩家</th><th scope="col">最高分</th></tr></thead>
      <tbody>${d.rankings.slice(0,100).map(row=>{
       const medal=[1,2,3].includes(row.rank)?` data-medal="${row.rank}"`:'';
       return `<tr${medal}${row.isMe?' class="leaderboard-self"':''}>
        <td><span class="leaderboard-place">${esc(row.rank)}</span></td>
        <td class="leaderboard-player">${esc(row.displayName)}${row.isMe?' <span class="leaderboard-you">你</span>':''}</td>
        <td>${esc(showScore(row.score))}</td>
       </tr>`;
      }).join('')}</tbody>
     </table>`;
   }else{
    status.textContent='目前沒有玩家上榜。';
   }
   mine.textContent=d.myRanking?`我的排名：第 ${d.myRanking.rank} 名 · ${showScore(d.myRanking.score)} 分`:'我的排名：尚未上榜';
  }catch(error){
   if(sel.isConnected&&req===seq&&(gen===auth.snapshot().generation||auth.snapshot().reason==='expired')){
    status.textContent='目前無法取得線上排行榜';
    showApiError(error);
    mine.textContent='我的排名：未取得';
   }
  }
 };

 sel.onchange=render;
 void render();
}
