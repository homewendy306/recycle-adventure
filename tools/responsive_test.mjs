import assert from 'node:assert/strict';
import fs from 'node:fs';
const {fitGameScale}=await import('../assets/script/core/viewport.js');
for(const [w,h] of [[320,568],[390,844],[844,390],[1024,768],[1280,710],[1366,768],[1920,1080],[2560,1440],[3440,1440],[5120,1440],[7680,4320]]){
  const scale=fitGameScale(w,h,1280,710),width=1280*scale,height=710*scale;
  assert(Math.abs(width/height-1280/710)<1e-12);
  assert(width<=w+1e-8&&height<=h+1e-8&&(Math.abs(width-w)<1e-8||Math.abs(height-h)<1e-8));
}
const listeners={};
const button={innerHTML:'',title:'',setAttribute(k,v){this[k]=v}};
const notice={hidden:true,textContent:''};
const home={textContent:''};
let active=null;
const root={async requestFullscreen(){active=root;listeners.fullscreenchange?.()}};
globalThis.document={documentElement:root,get fullscreenElement(){return active},async exitFullscreen(){active=null;listeners.fullscreenchange?.()},getElementById(id){return {btnFullscreen:button,fullscreenNotice:notice,homeFullscreen:home}[id]},addEventListener(type,fn){listeners[type]=fn},querySelector(){return null}};
const {initFullscreen,toggleFullscreen,isFullscreen}=await import('../assets/script/core/fullscreen.js');
initFullscreen();assert.equal(button['aria-pressed'],'false');await toggleFullscreen();assert(isFullscreen());assert.equal(button['aria-label'],'退出全螢幕');await toggleFullscreen();assert(!isFullscreen());assert.equal(button['aria-pressed'],'false');
active=root;listeners.fullscreenchange();assert.equal(button['aria-pressed'],'true');active=null;listeners.fullscreenchange();assert.equal(button['aria-pressed'],'false');
root.requestFullscreen=async()=>{throw Error('blocked')};await toggleFullscreen();assert(!notice.hidden);assert.match(notice.textContent,/F11/);
const keyboard={};globalThis.addEventListener=(name,fn)=>keyboard[name]=fn;
const {keys,pressed,touchDown,touchUp,clearInput,consumeJumpPress}=await import('../assets/script/core/input.js');
keyboard.keydown({code:'Space',preventDefault(){}});assert(!keys.has('Space'));assert(!consumeJumpPress());keyboard.keydown({code:'ArrowUp',preventDefault(){}});assert(consumeJumpPress());keyboard.keyup({code:'ArrowUp'});clearInput();assert(touchDown(1,'ArrowDown'));assert(touchDown(2,'ArrowUp'));assert(keys.has('ArrowDown')&&keys.has('ArrowUp'));assert(pressed.has('ArrowUp'));touchUp(1);assert(!keys.has('ArrowDown')&&keys.has('ArrowUp'));touchUp(2);assert(!keys.has('ArrowUp'));
keyboard.keydown({code:'ArrowLeft',preventDefault(){}});touchDown(3,'ArrowLeft');touchUp(3);assert(keys.has('ArrowLeft'));keyboard.keyup({code:'ArrowLeft'});assert(!keys.has('ArrowLeft'));touchDown(4,'KeyA');clearInput();assert.equal(keys.size,0);assert.equal(pressed.size,0);touchUp(4);assert.equal(keys.size,0);
const {touchMarkup}=await import('../assets/script/core/touchControls.js');assert.match(touchMarkup(),/ArrowDown/);assert.match(touchMarkup(),/ArrowUp/);assert.match(touchMarkup(),/ShiftLeft/);
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.match(html,/<iframe[^>]*src="game\.html\?v=21\.69" width="1280" height="710"/);const game=fs.readFileSync(new URL('../game.html',import.meta.url),'utf8');assert.match(game,/btnFullscreen/);const css=fs.readFileSync(new URL('../assets/style/index.css',import.meta.url),'utf8');assert.match(css,/aspect-ratio:1280\/710/);assert.match(css,/100dvh/);assert.match(css,/pointer:coarse/);
console.log('PASS: fullscreen entry/exit, native change, rejected request fallback, multi-touch and keyboard ownership, cleanup, responsive CSS contract');

let updateBackdrop;
let currentScene=null;
const parentRoot={dataset:{}};
const childClasses=new Set();const frameClasses=new Set();
const gameRoot={classList:{toggle(name,on){if(on)childClasses.add(name);else childClasses.delete(name)}}};
const screen={
  get firstElementChild(){return currentScene}
};
const refreshBackdrop=()=>updateBackdrop([{target:screen}]);
const frame={
  parentElement:{clientWidth:3440,clientHeight:1440},width:1280,height:710,
  contentDocument:{documentElement:gameRoot,getElementById:id=>id==='screen'?screen:null},
  classList:{toggle(name,on){if(on)frameClasses.add(name);else frameClasses.delete(name)}},style:{setProperty(){}},focus(){},addEventListener(){}
};
const defeatHost={hidden:true,dataset:{},replaceChildren(){}};
globalThis.document={documentElement:parentRoot,getElementById:id=>id==='defeatHost'?defeatHost:frame,addEventListener(){}};
globalThis.window={addEventListener(){}};
globalThis.MutationObserver=class{
  constructor(update){updateBackdrop=update}
  observe(root,options){assert.equal(root,screen);assert(options.childList);assert(options.attributeFilter.includes('hidden'))}
  disconnect(){}
};
await import('../assets/script/core/viewport.js?defeat-test');
const viewportCSS=fs.readFileSync(new URL('../assets/style/viewport.css',import.meta.url),'utf8');
// Defeat host and navigation are exercised in the real-browser defeat_host_test.py.

const sortClear={id:'sortingClear',hidden:true};
function displayScene(name,power){
  currentScene={dataset:{power},classList:{contains:className=>className===name},querySelector:s=>s==='#sortingClear'?sortClear:null};
  refreshBackdrop();
}
for(const name of ['sorting-stage','result-full','power-room','finale']){
  displayScene(name,'plastic');
  assert(frameClasses.has('native-scene'));
  assert(childClasses.has('native-post-scene'));
  assert(!childClasses.has('scene-backdrop-hosted'));
  assert.equal(parentRoot.dataset.hostedScene,undefined);
}
displayScene('sorting-stage','plastic');sortClear.hidden=false;updateBackdrop([{target:sortClear}]);assert(frameClasses.has('native-scene'));
displayScene('campus-page');assert(!frameClasses.has('native-scene'));assert.equal(parentRoot.dataset.hostedScene,'map');
displayScene('game-wrap');assert(!frameClasses.has('native-scene'));assert(!childClasses.has('native-post-scene'));assert.equal(parentRoot.dataset.hostedScene,undefined);
console.log('PASS: postgame native viewport switches and fixed battle restores');
