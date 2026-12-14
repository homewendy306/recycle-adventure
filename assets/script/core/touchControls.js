import {touchDown,touchUp} from './input.js';
const arrow=(rotation)=>`<svg viewBox="0 0 40 40" aria-hidden="true" style="transform:rotate(${rotation}deg)"><path d="M20 5 35 21H26V35H14V21H5Z" fill="currentColor" stroke="#0c2430" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const dashIcon=`<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M22 3 8 22h12l-3 15 17-22H22Z" fill="currentColor" stroke="#704b19" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
const pad=(code,icon,label,desc=label)=>`<button type="button" class="touch-key" data-key="${code}" aria-label="${desc}"><span class="touch-icon">${icon}</span><span class="touch-label">${label}</span></button>`;
export function touchMarkup(weapons=[]){
 const skill=(code,id,label)=>pad(code,`<img src="assets/img/garbage/${id}.svg" alt="" draggable="false">`,label);
 return `<div class="touch-controls" aria-label="觸控遊戲操作"><div class="touch-group touch-move" aria-label="方向鍵">${pad('ArrowUp',arrow(0),'跳躍')}${pad('ArrowLeft',arrow(-90),'左移')}${pad('ArrowRight',arrow(90),'右移')}${pad('ArrowDown',arrow(180),'蹲下','蹲下，搭配跳躍可下穿平台')}</div><div class="touch-group touch-actions" aria-label="技能操作">${pad('ShiftLeft',dashIcon,'衝刺')}${skill('KeyA',weapons[0]||'newspaper','資源回收')}${skill('KeyS',weapons[1]||'receipt','一般垃圾')}</div></div>`;
}
export function bindTouchControls(root){
  const controller=new AbortController(),opts={signal:controller.signal};
  const held=new Map();
  function up(id){const b=held.get(id);if(!b)return;held.delete(id);touchUp(id);if(![...held.values()].includes(b))b.classList.remove('held');try{if(b.hasPointerCapture(id))b.releasePointerCapture(id)}catch{}}
  const reset=()=>{for(const id of [...held.keys()])up(id)};
  for(const b of root.querySelectorAll('.touch-key')){
    b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();if(!touchDown(e.pointerId,b.dataset.key))return;held.set(e.pointerId,b);b.classList.add('held');try{b.setPointerCapture(e.pointerId)}catch{}},opts);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>up(e.pointerId),opts);
    b.addEventListener('contextmenu',e=>e.preventDefault(),opts);
  }
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>up(e.pointerId),opts);
  document.addEventListener('gameinputreset',reset,opts);
  window.addEventListener('blur',reset,opts);
  return ()=>{reset();controller.abort()};
}
