import assert from 'node:assert/strict';
import fs from 'node:fs';
const calls={hero:0,effect:0,boss:0,background:0,reassembly:0};const damageDigits=[];const nameLabels=[];
const gradient=()=>({addColorStop(){}});
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText(text){return {width:text.length*14}},fillText(text){if(this.textBaseline==='middle'&&this.fillStyle==='#fffdf1')nameLabels.push(text);if(/^[0-9]+$/.test(text))damageDigits.push(text);assert(!String(text).includes("分類不符"));},drawImage(img){if(img.src.includes('hero-atlas'))calls.hero++;if(img.src.includes('attack-atlas'))calls.effect++;if(img.src.includes('/bosses/'))calls.boss++;if(img.src.endsWith('boss01-reassembly.webp'))calls.reassembly++;if(img.src.includes('cyvs-zhongzheng'))calls.background++;}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const nodes=new Map();const node=()=>({innerHTML:'',textContent:'',style:{},hidden:true,inert:true,querySelectorAll:()=>[],querySelector:()=>null,getContext:()=>ctx,addEventListener(){},setAttribute(){}});
const get=id=>{id=id.replace(/^#/,'');if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
globalThis.document={querySelector:get,getElementById:get,addEventListener(){}};globalThis.window=globalThis;globalThis.addEventListener=()=>{};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.Image=class {complete=true;naturalWidth=1920;naturalHeight=1024;src='';};let queued;globalThis.requestAnimationFrame=fn=>(queued=fn,1);globalThis.cancelAnimationFrame=()=>{queued=null};
const {openModal,closeModal}=await import('../assets/script/scene.js');assert(get('overlay').hidden);let closed=0;openModal('test',()=>closed++);assert(!get('overlay').hidden);closeModal();assert(get('overlay').hidden&&get('overlay').inert&&closed===1);
const css=fs.readFileSync(new URL('../assets/style/index.css',import.meta.url),'utf8');assert(css.includes('[hidden]{display:none!important}'));
const {battle}=await import('../assets/script/scenes/battleScene.js');const {keys,pressed}=await import('../assets/script/core/input.js');const {LEVELS,WEAPONS,GARBAGE,MONSTERS,BOSSES}=await import('../assets/script/data.js');
for(const l of LEVELS){const cats=new Set(l.weapons.map(w=>WEAPONS[w].battleCategory??GARBAGE[WEAPONS[w].garbageId].category));for(const m of l.monsters)assert(cats.has(GARBAGE[MONSTERS[m.type].garbageId].category));for(const g of (l.boss.phases??BOSSES[l.boss.type].phases))assert(cats.has(GARBAGE[g].category));for(const f of [l.background,l.bossBackground])assert(fs.existsSync(new URL('../'+f,import.meta.url)));}
const l=structuredClone(LEVELS[0]);
const visibilityLevel={...l,map:{width:2000,groundY:570,platforms:[]},chests:[],monsters:[
  {type:'cardboard',x:200,platform:-1,hp:20,speed:0,damage:0},
  {type:'tissue',x:1560,platform:-1,hp:20,speed:0,damage:0}
]};
battle(visibilityLevel,{exit(){},records(){},lose(){},win(){}});
queued(1);queued(17);
assert(nameLabels.includes(GARBAGE['cardboard'].name));
assert(!nameLabels.includes(GARBAGE['tissue'].name),'offscreen monster name must not be painted at the edge');
l.map={width:320,groundY:570,platforms:[]};l.monsters=[{type:'cardboard',x:150,platform:-1,hp:30,speed:0,patrolRange:0,damage:0}];l.heals=[];l.chests=[];l.boss={...l.boss,hp:100,damage:0,speed:0};let won=false;let result=0;battle(l,{exit(){},records(cb){cb?.()},lose(){throw Error('unexpected death')},win(s){won=true;result=s}});let now=1000;function run(ms){for(let i=0;i<ms/16&&!won;i++){const fn=queued;assert(fn);now+=16;fn(now)}}
run(100);const audio=await import('../assets/script/core/audio.js');get('btnPause').onclick();assert(audio.isGamePaused());assert(!get('overlay').hidden);run(100);get('resume').onclick();assert(!audio.isGamePaused());assert(get('overlay').hidden);keys.add('KeyS');run(800);keys.delete('KeyS');assert.equal(get('score').textContent,'分數 0');keys.add('KeyA');run(1500);keys.delete('KeyA');assert.equal(get('score').textContent,'分數 50');
keys.add('ArrowRight');run(2500);keys.delete('ArrowRight');assert.match(get('left').textContent,/BOSS/);assert.match(get('bossCategory').textContent,/紙類/);assert.match(get('bossWeaponName').textContent,/回收/);assert.equal(get('bossKey').textContent,'A');keys.add('KeyA');run(3400);assert.match(get('bossCategory').textContent,/一般垃圾/);assert.match(get('bossWeaponName').textContent,/一般垃圾/);assert.equal(get('bossKey').textContent,'S');run(16000);keys.delete('KeyA');assert(won,'boss must be defeatable without switching to its matching weapon');assert.equal(result,550);assert(calls.hero>0&&calls.effect>0&&calls.boss>0&&calls.background>0);assert(calls.reassembly>0,'a real threshold hit plays the reassembly atlas');console.log('PASS: overlay lifecycle, data coverage, wrong/correct hits, boss phase switch, boss victory, renderer calls',calls);

assert(damageDigits.some(x=>Number(x)>0));console.log('PASS: pause button and resume wiring, numeric-only damage rendering');

assert(nameLabels.length>0,'small monster name should be rendered over its nameplate');
