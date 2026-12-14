import {ApiError} from '../apiErrors.js';
import {showApiError} from '../message.js';
import {api,auth} from '../api.js';
import {LEVELS} from '../data.js';
import {record,collection,load} from './save.js';
let cache={},cacheGen=-1,serial=0,current=null;let localMember={};let readSequence={};
const listeners=new Set();
export const online={get mode(){return auth.snapshot().user?'member':'guest'},get cache(){return cache},get attempt(){return current},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}};
function emit(){for(const fn of listeners){try{fn()}catch{}}}
auth.subscribe(s=>{if(s.generation!==cacheGen){cacheGen=s.generation;cache={};localMember={};readSequence={};if(current?.mode==='member'){if(!current.finished){current.mode='guest';current.sessionId=null;current.owner=null;current.syncStatus='unavailable'}else if(current.syncStatus==='syncing'){current.syncStatus='unconfirmed';current.error='STALE';if(s.reason==='expired'&&Number.isInteger(current.score)){current.mode='guest';current.sessionId=null;current.owner=null;current.reward=record(current.stageId,current.score);}}}}emit()});
const readers={stages:api.getStages,collections:api.getCollections,records:api.getRecords,me:api.me};
export async function readOnline(key){const {user,generation}=auth.snapshot();if(!user)return null;const seq=(readSequence[key]||0)+1;readSequence[key]=seq;
 try{const data=await readers[key]();if((key==='stages'&&!Array.isArray(data))||(key==='collections'&&(!Array.isArray(data?.items)||!Number.isInteger(data.total)||data.total<1||!Number.isInteger(data.collected)))||(key==='records'&&!Array.isArray(data?.records))||(key==='me'&&data?.user?.id!==user.id))throw new ApiError('INVALID_RESPONSE');if(auth.snapshot().generation!==generation)return null;if(readSequence[key]!==seq)return cache[key]??null;cache[key]={data,stale:false};emit();return cache[key]}catch(error){if((auth.snapshot().generation===generation&&readSequence[key]===seq)||(!auth.snapshot().user&&auth.snapshot().reason==='expired'&&auth.snapshot().generation===generation+1)){showApiError(error);if(cache[key]){cache[key].stale=true;emit();return cache[key]}}return null}}
export function loadOnline(){return Promise.all(['me','stages','collections','records'].map(readOnline))}
export function abandon(){serial++;current=null}
export function isCurrent(a){return current===a&&a.id===serial}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function begin(level,wantMember){const id=++serial;const {user,generation}=auth.snapshot();const a={id,stageId:level.id,mode:'guest',owner:null,generation,sessionId:null,finished:false,syncStatus:'idle'};current=a;
 if(!wantMember||!user||!LEVELS.some(l=>l.id===level.id))return a;
 const cfg=cache.stages?.data?.find(s=>s.id===level.id);
 if(!cache.stages?.data||cache.stages?.stale||cfg?.isActive!==true){a.syncStatus='unavailable';return a}
 try{const {stage,session:data}=await api.startStageChecked(level.id);if(!isCurrent(a)||auth.snapshot().generation!==generation)return a;
  if(data?.stageId!==level.id||!uuid.test(data.sessionId)||!Number.isFinite(Date.parse(data.startedAt))||!Number.isFinite(Date.parse(data.expiresAt))||Date.parse(data.expiresAt)<=Date.now()||!Number.isFinite(data.minPlaySeconds))throw new ApiError('INVALID_RESPONSE');
  Object.assign(a,{mode:'member',owner:user.id,sessionId:data.sessionId,startedAt:data.startedAt,expiresAt:data.expiresAt,minPlaySeconds:data.minPlaySeconds,maxScore:stage.maxScore});
 }catch(error){a.syncStatus='unavailable';if(isCurrent(a))showApiError(error)}return a}
function owns(a){const s=auth.snapshot();return a.owner&&s.user?.id===a.owner&&s.generation===a.generation}
function memberLocal(a,score){const prev=localMember[a.stageId];const first=!prev;const highScore=Math.max(score,prev?.highScore??0);localMember[a.stageId]={highScore,cleared:true};return {first,highScore,cleared:true,count:Object.keys(localMember).length,total:LEVELS.length}}
export function finish(a,score){if(!isCurrent(a)||a.finished)return a.reward;a.finished=true;a.score=score;
 if(a.mode!=='member'||!owns(a)||!a.sessionId){a.mode='guest';a.reward=record(a.stageId,score);a.syncStatus='unavailable';emit();return a.reward}
 a.reward={...memberLocal(a,score),online:true};a.syncStatus='syncing';void sync(a);return a.reward}
async function sync(a){
 if(!owns(a)||a.mode!=='member'||!a.sessionId||a.inFlight)return;
 if(!Number.isInteger(a.score)||a.score<0||a.score>2147483647||(Number.isFinite(a.maxScore)&&a.score>a.maxScore)){a.syncStatus='unavailable';a.error='INVALID_SCORE';showApiError(new ApiError(a.error));emit();return}
 if(Date.parse(a.expiresAt)<=Date.now()){a.syncStatus='unavailable';a.error='SESSION_EXPIRED';showApiError(new ApiError(a.error));emit();return}
 a.inFlight=true;a.syncStatus='syncing';emit();
 try{const data=await api.completeStage(a.stageId,a.sessionId,a.score);if(!owns(a)){a.syncStatus='unconfirmed';return}if(data?.stageId!==a.stageId||data.score!==a.score||!Number.isInteger(data.highScore))throw new ApiError('INVALID_RESPONSE');a.serverResult=data;a.syncStatus='saved';a.error=null;emit();void Promise.all([readOnline('collections'),readOnline('records')]);}
 catch(e){a.syncStatus=a.mode==='guest'?'unavailable':'unconfirmed';a.error=e.code||'INVALID_RESPONSE';if(isCurrent(a)||owns(a))showApiError(e);emit();if(owns(a))void Promise.all([api.getRecord(a.stageId).catch(error=>{if(owns(a))showApiError(error);return null}),readOnline('collections'),readOnline('records')]);}
 finally{a.inFlight=false;emit()}
}
export function retryCompletion(a){if(!isCurrent(a)||!a.finished||a.inFlight||!owns(a)||a.syncStatus!=='unconfirmed')return;if(['SESSION_TOO_SHORT','TIMEOUT','NETWORK','OFFLINE','INVALID_RESPONSE','INTERNAL_ERROR','SERVER_UNAVAILABLE','API_ERROR'].includes(a.error)){void sync(a)}}
export function localFallback(){const s=load();return {...collection(s),records:s}}
export function memberFallback(){return {records:{...localMember},count:Object.keys(localMember).length,total:LEVELS.length}}
