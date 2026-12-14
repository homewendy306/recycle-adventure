// Transport layer: one fetch implementation, JSON/envelope validation, and cancellation.
// No auth state, no implicit retry, no logging of request bodies or Bearer credentials.
import {API_TIMEOUT_MS} from './config.js';
import {ApiError,abortError,httpError} from './apiErrors.js';
export async function budget(work, ms=API_TIMEOUT_MS, controller=new AbortController()) {
  const signal=controller.signal;
  let timer, stop;
  const limit=new Promise((_,reject)=>{
    stop=()=>reject(abortError(signal));
    if(signal.aborted)stop();else signal.addEventListener('abort',stop,{once:true});
    timer=setTimeout(()=>controller.abort('deadline'),ms);
  });
  try{return await Promise.race([Promise.resolve().then(()=>{if(signal.aborted)throw abortError(signal);return work(signal)}),limit])}
  finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
}
export function wait(promise,signal){
  if(signal.aborted)return Promise.reject(abortError(signal));
  return new Promise((resolve,reject)=>{
    const stop=()=>reject(abortError(signal));
    signal.addEventListener('abort',stop,{once:true});
    Promise.resolve(promise).then(resolve,reject).finally(()=>signal.removeEventListener('abort',stop));
  });
}
export async function requestJSON(url,{method='GET',body,bearer=null,signal,envelope=true}={}){
  if(!url)throw new ApiError('API_DISABLED');
  if(signal?.aborted)throw abortError(signal);
  const headers={Accept:'application/json'};
  const hasBody=body!==undefined&&method!=='GET'&&method!=='HEAD';
  if(hasBody)headers['Content-Type']='application/json';
  if(bearer)headers.Authorization='Bearer '+bearer;
  let response;
  try{response=await fetch(url,{method,headers,credentials:'include',cache:'no-store',signal,...(hasBody?{body:JSON.stringify(body)}:{})})}
  catch{if(signal?.aborted)throw abortError(signal);throw new ApiError(globalThis.navigator?.onLine===false?'OFFLINE':'NETWORK',0,'network')}
  if(signal?.aborted)throw abortError(signal);
  let payload;
  try{payload=await response.json()}
  catch{if(signal?.aborted)throw abortError(signal);if(!response.ok)throw httpError(response.status);throw new ApiError('INVALID_RESPONSE',response.status,'protocol')}
  if(signal?.aborted)throw abortError(signal);
  if(!response.ok)throw httpError(response.status,payload?.error?.code,payload);
  if(!payload||typeof payload!=='object'||Array.isArray(payload))throw new ApiError('INVALID_RESPONSE',response.status,'protocol');
  if(envelope){
    if(payload.success===false)throw httpError(response.status,payload.error?.code,payload);
    if(payload.success!==true||!Object.hasOwn(payload,'data'))throw new ApiError('INVALID_RESPONSE',response.status,'protocol');
  }
  return {data:envelope?payload.data:payload,status:response.status};
}
