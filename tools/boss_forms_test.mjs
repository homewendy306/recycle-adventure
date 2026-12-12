import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.Image=class {complete=true;naturalWidth=3840;src='';};
const {drawBoss}=await import('../assets/script/core/bossSprite.js');
const calls=[];
const ctx=new Proxy({drawImage(img){calls.push(img.src)}},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
const b={type:'boss03',phases:['can','mirror'],garbageId:'can',x:400,y:570,dir:1};
for(const [id,file] of [['can','boss03-atlas.png'],['mirror','boss03-general-atlas.png']]){
 for(const time of [0,.85,.4,.01]){
  for(const attack of [null,'normal','skill','ultimate']){
   b.garbageId=id;b.transformTime=time;b.activeAttack=attack?{type:attack,stage:'windup',remaining:.3,windup:1,recovery:1}:null;
   calls.length=0;drawBoss(ctx,b,1);assert.equal(calls.length,1);assert(calls[0].endsWith('/'+file));
  }
 }
}
assert(fs.existsSync(new URL('../assets/img/bosses/boss03-general.png',import.meta.url)));
console.log('PASS: third boss form and recommended category remain synchronized across all attacks and transformation times.');
