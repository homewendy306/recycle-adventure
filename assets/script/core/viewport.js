// One document: keep a 1280 x 710 logical stage; native scenes use real viewport.
export function fitGameScale(viewWidth,viewHeight,gameWidth,gameHeight){
  return Math.min(viewWidth/gameWidth,viewHeight/gameHeight);
}
export function isNativeScene(screen){
  const scene=screen?.firstElementChild;
  return Boolean(scene?.matches('.defeat-view,.sorting-stage,.result-full,.power-room,.finale') || screen?.querySelector('.overlay .dialog.chest-slots'));
}
export function initViewport(){
  const stage=document.getElementById('stageViewport');
  const screen=document.getElementById('screen');
  if(!stage||!screen)return;
  function update(){
    const modal=Boolean(document.querySelector('#overlay:not([hidden]) .modal-card, #screen .overlay:not([hidden]) .dialog:not(.chest-slots)')) && document.documentElement.classList.contains('touch-device');
    const native=isNativeScene(screen);
    stage.classList.toggle('mobile-modal',modal);
    const slot=Boolean(screen.querySelector('.overlay .dialog.chest-slots'));
    stage.classList.toggle('native-scene',native);
    document.documentElement.classList.toggle('native-post-scene',native&&!slot);
    document.documentElement.classList.toggle('native-slot-scene',slot);
    document.documentElement.dataset.sceneMode=native?'native':'fixed';
    document.documentElement.dataset.sceneType=screen.firstElementChild?.classList.contains('campus-page')?'map':'';
    const bodyStyle=getComputedStyle(stage.parentElement);
    const availableWidth=stage.parentElement.clientWidth-parseFloat(bodyStyle.paddingLeft||0)-parseFloat(bodyStyle.paddingRight||0);
    const availableHeight=stage.parentElement.clientHeight-parseFloat(bodyStyle.paddingTop||0)-parseFloat(bodyStyle.paddingBottom||0);
    const vv=window.visualViewport;
    stage.style.setProperty('--modal-height',`${vv?.height||availableHeight}px`);
    stage.style.setProperty('--modal-top',`${vv?.offsetTop||0}px`);
    stage.style.setProperty('--game-scale',String(fitGameScale(availableWidth,availableHeight,1280,710)));
  }
  update();
  new MutationObserver(records=>{
    if(records.some(({target})=>target===screen||target.id==='sortingClear'||target.classList?.contains('chest-slots')||target.classList?.contains('overlay')||target.classList?.contains('dialog')))update();
  }).observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  const overlay=document.getElementById('overlay');
  if(overlay)new MutationObserver(update).observe(overlay,{childList:true,attributes:true,attributeFilter:['hidden']});
  window.addEventListener('resize',update);
  window.visualViewport?.addEventListener('resize',update);
  window.visualViewport?.addEventListener('scroll',update);
  document.addEventListener('gameinputreset',update);
  document.addEventListener('fullscreenchange',update);
  document.addEventListener('webkitfullscreenchange',update);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(update).observe(stage.parentElement);
}
if(typeof document!=='undefined')initViewport();
