import assert from 'node:assert/strict';
import {CONFIG as C} from '../assets/script/config.js';
import {isDashInvincible,applyPlayerDamage} from '../assets/script/core/playerDamage.js';
import {updateJump,resetJump} from '../assets/script/core/playerJump.js';
import {attackSpec,updateBoss} from '../assets/script/systems/bossCombat.js';
import {near} from '../assets/script/core/collision.js';
const dt=1/120,map={width:1280,groundY:570,platforms:[]};
function player(){const p={x:100,y:570,hp:100,inv:0,hurtAnim:0,grounded:true,vy:0,vx:0,dashTime:0,dashCooldown:0,dir:1};resetJump(p);return p;}
let p=player();const monster={x:180,y:570,damage:10};let blocked=0;
updateJump(p,map,dt,{dashPressed:true},C);assert(isDashInvincible(p,C));assert.equal(p.dashBoost,3);
while(p.dashTime>0){
 if(near(p,monster,42,44)){blocked++;assert.equal(applyPlayerDamage(p,monster.damage,C),0);}
 p.x+=C.dash*dt;p.dashTime=Math.max(0,p.dashTime-dt);
}
assert(blocked>0&&p.x>monster.x+42);assert.equal(p.hp,100);assert.equal(p.inv,0);assert.equal(p.hurtAnim,0);
assert(p.dashBoost>0&&!isDashInvincible(p,C));assert.equal(applyPlayerDamage(p,10,C),10);assert.equal(p.hp,90);assert.equal(applyPlayerDamage(p,10,C),0,'normal post-hit protection remains');
// All three boss attack modes route to the same damage gate. Test actual boss fire events.
for(const type of ['normal','skill','ultimate']){
 for(const active of [true,false]){
  p=player();p.x=200;p.dashBoost=3;p.dashTime=active?.1:0;
  const b={x:100,y:570,hp:100,maxHP:100,dir:1,ultimateUsed:true,nextRegular:'normal',activeAttack:{...attackSpec({},type),dir:1,stage:'windup',remaining:dt/2}};
  let fired=0;updateBoss(b,p,dt,{warn(){},fire(a,didHit){assert(didHit);fired++;assert.equal(applyPlayerDamage(p,a.damage,C),active?0:a.damage);}});
  assert.equal(fired,1);assert.equal(p.hp,active?100:100-attackSpec({},type).damage);
 }
}
p=player();updateJump(p,map,dt,{dashPressed:true},C);assert.equal(applyPlayerDamage(p,8,{...C,dashInvulnerable:false}),8);
p=player();p.dashTime=.1;p.dashBoost=0;assert(isDashInvincible(p,C),'air dash also protects');p.dashTime=0;assert(!isDashInvincible(p,C));p.hp=3;assert.equal(applyPlayerDamage(p,18,C),3);assert.equal(p.hp,0);
console.log('PASS: contact traversal, all three boss attacks, actual dash only, no fake damage or hurt state, normal hit cooldown, air dash and optional toggle');
