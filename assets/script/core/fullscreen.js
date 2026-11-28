// Keep the game coordinates unchanged. Fullscreen only changes the viewport.
let noticeTimer;
export function isFullscreen(doc=document){return Boolean(doc.fullscreenElement||doc.webkitFullscreenElement)}
export function fullscreenLabel(doc=document){return isFullscreen(doc)?'退出全螢幕':'全螢幕'}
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
  try{
    if(isFullscreen()){
      const exit=document.exitFullscreen||document.webkitExitFullscreen;
      if(!exit)throw new Error('exit unsupported');await exit.call(document);
    }else{
      const root=document.documentElement,request=root.requestFullscreen||root.webkitRequestFullscreen;
      if(!request)throw new Error('fullscreen unsupported');await request.call(root);
    }
    refresh();
  }catch{notice('此瀏覽器未允許全螢幕。電腦可試用 F11；手機建議橫向遊玩。');refresh()}
}
export function initFullscreen(){
  const b=document.getElementById('btnFullscreen');if(b)b.onclick=toggleFullscreen;
  document.addEventListener('fullscreenchange',refresh);document.addEventListener('webkitfullscreenchange',refresh);
  refresh();
}
