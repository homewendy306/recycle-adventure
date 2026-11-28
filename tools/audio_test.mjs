import assert from 'node:assert/strict';
const store=new Map(), instances=[];
globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
globalThis.window={addEventListener(){}};
globalThis.Audio=class{constructor(src){this.src=src;instances.push(this)}play(){this.playing=true;return Promise.resolve()}pause(){this.playing=false}};
const a=await import('../assets/script/core/audio.js');
assert.equal(a.getAudioSettings().musicVolume,65);assert.equal(a.getAudioSettings().sfxVolume,90);
a.unlockAudio();assert(instances[0].playing);assert(instances[0].loop);assert.equal(instances[0].volume,.65);
a.setAudioSettings({musicVolume:40,sfxVolume:83});assert.equal(instances[0].volume,.4);
a.sfx('jump');assert.equal(instances.at(-1).volume,.83);assert(instances.at(-1).src.endsWith('jump.ogg'));
a.setAudioSettings({musicEnabled:false});assert(!instances[0].playing);a.sfx('hit');assert(instances.at(-1).playing);
a.setAudioSettings({musicEnabled:true,sfxEnabled:false});assert(instances[0].playing);let count=instances.length;a.sfx('hit');assert.equal(instances.length,count);
a.setMusic('boss');assert(!instances[0].playing);assert(instances.at(-1).src.endsWith('boss.ogg'));assert.equal(JSON.parse(store.get('recycle-audio-v6')).sfxVolume,83);
console.log('PASS: independent audio channels, mute, volume, persistence, BGM switching');

// Explicit pause must silence already playing audio and reject new sounds.
a.setAudioSettings({sfxEnabled:true});a.sfx('jump');const shot=instances.at(-1),bg=instances.at(-2);bg.currentTime=12;const saved=JSON.stringify(a.getAudioSettings());
a.setGamePaused(true);assert(a.isGamePaused());assert(!bg.playing&&bg.muted);assert(!shot.playing&&shot.muted);count=instances.length;a.sfx('hit');a.unlockAudio();assert.equal(instances.length,count);assert(!bg.playing);assert.equal(JSON.stringify(a.getAudioSettings()),saved);
a.setGamePaused(false);assert(bg.playing&&!bg.muted);assert.equal(bg.currentTime,12);assert(!shot.playing);a.sfx('hit');assert(instances.at(-1).playing);
a.setAudioSettings({musicEnabled:false,sfxEnabled:false});a.setGamePaused(true);a.setGamePaused(false);assert(!bg.playing);count=instances.length;a.sfx('hit');assert.equal(instances.length,count);
console.log('PASS: explicit pause silence, no new SFX, resume position, saved mute preferences');
