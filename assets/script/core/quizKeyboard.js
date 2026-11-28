// Capture only quiz shortcuts, before the shared combat keyboard listener.
export function bindQuizKeyboard({choose,confirm,isAnswered},target=window){
  function handler(e){
    const digit=/^(?:Digit|Numpad)([1-4])$/.exec(e.code||'')?.[1]??(/^[1-4]$/.test(e.key||'')?e.key:null);
    const enter=e.key==='Enter'||e.code==='Enter'||e.code==='NumpadEnter';
    if(!digit&&!enter)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(e.repeat)return;
    if(digit&&!isAnswered())choose(Number(digit)-1);
    else if(enter&&isAnswered())confirm();
  }
  target.addEventListener('keydown',handler,true);
  return ()=>target.removeEventListener('keydown',handler,true);
}
