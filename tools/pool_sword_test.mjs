import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LEVELS, WEAPONS, GARBAGE, MONSTERS, QUESTIONS} from '../assets/script/data.js';
import {hit} from '../assets/script/systems/combat.js';
import {meleeTouches} from '../assets/script/core/skillPhysics.js';
const level=LEVELS[2];
assert.deepEqual(level.weapons,['can','lamp']);
assert.equal(GARBAGE.lamp.category,'lighting');
assert.equal(WEAPONS.lamp.battleCategory,'general');
for (const id of ['mirror','teaFoil','plasticFilm']) {
 assert(level.monsters.some(m=>m.type===id));assert(level.sorting.pool.includes(id));
 assert(QUESTIONS.some(q=>q.id==='q_'+id));
 assert.equal(MONSTERS[id].garbageId,id);assert.equal(GARBAGE[id].category,'general');
 assert(hit({hp:100,garbageId:id},'lamp').correct);assert(!hit({hp:100,garbageId:id},'can').correct);
 for(const file of [`assets/img/monsters/stage03-${id}.png`,`assets/img/monsters/stage03-${id}-atlas.png`,GARBAGE[id].image])assert(fs.existsSync(new URL('../'+file,import.meta.url)));
}
const sword={x:117,y:523,dir:1,range:WEAPONS.lamp.range,prevElapsed:.12,elapsed:.16,duration:.28};
assert(meleeTouches(sword,{x:240,y:570}));assert(!meleeTouches(sword,{x:420,y:570}));assert(!meleeTouches({...sword,dir:-1},{x:240,y:570}));
assert(!hit({hp:100,garbageId:'can'},'lamp').correct);
assert(fs.existsSync(new URL('../assets/img/player/hero-pool-atlas.png',import.meta.url)));
console.log('PASS: new stage 3 weapon, directional collision, real lamp category, all three enemies, quiz and asset coverage');
const {lampPose}=await import('../assets/script/core/skillPhysics.js');
const origin={x:250,y:570},wind=lampPose(origin,1,0,.42),swing=lampPose(origin,1,.22,.42),finish=lampPose(origin,1,.40,.42),left=lampPose(origin,-1,.22,.42);
assert.equal(wind.frame,0);assert.equal(swing.frame,6);assert.equal(finish.frame,11);
assert(Math.abs(swing.angle)<1);assert(swing.x>origin.x);assert(swing.reach>15&&swing.reach<60);assert.equal(swing.x+left.x,2*origin.x);assert.equal(swing.y,left.y);
assert(fs.existsSync(new URL('../assets/img/player/hero-lamp-swing-atlas.png',import.meta.url)));
console.log('PASS: lamp twelve-frame pose, hand anchor, mirrored facing and sweep angle');
