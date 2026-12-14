import {API_ENV,API_BASE_URL,API_TIMEOUT_MS,API_AUTH_TIMEOUT_MS,API_WAKE_TIMEOUT_MS,API_WAKE_ATTEMPT_MS,API_WAKE_MAX_ATTEMPTS,API_WAKE_IDLE_MS} from './config.js';
import {ApiError,abortError} from './apiErrors.js';
import {budget,wait,requestJSON} from './http.js';
export {ApiError} from './apiErrors.js';
const authErrors=new Set(['UNAUTHORIZED','INVALID_TOKEN']);
const flag='recycle-logout-'+API_ENV;
const ownerKey='recycle-auth-owner-'+API_ENV;
const sessionKey='recycle-access-session-'+API_ENV;
// Short-lived Access Token survives reload in this tab; the long-lived Refresh Token stays HttpOnly.
function readSession(key){try{return sessionStorage.getItem(key)}catch{return null}}
function writeSession(key,value){try{value===null?sessionStorage.removeItem(key):sessionStorage.setItem(key,value)}catch{}}
function clearSaved(env=API_ENV){writeSession('recycle-access-session-'+env,null);writeFlag('recycle-auth-owner-'+env,null)}
function readFlag(key){try{return localStorage.getItem(key)}catch{return null}}
function writeFlag(key,value){try{value===null?localStorage.removeItem(key):localStorage.setItem(key,value)}catch{}}
const previousEnv=readFlag('recycle-api-env');
if(previousEnv&&previousEnv!==API_ENV){writeFlag('recycle-logout-'+previousEnv,'1');writeFlag(flag,'1');clearSaved(previousEnv);clearSaved()}
writeFlag('recycle-api-env',API_ENV);
let token=null,expiresAt=0,user=null,generation=0,refreshFlight=null,authState='signedOut',authMutation=null,authReason=null;
let lastServerResponse=0;
const listeners=new Set();
function emit(){for(const f of listeners){try{f(snapshot())}catch{}}}
function snapshot(){return {authState,user,generation,accessExpiresAt:expiresAt,reason:authReason}}
function reset(reason='expired'){clearSaved();authReason=reason;generation++;token=null;user=null;expiresAt=0;authState='signedOut';emit()}
function persist(){
 if(!token||!user)return;
 writeFlag(ownerKey,user.id);
 writeSession(sessionKey,JSON.stringify({accessToken:token,expiresAt,user:{id:user.id,username:user.username,displayName:user.displayName}}));
}
function readSaved(){
 try{const saved=JSON.parse(readSession(sessionKey));if(!saved||typeof saved.accessToken!=='string'||!saved.accessToken||!Number.isFinite(saved.expiresAt)||typeof saved.user?.id!=='string'||saved.user.id!==readFlag(ownerKey))return null;return saved}catch{return null}
}
function rejectedAuth(error){return error?.status===401||error?.code==='PROFILE_NOT_FOUND'}
// Storage signals prevent an old tab from restoring credentials after logout/account change.
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
 if((event.key===flag&&event.newValue==='1')||(event.key===ownerKey&&event.oldValue&&event.newValue!==event.oldValue)||(event.key==='recycle-api-env'&&event.newValue!==API_ENV)){
  // Do not erase the other tab's new identity marker.
  const old=refreshFlight;writeSession(sessionKey,null);authReason='externalLogout';generation++;token=null;user=null;expiresAt=0;authState='signedOut';old?.controller.abort('externalLogout');emit();
 }
})
function accept(data,gen,owner){
 if(gen!==generation)throw new ApiError('STALE');
 if(!data?.user?.id||typeof data.accessToken!=='string'||!data.accessToken||!Number.isFinite(data.expiresIn)||data.expiresIn<=0||(owner&&data.user.id!==owner))throw new ApiError('INVALID_RESPONSE');
 user=Object.freeze({...data.user});token=data.accessToken;expiresAt=Date.now()+data.expiresIn*1000;authState='signedIn';authReason=null;persist();emit();return data;
}
// All routes use the same transport; auth owns token and retry policy.
async function raw(path,options={}){
 if(!API_BASE_URL)throw new ApiError('API_DISABLED');
 const result=await requestJSON(API_BASE_URL+path,options);
 lastServerResponse=Date.now();
 return result.data;
}
function refresh(){
 // Cookie recovery is permitted only for a previously successful login in this environment.
 const restoring=authState==='checking';
 if(!restoring&&(!token||!user||authState!=='signedIn'))return Promise.reject(new ApiError('UNAUTHORIZED'));
 if(restoring&&(!readFlag(ownerKey)||readFlag(flag)==='1'))return Promise.reject(new ApiError('UNAUTHORIZED'));
 if(authMutation)return Promise.reject(new ApiError('AUTH_BUSY'));
 if(refreshFlight?.gen===generation)return refreshFlight.promise;
 const gen=generation,owner=user?.id||readFlag(ownerKey),controller=new AbortController();
 const promise=budget(async signal=>{const data=await raw('/auth/refresh',{method:'POST',signal});if(signal.aborted)throw abortError(signal);if(gen!==generation)throw new ApiError('STALE');if(data?.user?.id&&data.user.id!==owner){reset();throw new ApiError('INVALID_TOKEN',401)}return accept(data,gen,owner)},restoring?API_AUTH_TIMEOUT_MS:API_TIMEOUT_MS,controller).catch(error=>{if(generation===gen){if(rejectedAuth(error))reset();else {authState=user?'signedIn':'signedOut';authReason='restoreUnavailable';emit()}}throw error}).finally(()=>{if(refreshFlight?.promise===promise)refreshFlight=null});
 refreshFlight={gen,promise,controller};return promise;
}
async function protectedRequest(path,method='GET',body,outerSignal){
 const gen=generation,owner=user?.id;
 if(!token||!owner)throw new ApiError('UNAUTHORIZED');
 const check=()=>{if(gen!==generation||owner!==user?.id||!token)throw new ApiError('STALE')};
 const run=async signal=>{
  check();if(expiresAt-Date.now()<30000){await wait(refresh(),signal);check()}
  const sent=token;
  try{const data=await raw(path,{method,body,bearer:sent,signal});check();return data}
  catch(error){if(error.status!==401||!authErrors.has(error.code))throw error;check();if(token===sent){expiresAt=Math.min(expiresAt,Date.now());persist();await wait(refresh(),signal)}check();try{const data=await raw(path,{method,body,bearer:token,signal});check();return data}catch(e){if(e.status===401&&gen===generation)reset();throw e}}
 };
 return outerSignal?run(outerSignal):budget(run);
}
// Cancel only the initial background restore, not a signed-in token refresh.
function interruptRestore(){
 if(authState!=='checking')return;
 const old=refreshFlight;reset('manualLogin');old?.controller.abort('manualLogin');
}
function pause(ms,signal){return new Promise((resolve,reject)=>{if(signal.aborted){reject(new ApiError('CANCELED'));return}const stop=()=>{clearTimeout(timer);reject(new ApiError('CANCELED'))};const timer=setTimeout(()=>{signal.removeEventListener('abort',stop);resolve()},ms);signal.addEventListener('abort',stop,{once:true})})}
function needsWake(){return API_ENV==='production'&&(!lastServerResponse||Date.now()-lastServerResponse>=API_WAKE_IDLE_MS)}
async function checkConnection(controller=new AbortController(),onProgress=()=>{}){
 if(!API_BASE_URL)throw new ApiError('API_DISABLED');
 const url=API_BASE_URL.replace(/\/api\/v1$/,'')+'/health';
 return budget(async signal=>{
  let lastError;
  for(let i=1;i<=API_WAKE_MAX_ATTEMPTS;i++){
   if(signal.aborted)throw new ApiError('CANCELED');onProgress(i,API_WAKE_MAX_ATTEMPTS);
   const attempt=new AbortController();const stop=()=>attempt.abort(signal.reason);signal.addEventListener('abort',stop,{once:true});
   try{return await budget(async attemptSignal=>{
    const result=await requestJSON(url,{signal:attemptSignal,envelope:false});
    lastServerResponse=Date.now();return {status:result.status,attempts:i};
   },API_WAKE_ATTEMPT_MS,attempt)}catch(error){lastError=error;if(signal.aborted)throw new ApiError('CANCELED');if(error.status&&error.status>=400&&error.status<500&&error.status!==429)throw error}finally{signal.removeEventListener('abort',stop)}
   if(i<API_WAKE_MAX_ATTEMPTS)await pause(i*1000,signal);
  }
  throw lastError||new ApiError('NETWORK');
 },API_WAKE_TIMEOUT_MS,controller);
}
async function login(username,password,controller=new AbortController()){
 if(authMutation)throw new ApiError('AUTH_BUSY');
 interruptRestore();const old=refreshFlight?.promise;reset('switch');const gen=generation;writeFlag(flag,'1');
 const work=budget(async signal=>{if(old)await wait(old.catch(()=>{}),signal);const data=await raw('/auth/login',{method:'POST',body:{username,password},signal});if(signal.aborted)throw abortError(signal);const result=accept(data,gen);writeFlag(flag,null);return result},API_AUTH_TIMEOUT_MS,controller);
 authMutation=work;try{return await work}finally{if(authMutation===work)authMutation=null}
}
async function logout(){
 const old=refreshFlight?.promise,oldMutation=authMutation,oldToken=token,oldExpiry=expiresAt,owner=user?.id;
 writeFlag(flag,'1');reset('logout');
 const work=budget(async signal=>{
  if(oldMutation)await wait(oldMutation.catch(()=>{}),signal);
  if(old)await wait(old.catch(()=>{}),signal);
  if(!oldToken)return {revoked:false};
  let bearer=oldToken;
  async function refreshForLogout(){const d=await raw('/auth/refresh',{method:'POST',signal});if(d?.user?.id!==owner||!d.accessToken)throw new ApiError('INVALID_RESPONSE');return d.accessToken}
  let refreshed=false;if(oldExpiry<=Date.now()||old){bearer=await refreshForLogout();refreshed=true}
  try{await raw('/auth/logout',{method:'POST',bearer,signal})}catch(e){if(refreshed||e.status!==401||!authErrors.has(e.code))throw e;bearer=await refreshForLogout();await raw('/auth/logout',{method:'POST',bearer,signal})}
  return {revoked:true};
 });
 authMutation=work;try{return await work}finally{if(authMutation===work)authMutation=null}
}
// Resume locally on reload, without waiting for Render. A fresh tab can use the HttpOnly cookie.
let restoreFlight=null;
function restore(){
 if(!API_BASE_URL||readFlag(flag)==='1'||!readFlag(ownerKey)||authMutation)return Promise.resolve(null);
 if(restoreFlight)return restoreFlight;
 if(user&&authState==='signedIn'&&expiresAt>Date.now()+30000)return Promise.resolve({user});
 const saved=readSaved();
 if(!saved)writeSession(sessionKey,null);
 if(saved&&!user){token=saved.accessToken;expiresAt=saved.expiresAt;user=Object.freeze(saved.user);authState='signedIn';authReason=null;emit()}
 if(user&&token&&expiresAt>Date.now()+30000)return Promise.resolve({user});
 authState='checking';emit();
 const gen=generation;
 const work=refresh().then(data=>gen===generation?data:null).finally(()=>{if(restoreFlight===work)restoreFlight=null});
 restoreFlight=work;return work;
}
const stagePath=id=>{if(!Number.isInteger(id)||id<1||id>10)throw new ApiError('INVALID_STAGE');return '/stages/'+id};
// Read the live stage before creating a session, sharing one 3-second budget.
async function startStageChecked(id){
 const path=stagePath(id),gen=generation,owner=user?.id;
 return budget(async signal=>{
  const stage=await protectedRequest(path,'GET',undefined,signal);
  if(stage?.id!==id||typeof stage.isActive!=='boolean'||!Number.isInteger(stage.maxScore)||stage.maxScore<0)throw new ApiError('INVALID_RESPONSE');
  if(!stage.isActive)throw new ApiError('STAGE_INACTIVE');
  if(gen!==generation||owner!==user?.id)throw new ApiError('STALE');
  const session=await protectedRequest(path+'/start','POST',undefined,signal);
  return {stage,session};
 });
}

