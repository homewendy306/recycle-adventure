import assert from 'node:assert/strict';
import {CONFIG as C} from '../assets/script/config.js';
import {updateJump,afterLanding,resetJump,applyJumpCut} from '../assets/script/core/playerJump.js';
import {land} from '../assets/script/core/collision.js';
const dt=1/120,map={width:1280,groundY:570,platforms:[{x:300,y:410,width:230}]};
function player(){const p={x:100,y:570,vy:0,vx:0,grounded:true,dashTime:0,dashCooldown:0};resetJump(p);return p;}
let p=player(),sounds=[];
function step(action={}){p.dashCooldown=Math.max(0,p.dashCooldown-dt);p.dashTime=Math.max(0,p.dashTime-dt);updateJump(p,map,dt,action,C,s=>sounds.push(s));const was=p.grounded,old=p.y;applyJumpCut(p,!!action.jumpHeld,C);p.vy+=C.gravity*dt;p.y+=p.vy*dt;p.grounded=false;land(p,old,map);afterLanding(p,was);}
function advance(n){for(let i=0;i<n;i++)step();}
step({dashPressed:true});assert.equal(p.dashBoost,3);advance(220);assert(p.extraJump&&p.dashBoost>1);
step({jumpPressed:true});const initial=p.vy;step({jumpPressed:true});assert(p.secondJumpQueued);assert(p.extraJump);assert(initial<-700);advance(18);assert(!p.extraJump&&!p.secondJumpQueued&&p.vy<-600);assert.equal(sounds.filter(s=>s==='jump').length,2);assert(p.y<480,'quick double tap must reach meaningful height');
step({jumpPressed:true});advance(6);assert.equal(sounds.filter(s=>s==='jump').length,2);step({dashPressed:true});assert(!p.extraJump);advance(200);assert(p.grounded&&!p.dashBoost);
p=player();step({dashPressed:true});advance(365);assert(!p.extraJump&&!p.dashBoost);step({jumpPressed:true});step({jumpPressed:true});advance(20);assert(!p.extraJump&&!p.secondJumpQueued);
p=player();p.x=400;p.y=410;step({dashPressed:true});step({downHeld:true,jumpPressed:true});assert(!p.dashBoost&&!p.extraJump);advance(100);assert.equal(p.y,570);
const events={};globalThis.addEventListener=(type,fn)=>events[type]=fn;globalThis.document={querySelector:()=>null};
const {consumeJumpPress,clearInput,touchDown,touchUp,pressed}=await import('../assets/script/core/input.js');
function keydown(code,repeat=false){events.keydown({code,repeat,preventDefault(){}})}function keyup(code){events.keyup({code})}
keydown('ArrowUp');keyup('ArrowUp');keydown('ArrowUp');keyup('ArrowUp');assert(consumeJumpPress());pressed.clear();assert(consumeJumpPress());assert(!consumeJumpPress());
keydown('ArrowUp');keydown('ArrowUp',true);assert(consumeJumpPress());assert(!consumeJumpPress());keyup('ArrowUp');
touchDown(1,'ArrowUp');touchUp(1);touchDown(2,'ArrowUp');touchUp(2);assert(consumeJumpPress()&&consumeJumpPress());clearInput();assert(!consumeJumpPress());
globalThis.Image=class{complete=true;naturalWidth=1536;naturalHeight=1024;src='';};
const {createDashEffects,updateDashEffects,drawDashEffects,clearDashEffects}=await import('../assets/script/core/dashEffects.js');
const v=createDashEffects();p=player();p.dashBoost=3;p.dashTime=.16;p.vx=680;p.dir=1;p.anim='dash';
for(let i=0;i<35;i++){p.x+=p.vx*dt;updateDashEffects(v,p,dt,C.dashVisual)}assert(v.trails.length>1&&v.trails.length<=C.dashVisual.maxTrails);assert(v.particles.length>0&&v.particles.length<=C.dashVisual.maxParticles);assert(v.trails[0].pose.x<p.x);assert.equal(v.trails[0].pose.anim,'dash');
let sprites=0;const gradient={addColorStop(){}};const ctx=new Proxy({drawImage(){sprites++},createRadialGradient(){return gradient}},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,val)=>(o[k]=val,true)});drawDashEffects(ctx,v,p,1,C);assert(sprites>1);p.dashBoost=0;p.dashTime=0;for(let i=0;i<60;i++)updateDashEffects(v,p,dt,C.dashVisual);assert(!v.trails.length&&!v.particles.length);clearDashEffects(v);assert.equal(v.lastX,null);
console.log('PASS: timed red boost, rapid double-tap buffering, minimum tap height, expiration, landing and drop resets, no third jump, keyboard/touch edges, bounded Sprite trails and fade');
