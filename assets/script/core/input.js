export const keys=new Set(); export const pressed=new Set();
const physical=new Set(), touch=new Map();
let jumpEdges=0;
export function consumeJumpPress(){
  // Preserve two separate taps arriving between animation frames.
  if(jumpEdges>0){jumpEdges--;return true;}
  return false;
}
const activeOverlay=()=>document.hidden||document.documentElement?.classList?.contains('rotate-required')||document.querySelector('.overlay:not([hidden]),.overlay-root:not([hidden])')?.classList;
function down(code){if(!keys.has(code)){pressed.add(code);if(code==='ArrowUp')jumpEdges=Math.min(2,jumpEdges+1);}keys.add(code)}
function release(code){if(!physical.has(code)&&![...touch.values()].includes(code))keys.delete(code)}
addEventListener('keydown',e=>{if(e.target?.matches?.('input,textarea,select')||activeOverlay())return;if(!(['ArrowDown','ArrowLeft','ArrowRight','ArrowUp','KeyA','KeyS','ShiftLeft','ShiftRight'].includes(e.code)||/^(Digit|Numpad)[1-7]$/.test(e.code)))return;e.preventDefault();if(e.repeat&&!physical.has(e.code))return;physical.add(e.code);down(e.code)});
addEventListener('keyup',e=>{physical.delete(e.code);release(e.code)});addEventListener('blur',clearInput);
export function touchDown(id,code){if(activeOverlay())return false;if(touch.has(id))touchUp(id);touch.set(id,code);down(code);return true}
export function touchUp(id){const code=touch.get(id);touch.delete(id);if(code)release(code)}
export function clearInput(){keys.clear();pressed.clear();physical.clear();touch.clear();jumpEdges=0;document.querySelectorAll?.('.touch-key.held').forEach(b=>b.classList.remove('held'));document.dispatchEvent?.(new Event('gameinputreset'))}
