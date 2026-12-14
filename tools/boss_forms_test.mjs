import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.Image=class {complete=true;naturalWidth=3840;src='';};
const motion={matches:false};
globalThis.matchMedia=()=>motion;
const {drawBoss,bossForm,preloadBossReassembly,BOSS_FORM_CHANGE_SECONDS}=await import('../assets/script/core/bossSprite.js');
const {LEVELS,GARBAGE}=await import('../assets/script/data.js');

const calls=[];
const dashes=[];
let lastImage;
const ctx=new Proxy({
 drawImage(img,...coordinates){lastImage=img;calls.push({file:img.src,coordinates})},
 setLineDash(value){dashes.push(value)}
},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});

for(const level of LEVELS){
 const {type,phases}=level.boss;
 const b={type,phases,x:400,y:570,dir:1};
 const formCoordinates=[];
 preloadBossReassembly(type);
 for(const garbageId of phases){
  b.garbageId=garbageId;
  const general=GARBAGE[garbageId].category==='general';
  const stem=general?type+'-general':type;
  assert.equal(bossForm(b).id,general?'general':'recycle');
  for(const time of [0,BOSS_FORM_CHANGE_SECONDS,.4,.01]){
   for(const attack of [null,'normal','skill','ultimate']){
    b.transformTime=time;
    b.activeAttack=attack?{type:attack,stage:'windup',remaining:.3,windup:1,recovery:1}:null;
    calls.length=0;
    dashes.length=0;
    drawBoss(ctx,b,1);
    assert.equal(calls.length,1);
    assert(calls[0].file.endsWith('/'+stem+'-atlas.png'));
    assert.equal(dashes.length,Number(general&&time>0));
    if(general)assert.deepEqual(calls[0].coordinates,formCoordinates.shift());
    else formCoordinates.push(calls[0].coordinates);
   }
  }
  const active=lastImage;
  active.complete=false;
  calls.length=0;
  drawBoss(ctx,b,1);
  assert(calls[0].file.endsWith('/'+stem+'.png'));
  active.complete=true;
  assert(fs.existsSync(new URL('../assets/img/bosses/'+stem+'.png',import.meta.url)));
 }
 const animation=type+'-reassembly.webp';
 assert(fs.existsSync(new URL('../assets/img/bosses/'+animation,import.meta.url)));
 b.activeAttack=null;
 [b.previousGarbageId,b.garbageId]=phases;
 for(const [progress,frame] of [[0,0],[1/3,9],[2/3,18],[26/27,26]]){
  b.transformTime=BOSS_FORM_CHANGE_SECONDS*(1-progress);
  calls.length=0;
  drawBoss(ctx,b,1);
  assert.equal(calls.length,1);
  assert(calls[0].file.endsWith('/'+animation));
  assert.deepEqual(calls[0].coordinates.slice(0,4),[(frame%7)*448,Math.floor(frame/7)*364,448,364]);
 }
 const sheet=lastImage;
 sheet.complete=false;
 calls.length=0;
 drawBoss(ctx,b,1);
 assert(calls[0].file.endsWith('/'+type+'-general-atlas.png'));
 sheet.complete=true;
 [b.garbageId,b.previousGarbageId]=phases;
 b.transformTime=BOSS_FORM_CHANGE_SECONDS;
 calls.length=0;
 drawBoss(ctx,b,1);
 assert(calls[0].file.endsWith('/'+animation));
 assert.deepEqual(calls[0].coordinates.slice(0,2),[6*448,3*364]);
 motion.matches=true;
 calls.length=0;
 dashes.length=0;
 drawBoss(ctx,b,1);
 assert(calls[0].file.endsWith('/'+type+'-atlas.png'));
 assert.equal(dashes.length,0);
 motion.matches=false;
 b.transformTime=0;
 calls.length=0;
 drawBoss(ctx,b,1);
 assert(calls[0].file.endsWith('/'+type+'-atlas.png'));
}
console.log('PASS: all three Bosses use the reassembly frames in both directions and preserve normal and fallback sprites.');
