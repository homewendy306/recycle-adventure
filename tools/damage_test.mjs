import assert from 'node:assert/strict';
import {damageNumber,drawDamageNumber} from '../assets/script/core/damageNumber.js';
const events=[];
const ctx={save(){},restore(){},translate(x,y){events.push(['position',x,y])},createLinearGradient(){return {addColorStop:(p,c)=>events.push(['color',c])}},strokeText(s){events.push(['stroke',s])},fillText(s){events.push(['fill',s])}};
for(const [correct,damage,color] of [[false,0,'#b9c0c9'],[true,36,'#ffac21']]){
  events.length=0;const f=damageNumber(100,100,damage,correct);f.elapsed=.3;drawDamageNumber(ctx,f);
  assert(events.some(e=>e[0]==='color'&&e[1]===color));assert.deepEqual(events.filter(e=>e[0]==='fill'),[['fill',String(damage)]]);assert(events.find(e=>e[0]==='position')[2]<100);
  f.elapsed=.8;drawDamageNumber(ctx,f);assert(ctx.globalAlpha<1);
}
console.log('PASS: gray and critical palettes, digits only, floating and fade');
