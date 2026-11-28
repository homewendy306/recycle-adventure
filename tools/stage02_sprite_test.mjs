import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.Image=class {complete=true;naturalWidth=768;src='';};
const {drawStage02Monster}=await import('../assets/script/core/stage02MonsterSprite.js');
const {LEVELS}=await import('../assets/script/data.js');
const calls=[];const ctx={save(){},restore(){},translate(){},scale(){},drawImage(...args){calls.push(args)}};
for(const type of new Set(LEVELS[1].monsters.map(m=>m.type))){
 for(const speed of [0,20]){
  assert(drawStage02Monster(ctx,{type,x:100,y:570,seed:0,visualSpeed:speed,visualDir:-1},.31));
  const [img,x,y,w,h]=calls.at(-1);assert(img.src.includes(`stage02-${type}-atlas.png`));assert.equal(y,speed?128:0);assert(x>=0&&x<=640);assert.equal(w,128);assert.equal(h,128);
 }
 assert(drawStage02Monster(ctx,{type,x:100,y:570,seed:0,hurtTime:.12},.31));assert.equal(calls.at(-1)[2],256);
 for(const suffix of ['.png','-atlas.png'])assert(fs.existsSync(new URL(`../assets/img/monsters/stage02-${type}${suffix}`,import.meta.url)));
}
assert(!drawStage02Monster(ctx,{type:'newspaper'},0));
console.log('PASS: all five stage 02 species use their own idle, walk and hurt sprite frames');
