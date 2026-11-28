import assert from 'node:assert/strict';
import {updateJump,afterLanding,resetJump} from '../assets/script/core/playerJump.js';
import {land} from '../assets/script/core/collision.js';
import {CONFIG as C} from '../assets/script/config.js';
import {WEAPONS} from '../assets/script/data.js';
const dt=1/120,map={width:1280,groundY:570,platforms:[{x:300,y:410,width:230}]};
const p={x:100,y:570,vy:0,grounded:true,coyote:0,jumpBuffer:0,dashTime:0,dashCooldown:0};resetJump(p);
function step(action={}){p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.dashTime=Math.max(0,p.dashTime-dt);updateJump(p,map,dt,action,C);const was=p.grounded,old=p.y;p.vy+=C.gravity*dt;p.y+=p.vy*dt;p.grounded=false;land(p,old,map);afterLanding(p,was)}
function advance(n){for(let i=0;i<n;i++)step()}
step({jumpPressed:true});advance(10);const vy=p.vy;step({jumpPressed:true});assert(p.vy>vy,'no double jump without dash');advance(160);assert(p.grounded);assert(!p.extraJump);
step({dashPressed:true});advance(30);assert(p.extraJump&&p.grounded,'dash must arm jump before takeoff');step({jumpPressed:true});advance(24);assert(p.extraJump&&!p.grounded&&p.jumpStarted);step({jumpPressed:true});assert(!p.extraJump&&p.vy<-600,'second jump');advance(25);const v=p.vy;step({dashPressed:true});step({jumpPressed:true});assert(p.vy>v&&!p.extraJump,'air dash cannot refill or allow third jump');advance(180);assert(p.grounded&&!p.jumpStarted&&!p.extraJump);
p.x=400;p.y=410;p.vy=0;p.grounded=true;p.dashCooldown=0;step({dashPressed:true});step({downHeld:true,jumpPressed:true});assert(!p.extraJump&&!p.grounded&&p.y>410);advance(100);assert.equal(p.y,570);step({downHeld:true,jumpPressed:true});assert(p.grounded);
assert.equal(WEAPONS.newspaper.attackType,'projectile');assert.equal(WEAPONS.tissue.attackType,'melee');assert(WEAPONS.newspaper.range>WEAPONS.tissue.range*2);console.log('PASS: dash-armed double jump, no third jump or air dash refill, landing reset, drop-through, weapon types/ranges');
