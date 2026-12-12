import assert from 'node:assert/strict';
import {CONFIG} from '../assets/script/config.js';
import {POWERS} from '../assets/data/powers.js';
import {LEVELS} from '../assets/script/data.js';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const {load,record,collection,claimFinal,newGame}=await import('../assets/script/systems/save.js');
assert.deepEqual(POWERS.map(p=>p.id),LEVELS.map(l=>l.id));assert.equal(POWERS.length,3);
for(const order of [[1,2,3],[2,3,1],[3,1,2]]){
 assert.equal(newGame(),true);assert.equal(collection().count,0);assert.equal(claimFinal(),false);
 assert.equal(record(order[0],900).first,true);assert.equal(collection().count,1);assert.equal(claimFinal(),false);
 assert.equal(record(order[0],800).first,false);assert.equal(load()[order[0]].highScore,900);assert.equal(collection().count,1);
 assert.equal(record(order[1],1100).first,true);assert.equal(collection().count,2);assert.equal(collection().ready,false);assert.equal(claimFinal(),false);record(order[2],1200);assert.equal(collection().count,3);assert.equal(collection().ready,true);assert.equal(collection().final,false);
 assert.equal(claimFinal(),true);assert.equal(collection().final,true);assert.equal(load().finalPower,true);assert.equal(store.has(CONFIG.saveKey),false);
 record(order[1],2000);assert.equal(collection().count,3);assert.equal(collection().final,true);
}
assert.throws(()=>record(4,0));
assert.equal(newGame(),true);store.set(CONFIG.saveKey,JSON.stringify({1:{cleared:true,highScore:700},3:{cleared:true,highScore:100}}));assert.deepEqual(collection().owned,[]);assert.equal(claimFinal(),false);record(1,700);record(2,100);assert.equal(claimFinal(),false);record(3,100);assert.equal(claimFinal(),true);console.log('PASS: three stage orders, duplicate prevention, high scores, page-only progress and final gate');
