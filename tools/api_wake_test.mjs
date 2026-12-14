// Offline cold-start simulation. No production requests or writes.
import assert from 'node:assert/strict';
import {api,auth} from '../assets/script/api.js';
import {API_BASE_URL,API_AUTH_TIMEOUT_MS,API_WAKE_TIMEOUT_MS} from '../assets/script/config.js';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const json=(data,status=200)=>new Response(JSON.stringify(data),{status});
let attempts=0,logins=0,progress=[];
assert.equal(API_AUTH_TIMEOUT_MS,30000);assert.equal(API_WAKE_TIMEOUT_MS,90000);
assert.equal(api.needsWake(),true);
globalThis.fetch=async(url,opts)=>{
 assert.equal(opts.credentials,'include');
 if(url.endsWith('/health')){assert.equal(opts.method,'GET');attempts++;if(attempts===1)throw Error('cold');if(attempts===2)return json({},503);return json({status:'ok'});}
 assert.equal(url,API_BASE_URL+'/auth/login');assert.equal(opts.method,'POST');logins++;await delay(3200);return json({success:true,data:{user:{id:'test-user'},accessToken:'test-token',expiresIn:900}});
};
assert.deepEqual(await api.checkConnection(new AbortController(),(i,n)=>progress.push([i,n])),{status:200,attempts:3});assert.deepEqual(progress,[[1,3],[2,3],[3,3]]);assert.equal(api.needsWake(),false);
await api.login('mock_user','mock-password');assert.equal(logins,1);assert.equal(auth.snapshot().user.id,'test-user');
const ctrl=new AbortController();let calls=0;globalThis.fetch=async()=>{calls++;return new Promise(()=>{})};const p=api.checkConnection(ctrl);setTimeout(()=>ctrl.abort(),20);await assert.rejects(p,{code:'CANCELED'});assert.equal(calls,1);
const loginCtrl=new AbortController();globalThis.fetch=async()=>{await delay(100);return json({success:true,data:{user:{id:'late-user'},accessToken:'late-token',expiresIn:900}})};const l=api.login('mock_user','mock-password',loginCtrl);setTimeout(()=>loginCtrl.abort(),20);await assert.rejects(l,{code:'CANCELED'});await delay(120);assert.equal(auth.snapshot().user,null);
console.log('PASS: 3 health attempts, retry on 503/network failure, warm cache, login exceeding 3 seconds, no duplicate POST, wake cancellation, late login ignored');
