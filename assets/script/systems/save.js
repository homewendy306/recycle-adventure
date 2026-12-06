import {POWERS} from '../../data/powers.js';
// Current page only. A reload or a new document starts with no progress.
let cache={};
const storageOK=true;
export function load(){return cache;}
function persist(s){cache=s;return s;}
export function collection(s=load()){
  const owned=POWERS.filter(p=>s[p.id]?.cleared===true).map(p=>p.id);
  return {owned,count:owned.length,total:POWERS.length,ready:owned.length===POWERS.length,final:owned.length===POWERS.length&&s.finalPower===true};
}
export function saveSummary(s=load()){
  const c=collection(s), meta=s.saveMeta||{};
  const hasSave=meta.started===true||c.count>0||POWERS.some(p=>Number(s[p.id]?.highScore)>0);
  return {...c,hasSave,lastStage:POWERS.some(p=>p.id===meta.lastStage)?meta.lastStage:null,updatedAt:Number.isFinite(meta.updatedAt)?meta.updatedAt:null,storageOK};
}
export function newGame(){const now=Date.now();cache={saveMeta:{started:true,startedAt:now,updatedAt:now,lastStage:null}};return true;}
function touch(s,lastStage){
  const now=Date.now(),old=s.saveMeta||{};
  s.saveMeta={started:true,startedAt:Number.isFinite(old.startedAt)?old.startedAt:now,updatedAt:now,lastStage:lastStage??old.lastStage??null};
}
export function ensureGame(){const s=load();if(!saveSummary(s).hasSave){touch(s);persist(s)}return saveSummary(s)}
export function record(id,score){
  if(!POWERS.some(p=>p.id===id))throw Error('Unknown stage');
  const s=load(),first=s[id]?.cleared!==true;
  s[id]={cleared:true,highScore:Math.max(Number.isFinite(score)?score:0,Number(s[id]?.highScore)||0)};
  touch(s,id);persist(s);return {...s[id],first,...collection(s),storageOK};
}
export function claimFinal(){const s=load();if(!collection(s).ready)return false;s.finalPower=true;touch(s);persist(s);return true}
