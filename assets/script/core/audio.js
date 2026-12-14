// Independent BGM and SFX channels; preferences survive reloads.
const KEY='recycle-audio-v6';
const defaults={musicEnabled:true,sfxEnabled:true,musicVolume:65,sfxVolume:90};
let settings={...defaults};
try{settings={...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
for(const k of ['musicVolume','sfxVolume'])settings[k]=Math.max(0,Math.min(100,Number(settings[k])||0));
let track='home', music=null, unlocked=false, gamePaused=false, deviceSuspended=false, spokenEffect=null;const active=new Set();
const url=(kind,name)=>new URL(`../../audio/${kind}/${name}.ogg`,import.meta.url).href;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{}}
const silenced=()=>gamePaused||deviceSuspended;
function apply(){if(music){music.volume=settings.musicVolume/100;music.muted=silenced()||!settings.musicEnabled}for(const a of active){a.volume=settings.sfxVolume/100;a.muted=silenced()||!settings.sfxEnabled}}
function playMusic(){if(!unlocked||typeof Audio==='undefined')return;if(!music){music=new Audio(url('bgm',track));music.loop=true;music.preload='auto'}apply();if(!silenced()&&settings.musicEnabled&&settings.musicVolume>0)music.play()?.catch(()=>{});else music.pause()}
export function unlockAudio(){unlocked=true;playMusic()}
export function setMusic(name){if(name!==track){track=name;if(music){music.pause();music=null}}playMusic()}
// Temporary global silence: never overwrite the saved channel preferences.
export function setGamePaused(value){
  value=Boolean(value);if(gamePaused===value)return;gamePaused=value;syncPause();
}
export function setDeviceSuspended(value){value=Boolean(value);if(deviceSuspended===value)return;deviceSuspended=value;syncPause()}
function syncPause(){
  if(silenced()){
    if(music){music.muted=true;music.pause()}
    // Discard old one-shot sounds rather than replaying stale combat effects on resume.
    for(const a of active){a.muted=true;a.pause();try{a.currentTime=0}catch{}}
    active.clear();stopSpokenEffect();
  }else playMusic();
}
export function stopSpokenEffect(){
  if(!spokenEffect)return;
  spokenEffect=null;
  globalThis.speechSynthesis.cancel();
}
export function speakEffect(text){
  if(silenced()||!unlocked||!settings.sfxEnabled||!settings.sfxVolume||
    !globalThis.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return;
  stopSpokenEffect();
  const phrase=new SpeechSynthesisUtterance(text);
  phrase.lang='zh-TW';
  phrase.volume=settings.sfxVolume/100;
  const done=()=>{if(spokenEffect===phrase)spokenEffect=null};
  phrase.onend=done;
  phrase.onerror=done;
  spokenEffect=phrase;
  globalThis.speechSynthesis.speak(phrase);
}
export function isGamePaused(){return gamePaused}
export function getAudioSettings(){return {...settings}}
export function setAudioSettings(patch){settings={...settings,...patch};for(const k of ['musicVolume','sfxVolume'])settings[k]=Math.max(0,Math.min(100,Number(settings[k])||0));if(!settings.sfxEnabled||!settings.sfxVolume)stopSpokenEffect();persist();apply();playMusic()}
export function sfx(name){if(silenced()||!unlocked||!settings.sfxEnabled||!settings.sfxVolume||typeof Audio==='undefined')return;const a=new Audio(url('sfx',name));a.volume=settings.sfxVolume/100;active.add(a);const remove=()=>active.delete(a);a.onended=remove;a.onerror=remove;a.play()?.catch(remove)}
if(typeof window!=='undefined'){window.addEventListener('pointerdown',unlockAudio,{once:true});window.addEventListener('keydown',unlockAudio,{once:true})}