export const api={
 checkConnection,needsWake,interruptRestore,register:(username,password,controller=new AbortController())=>budget(signal=>raw('/auth/register',{method:'POST',body:{username,password},signal}),API_AUTH_TIMEOUT_MS,controller),login,logout,refresh,restore,me:()=>protectedRequest('/auth/me'),
 startStageChecked,getStages:()=>protectedRequest('/stages'),getStage:id=>protectedRequest(stagePath(id)),startStage:id=>protectedRequest(stagePath(id)+'/start','POST'),
 completeStage:(id,sessionId,score)=>protectedRequest(stagePath(id)+'/complete','POST',{sessionId,score}),getCollections:()=>protectedRequest('/collections'),getRecords:()=>protectedRequest('/records'),getRecord:id=>protectedRequest('/records/'+stagePath(id).split('/').at(-1)),getLeaderboard:id=>protectedRequest('/leaderboards/'+stagePath(id).split('/').at(-1))
};
export const auth={snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}};
export function validateCredentials(username,password,confirmation){const name=username.trim().toLowerCase();if(!/^[a-z0-9_]{4,20}$/.test(name))return {error:'帳號須為 4–20 個英數小寫字元或底線'};if(password.length<8||new TextEncoder().encode(password).length>256)return {error:'密碼至少 8 字元，UTF-8 不超過 256 bytes'};if(confirmation!==undefined&&password!==confirmation)return {error:'兩次密碼不一致'};return {username:name,password}}
