// Keep the game coordinates unchanged. Fullscreen only changes the viewport.
let noticeTimer;
function fullscreenDocument(){
  if(typeof window!=='undefined'&&window.frameElement?.id==='gameFrame')return window.parent.document;
  return document;
}
export function isFullscreen(doc=fullscreenDocument()){return Boolean(doc.fullscreenElement||doc.webkitFullscreenElement)}
export function fullscreenLabel(doc=fullscreenDocument()){return isFullscreen(doc)?'退出全螢幕':'全螢幕'}
function refresh(){
  const button=document.getElementById('btnFullscreen');
  const label=fullscreenLabel();
  if(!button)return;
  button.innerHTML=`<span aria-hidden="true">${isFullscreen()?'⤢':'⛶'}</span><span class="chrome-label">${label}</span>`;
  button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(isFullscreen()));
  const home=document.getElementById('homeFullscreen');if(home)home.textContent='⛶ '+label;
}
function notice(message){const el=document.getElementById('fullscreenNotice');if(!el)return;el.textContent=message;el.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{el.hidden=true},4600)}
export async function toggleFullscreen(){
  const doc=fullscreenDocument();
  try{
    if(isFullscreen(doc)){
      const exit=doc.exitFullscreen||doc.webkitExitFullscreen;
      if(!exit)throw new Error('exit unsupported');await exit.call(doc);
    }else{
      const root=doc.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
      if(!request)throw new Error('fullscreen unsupported');await request.call(root);
    }
    refresh();
  }catch{notice('此瀏覽器未允許全螢幕。電腦可試用 F11；手機建議橫向遊玩。');refresh()}
}
let autoAttempted=false;
async function tryEnterFullscreen(showNotice=false){
  const doc=fullscreenDocument();
  if(isFullscreen(doc))return true;
  try{
    const root=doc.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
    if(!request)throw new Error('fullscreen unsupported');
    await request.call(root);
    refresh();
    return true;
  }catch(err){
    refresh();
    if(showNotice)notice('瀏覽器尚未允許自動全螢幕，可再點一下畫面或按全螢幕按鈕。');
    return false;
  }
}
export function initFullscreen(auto=false){
  const b=document.getElementById('btnFullscreen');if(b)b.onclick=toggleFullscreen;
  const doc=fullscreenDocument();
  doc.addEventListener('fullscreenchange',refresh);doc.addEventListener('webkitfullscreenchange',refresh);
  if(auto){
    const enter=async(showNotice=false)=>{if(autoAttempted||isFullscreen())return;autoAttempted=true;const ok=await tryEnterFullscreen(showNotice);if(!ok)autoAttempted=false;};
    const immediate=()=>enter(false);
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',immediate,{once:true});else setTimeout(immediate,0);
    window.addEventListener('pageshow',()=>{if(!isFullscreen())enter(false)},{once:true});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!isFullscreen())enter(false)},{once:true});
    const first=e=>{if(e.code==='Escape'||e.target?.closest?.('#btnFullscreen,#homeFullscreen')){autoAttempted=true;return}enter(true)};
    document.addEventListener('click',first,{capture:true,once:true});
    document.addEventListener('touchstart',first,{capture:true,once:true,passive:true});
    document.addEventListener('keydown',first,{capture:true,once:true});
    document.addEventListener('keydown',e=>{if(e.code==='Escape'){autoAttempted=true;if(isFullscreen()){e.preventDefault();e.stopImmediatePropagation();const exit=doc.exitFullscreen||doc.webkitExitFullscreen;exit?.call(doc)}}},true);
  }
  refresh();
}
