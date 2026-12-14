// Transport unit tests; no external connection or production writes.
import assert from 'node:assert/strict';
import {requestJSON,budget} from '../assets/script/http.js';
import {errorMessage,formatError} from '../assets/script/apiErrors.js';
const url='https://fixture.invalid/api/v1/auth/login';
let calls=0;
const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
globalThis.fetch=async(u,o)=>{calls++;assert.equal(u,url);assert.equal(o.credentials,'include');assert.equal(o.headers.Authorization,'Bearer fixture');assert.equal(o.headers['Content-Type'],'application/json');assert.equal(o.method,'POST');assert.deepEqual(JSON.parse(o.body),{test:true});return json({success:true,data:{ok:true}},201)};
assert.deepEqual(await requestJSON(url,{method:'POST',bearer:'fixture',body:{test:true}}),{data:{ok:true},status:201});assert.equal(calls,1);
const cases=[
 [()=>json({success:false,error:{code:'INVALID_CREDENTIALS'}},401),'INVALID_CREDENTIALS',401],
 [()=>json({success:false,error:{code:'USERNAME_EXISTS'}},409),'USERNAME_EXISTS',409],
 [()=>json({success:false},429),'RATE_LIMITED',429],
 [()=>new Response('<html>bad gateway</html>',{status:503}),'SERVER_UNAVAILABLE',503],
 [()=>new Response('<html>proxy</html>',{status:200}),'INVALID_RESPONSE',200],
 [()=>json({success:true}),'INVALID_RESPONSE',200],
 [()=>json({success:false,error:{code:'INVALID_SCORE'}}),'INVALID_SCORE',200],
 [()=>json(null),'INVALID_RESPONSE',200]
];
for(const [response,code,status] of cases){let n=0;globalThis.fetch=async()=>{n++;return response()};await assert.rejects(requestJSON(url),{code,status});assert.equal(n,1);assert(errorMessage({code,status}).length>0)}
globalThis.fetch=async()=>{throw new TypeError('opaque network failure')};await assert.rejects(requestJSON(url),{code:'NETWORK',status:0});
const controller=new AbortController();globalThis.fetch=async()=>new Promise(()=>{});const canceled=budget(s=>requestJSON(url,{signal:s}),1000,controller);setTimeout(()=>controller.abort('dialogClosed'),10);await assert.rejects(canceled,{code:'CANCELED'});
await assert.rejects(budget(s=>requestJSON(url,{signal:s}),10),{code:'TIMEOUT'});
globalThis.fetch=async()=>json({status:'ok'});assert.deepEqual(await requestJSON(url,{envelope:false}),{data:{status:'ok'},status:200});
console.log('PASS: JSON 201, safe error code/status, HTML 503, invalid JSON/envelope, rate limit, network, timeout, cancel, health, no transport retry');

// Server text takes precedence, while missing responses never invent an HTTP status.
for(const [payload,status,expected] of [
 [{success:false,message:'SERVER: credentials rejected',error:{code:'INVALID_CREDENTIALS'}},401,'HTTP 401 · SERVER: credentials rejected'],
 [{success:false,error:{code:'USERNAME_EXISTS',message:'SERVER: account exists'}},409,'HTTP 409 · SERVER: account exists'],
 [{success:false,error:'SERVER: plain error'},400,'HTTP 400 · SERVER: plain error'],
 [{success:false,error:{code:'INVALID_SCORE'},message:'SERVER: rejected'},200,'HTTP 200 · SERVER: rejected']
]){globalThis.fetch=async()=>json(payload,status);await assert.rejects(requestJSON(url),e=>formatError(e)===expected)}
assert.match(formatError({code:'TIMEOUT',status:0}),/^HTTP —/);
console.log('PASS: server message priority, nested error text, actual HTTP status, no fabricated status');
