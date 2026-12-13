export function fitGameScale(viewWidth,viewHeight,gameWidth,gameHeight){
  return Math.min(viewWidth/gameWidth,viewHeight/gameHeight);
}

function hostedScene(scene){
  if(!scene)return '';
  const has=name=>scene.classList.contains(name);
  if(has('defeat-view'))return '';
  if(has('sorting-stage'))return scene.querySelector('#sortingClear')?.hidden===false?'sorting-score':'sorting';
  if(has('result-full'))return 'reward';
  if(has('power-room'))return 'collection';
  if(has('finale'))return 'ending';
  if(has('campus-page'))return 'map';
  return '';
}

if(typeof document!=='undefined'){
  const frame=document.getElementById('gameFrame');
  const viewport=frame.parentElement;
  const defeatHost=document.getElementById('defeatHost');
  const update=()=>{
    const scale=fitGameScale(viewport.clientWidth,viewport.clientHeight,frame.width,frame.height);
    frame.style.setProperty('--game-scale',String(scale));
  };
  update();
  window.addEventListener('resize',update);
  document.addEventListener('fullscreenchange',update);
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(update).observe(viewport);
  let sceneObserver;
  function watchScene(){
    sceneObserver?.disconnect();
    const gameDocument=frame.contentDocument;
    const screen=gameDocument?.getElementById('screen');
    const updateBackdrop=()=>{
      const defeat=screen?.firstElementChild;
      const stage=defeat?.classList.contains('defeat-view')?defeat.dataset.stage:'';
      const active=['1','2','3'].includes(stage);
      // Do not composite a transparent iframe: hide it and show a real, opaque host view.
      if(active){
        if(defeatHost.hidden || defeatHost.dataset.stage!==stage){
          const view=defeat.cloneNode(true);
          defeatHost.replaceChildren(view);
          defeatHost.dataset.stage=stage;
          for(const id of ['retry','backHome']){
            view.querySelector('#'+id).onclick=()=>screen.querySelector('#'+id)?.click();
          }
        }
        defeatHost.hidden=false;
        frame.style.visibility='hidden';
        frame.inert=true;
      }else if(!defeatHost.hidden){
        defeatHost.hidden=true;
        defeatHost.replaceChildren();
        delete defeatHost.dataset.stage;
        frame.style.visibility='visible';
        frame.inert=false;
        frame.focus({preventScroll:true});
      }
      const mode=hostedScene(screen?.firstElementChild);
      const slot=Boolean(screen?.querySelector?.('.overlay .dialog.chest-slots'));
      const native=slot||Boolean(mode && mode!=='map');
      frame.classList.toggle('native-scene',native);
      gameDocument?.documentElement?.classList.toggle('native-post-scene',native&&!slot);
      gameDocument?.documentElement?.classList.toggle('native-slot-scene',slot);
      if(mode && !native){
        document.documentElement.dataset.hostedScene=mode;
        document.documentElement.dataset.hostedPower=screen.firstElementChild.dataset.power||'paper';
      }else{
        delete document.documentElement.dataset.hostedScene;
        delete document.documentElement.dataset.hostedPower;
      }
      gameDocument?.documentElement?.classList.toggle('scene-backdrop-hosted',Boolean(mode && !native));
    };
    updateBackdrop();
    if(screen){
      sceneObserver=new MutationObserver(records=>{
        if(records.some(({target})=>target===screen||target.id==='sortingClear'||target.classList?.contains('chest-slots')))updateBackdrop();
      });
      sceneObserver.observe(screen,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class']});
    }
  }
  watchScene();
  frame.addEventListener('load',()=>{
    watchScene();
    if(defeatHost.hidden)frame.focus({preventScroll:true});
  });
}
