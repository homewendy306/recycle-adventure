import {clearInput} from './input.js';
import {setDeviceSuspended} from './audio.js';

export function isTouchDevice(){
  return matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(any-pointer: coarse)').matches);
}
export function isDeviceSuspended(){return document.hidden || document.documentElement?.classList?.contains('rotate-required')}
export function initMobile(){
  const stage=document.getElementById('stageViewport');
  const gate=document.getElementById('orientationGate');
  if(!stage||!gate)return;
  const portrait=matchMedia('(orientation: portrait)');
  const coarse=matchMedia('(any-pointer: coarse)');
  let blocked=false,focused=null,wasInert=false;
  function update(){
    const touch=isTouchDevice();
    const next=touch&&portrait.matches;
    document.documentElement.classList.toggle('touch-device',touch);
    document.documentElement.classList.toggle('rotate-required',next);
    if(next!==blocked){
      clearInput();
      if(next){focused=document.activeElement;wasInert=stage.inert;focused?.blur?.();stage.inert=true;gate.hidden=false;gate.focus({preventScroll:true});}
      else{gate.hidden=true;stage.inert=wasInert;if(focused?.isConnected&&!focused.matches('input,textarea,select'))focused.focus({preventScroll:true});focused=null;}
      blocked=next;
      document.dispatchEvent(new Event('gameinputreset'));
    }
    setDeviceSuspended(next||document.hidden);
  }
  function reset(){clearInput();update()}
  for(const query of [portrait,coarse]){if(query.addEventListener)query.addEventListener('change',update);else query.addListener(update)}
  window.addEventListener('resize',update);
  window.addEventListener('orientationchange',reset);
  window.addEventListener('pagehide',()=>{clearInput();setDeviceSuspended(true)});
  window.addEventListener('pageshow',reset);
  document.addEventListener('visibilitychange',reset);
  window.addEventListener('blur',clearInput);
  update();
}
