import assert from 'node:assert/strict';
import {updateBoss,attackHits,nextAttack,attackSpec} from '../assets/script/systems/bossCombat.js';
import {hit} from '../assets/script/systems/combat.js';
import {damageNumber,drawDamageNumber} from '../assets/script/core/damageNumber.js';
import level from '../assets/levels/level01.js';
const boss={...level.boss,x:600,y:570,maxHP:200,hp:200,cd:0,dir:-1,nextRegular:'normal',ultimateUsed:false};
const p={x:500,y:570};const warnings=[],fires=[];const hooks={warn:a=>warnings.push(a.type),fire:(a,h)=>fires.push([a.type,h,a.damage])};
function run(sec){for(let i=0;i<Math.round(sec*120);i++)updateBoss(boss,p,1/120,hooks)}
run(2);assert.deepEqual(fires,[['normal',true,8]]);run(3.5);assert.deepEqual(fires.slice(0,2),[['normal',true,8],['skill',true,12]]);
boss.hp=40;run(5);assert.equal(warnings.filter(x=>x==='ultimate').length,1);assert(fires.some(x=>x[0]==='ultimate'&&x[1]&&x[2]===18));run(10);assert.equal(warnings.filter(x=>x==='ultimate').length,1);
assert(!attackHits(boss,{...attackSpec(boss,'ultimate'),dir:1},{x:600,y:450}));assert(!attackHits(boss,{...attackSpec(boss,'normal'),dir:1},{x:500,y:570}));
const target={garbageId:'tissue',hp:20};let count=0;while(target.hp>0&&count++<100)hit(target,'newspaper',false,{allowWrongKill:true});assert.equal(target.hp,0);const small={garbageId:'tissue',hp:1};hit(small,'newspaper');assert.equal(small.hp,1);
const f=damageNumber(100,100,8,false,true),colors=[],digits=[];drawDamageNumber({save(){},restore(){},translate(){},createLinearGradient(){return {addColorStop(_,c){colors.push(c)}}},strokeText(){},fillText(n){digits.push(n)}},f);assert(colors.includes('#b33dba'));assert.deepEqual(digits,['8']);
console.log('PASS: normal, skill, one ultimate at 20%, directional and vertical dodge, wrong-weapon boss defeat, small monster rule, player damage skin');
