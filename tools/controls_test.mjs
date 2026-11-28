import assert from 'node:assert/strict';
import {dropThrough,land} from '../assets/script/core/collision.js';
import {bindQuizKeyboard} from '../assets/script/core/quizKeyboard.js';
const upper={x:10,y:250,width:200},lower={x:10,y:360,width:200},solid={x:300,y:200,width:100,oneWay:false};
const map={width:500,groundY:570,platforms:[upper,lower,solid]};
const p={x:100,y:250,vy:0,grounded:true,coyote:.1,jumpBuffer:.12,crouch:true};
assert(dropThrough(p,map));assert(p.y>250&&p.vy>0&&!p.grounded&&!p.coyote&&!p.jumpBuffer);
for(let i=0;i<120&&!p.grounded;i++){const old=p.y;p.vy+=1850/120;p.y+=p.vy/120;land(p,old,map)}
assert.equal(p.y,360,'land on next lower platform, not skip it');assert(p.grounded);
assert(dropThrough(p,map));for(let i=0;i<120&&!p.grounded;i++){const old=p.y;p.vy+=1850/120;p.y+=p.vy/120;land(p,old,map)}assert.equal(p.y,570);assert(!dropThrough(p,map),'ground must stay solid');
p.x=350;p.y=200;assert(!dropThrough(p,map),'explicit solid platform must not be dropped through');
p.x=100;p.y=230;p.vy=150;p.grounded=false;p.y=260;land(p,230,map);assert.equal(p.y,250,'normal landing still works');
let fn=null;const target={addEventListener(type,cb,capture){assert.equal(type,'keydown');assert(capture);fn=cb},removeEventListener(type,cb,capture){assert.equal(fn,cb);assert(capture);fn=null}};
let answer=null,confirmed=0;const unbind=bindQuizKeyboard({choose:i=>answer=i,confirm:()=>confirmed++,isAnswered:()=>answer!==null},target);
function key(code,key,repeat=false){let prevented=false,stopped=false;fn({code,key,repeat,preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}});return prevented&&stopped}
assert(key('Enter','Enter'));assert.equal(confirmed,0);assert(key('Digit3','3'));assert.equal(answer,2);assert(key('Digit1','1'));assert.equal(answer,2);assert(key('Enter','Enter',true));assert.equal(confirmed,0);assert(key('Enter','Enter'));assert.equal(confirmed,1);assert(!key('KeyW','w'));unbind();assert.equal(fn,null);
answer=null;const unbind2=bindQuizKeyboard({choose:i=>answer=i,confirm:()=>confirmed++,isAnswered:()=>answer!==null},target);assert(key('Numpad4','4'));assert.equal(answer,3);assert(key('NumpadEnter','Enter'));assert.equal(confirmed,2);unbind2();
console.log('PASS: quiz digit/numpad, enter after answer, repeat and event isolation, unbind; drop-through to lower platform and ground, solid platform, normal landing');
