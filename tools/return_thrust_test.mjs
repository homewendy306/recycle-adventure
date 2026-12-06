import assert from 'node:assert/strict';
import {advanceBoomerang,boomerangTouches,thrustTouches,thrustReach} from '../assets/script/core/skillPhysics.js';
import {LEVELS,WEAPONS,GARBAGE} from '../assets/script/data.js';
const f={x:127,y:523,prevX:127,prevY:523,originY:523,dir:1,range:220,travel:0,speed:650,radius:23,returning:false};
const p={x:100,y:570,crouch:false},enemy={x:240,y:570},far={x:700,y:570};let seenOut=false,seenReturn=false,finished=false;
for(let i=0;i<200;i++){finished=advanceBoomerang(f,p,1/120);if(boomerangTouches(f,enemy)){if(f.returning)seenReturn=true;else seenOut=true;}assert(!boomerangTouches(f,far));if(finished)break;}
assert(seenOut&&seenReturn&&finished);assert.equal(f.x,112);assert.equal(f.y,523);
const thrust={x:100,y:523,dir:1,range:150,duration:.28,elapsed:.14,prevElapsed:.13};assert.equal(thrustReach(thrust),150);assert(thrustTouches(thrust,enemy));assert(!thrustTouches(thrust,{x:200,y:400}));assert(!thrustTouches({...thrust,dir:-1},enemy));assert.equal(LEVELS[0].weapons[1],'receipt');assert.equal(WEAPONS.receipt.attackType,'boomerang');assert.equal(GARBAGE.receipt.category,'general');assert.equal(WEAPONS.straw.attackType,'thrust');console.log('PASS: boomerang outbound/return/catch, swept collision, forward thrust and skill data');
