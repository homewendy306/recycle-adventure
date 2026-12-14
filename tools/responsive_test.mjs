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
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/<iframe\b/);assert.match(html,/id="stageViewport"/);assert.match(html,/btnFullscreen/);assert(!fs.existsSync(new URL('../game.html',import.meta.url)));const css=fs.readFileSync(new URL('../assets/style/index.css',import.meta.url),'utf8');assert.match(css,/aspect-ratio:1280\/710/);assert.match(css,/pointer:coarse/);assert.match(css,/@container game-stage/);
const {isNativeScene}=await import('../assets/script/core/viewport.js');
for(const name of ['defeat-view','sorting-stage','result-full','power-room','finale','campus-page','game-wrap']){const mock={firstElementChild:{matches:s=>s.split(',').includes('.'+name)},querySelector:()=>null};assert.equal(isNativeScene(mock),!['campus-page','game-wrap'].includes(name));}
assert(isNativeScene({firstElementChild:{matches:()=>false},querySelector:()=>({})}));
console.log('PASS: fullscreen entry/exit, multi-touch ownership, fixed/native viewport contract and single HTML');
