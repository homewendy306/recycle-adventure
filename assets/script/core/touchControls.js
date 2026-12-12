import {touchDown,touchUp} from './input.js';
const pad=(code,label,desc)=>`<button type="button" class="touch-key" data-key="${code}" aria-label="${desc}">${label}</button>`;
export function touchMarkup(){return `<div class="touch-controls" aria-label="觸控遊戲操作"><div class="touch-group touch-move">${pad('ArrowLeft','◀','向左')}${pad('ArrowRight','▶','向右')}${pad('ArrowDown','▼','蹲下，搭配跳躍可下穿平台')}</div><div class="touch-group touch-actions">${pad('ShiftLeft','衝刺','衝刺')}${pad('ArrowUp','↑','跳躍')}${pad('KeyA','資源回收','資源回收技能')}${pad('KeyS','一般','一般垃圾技能')}</div></div><div class="rotate-tip">建議將裝置轉為橫向，或使用全螢幕遊玩。</div>`}
export function bindTouchControls(root){
  for(const b of root.querySelectorAll('.touch-key')){
    const held=new Set();
    b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();if(!touchDown(e.pointerId,b.dataset.key))return;held.add(e.pointerId);b.classList.add('held');try{b.setPointerCapture(e.pointerId)}catch{}});
    const up=e=>{touchUp(e.pointerId);held.delete(e.pointerId);if(!held.size)b.classList.remove('held')};
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,up);
    b.addEventListener('contextmenu',e=>e.preventDefault());
  }
}
