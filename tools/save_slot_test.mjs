import assert from 'node:assert/strict';
const store=new Map([['recycle-audio-v6','{"musicVolume":33}']]);
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const {load,saveSummary,newGame,ensureGame,record,claimFinal,collection}=await import('../assets/script/systems/save.js');
assert.equal(saveSummary().hasSave,false);assert.equal(ensureGame().hasSave,true);record(2,1234);assert.equal(saveSummary().lastStage,2);assert.equal(collection().count,1);assert.equal(load()[2].highScore,1234);
const fresh=await import('../assets/script/systems/save.js?reload');assert.equal(fresh.collection().count,0);assert.equal(fresh.saveSummary().hasSave,false);
record(1,800);assert.equal(collection().count,2);assert.equal(claimFinal(),false);record(3,900);assert.equal(claimFinal(),true);assert.equal(collection().final,true);record(1,700);assert.equal(load()[1].highScore,800);
assert.equal(newGame(),true);assert.equal(collection().count,0);assert.equal(collection().final,false);assert.equal(store.size,1);assert.equal(store.get('recycle-audio-v6'),'{"musicVolume":33}');console.log('PASS: page-only progress, reload reset, three powers, final unlock, score and audio isolation');
