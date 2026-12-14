// Isolated reload tests: no production API writes, no credentials from the real account.
import assert from 'node:assert/strict';
const local=new Map(),tab=new Map();
const storage=map=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)});
globalThis.localStorage=storage(local);globalThis.sessionStorage=storage(tab);
const {API_ENV,API_BASE_URL}=await import('../assets/script/config.js');
const key='recycle-access-session-'+API_ENV,ownerKey='recycle-auth-owner-'+API_ENV;
const user={id:'fixture-restore-a',username:'fixture_a',displayName:'Fixture A'};
let calls=[],mode='normal',sequence=0;
const json=(data,status=200)=>new Response(JSON.stringify({success:true,data}),{status});
const error=(code,status)=>new Response(JSON.stringify({success:false,message:code,error:{code}}),{status});
const identity=()=>({user,accessToken:'fixture-access-'+(++sequence),expiresIn:900});
globalThis.fetch=async(url,opts)=>{assert(url.startsWith(API_BASE_URL+'/'));assert.equal(opts.credentials,'include');const path=url.slice(API_BASE_URL.length);calls.push({path,bearer:opts.headers.Authorization});if(mode==='offline')throw Error('offline');if(path==='/auth/login')return json(identity());if(path==='/auth/refresh'){if(mode==='expired')return error('INVALID_TOKEN',401);if(mode==='serverFail')return error('INTERNAL_ERROR',500);if(mode==='rate')return error('RATE_LIMITED',429);if(mode==='wrongOwner')return json({...identity(),user:{...user,id:'different'}});return json(identity())}if(path==='/auth/me'){if(mode==='rejectAccess')return error('INVALID_TOKEN',401);assert(opts.headers.Authorization);return json({user})}if(path==='/auth/logout')return mode==='logoutFail'?error('INTERNAL_ERROR',500):json({});throw Error(path)};
let n=0;const reload=()=>import(`../assets/script/api.js?reload=${++n}`);
let {api,auth}=await reload();assert.equal(await api.restore(),null);assert.equal(calls.length,0);
await api.login('fixture_a','fixture-password');assert.equal(auth.snapshot().user.id,user.id);assert.equal(JSON.parse(tab.get(key)).accessToken,'fixture-access-1');assert.equal(local.get(ownerKey),user.id);assert(!JSON.stringify([...local.values()]).includes('fixture-access-'));assert(!JSON.stringify([...tab.values()]).includes('fixture-password'));
// Reload same tab: no refresh required, first member request sends restored bearer.
({api,auth}=await reload());const before=calls.length;await api.restore();assert.equal(calls.length,before);assert.equal(auth.snapshot().user.id,user.id);await api.me();assert.equal(calls.at(-1).bearer,'Bearer fixture-access-1');
// Network failure must not clear saved account or access credential.
mode='offline';await assert.rejects(api.me(),{code:'NETWORK'});assert.equal(auth.snapshot().user.id,user.id);assert(tab.has(key));mode='normal';
// Expiring access token is renewed, with no repeated refresh requests.
const expire=()=>{const saved=JSON.parse(tab.get(key));saved.expiresAt=Date.now()-1;tab.set(key,JSON.stringify(saved))};expire();({api,auth}=await reload());await Promise.all([api.restore(),api.restore()]);assert.equal(calls.filter(c=>c.path==='/auth/refresh').length,1);assert.equal(JSON.parse(tab.get(key)).accessToken,'fixture-access-2');
// A transient 500, 429, or network error during expired-token recovery is not logout.
for(const [scenario,code] of [['serverFail','INTERNAL_ERROR'],['rate','RATE_LIMITED'],['offline','NETWORK']]){expire();mode=scenario;({api,auth}=await reload());await assert.rejects(api.restore(),{code});assert.equal(auth.snapshot().user.id,user.id);assert.equal(local.get(ownerKey),user.id);assert(tab.has(key))}
mode='normal';await api.restore();assert.equal(auth.snapshot().user.id,user.id);
// Fresh tab has no access token; cookie refresh is allowed only for a prior login marker.
tab.clear();({api,auth}=await reload());await api.restore();assert.equal(auth.snapshot().user.id,user.id);assert(tab.has(key));
// Explicit refresh rejection clears session; reloading does not keep retrying.
expire();mode='expired';({api,auth}=await reload());await assert.rejects(api.restore(),{code:'INVALID_TOKEN'});assert.equal(auth.snapshot().user,null);assert(!tab.has(key));assert(!local.has(ownerKey));({api,auth}=await reload());assert.equal(await api.restore(),null);
// Different owner from cookie cannot silently switch accounts.
mode='normal';await api.login('fixture_a','fixture-password');tab.clear();mode='wrongOwner';({api,auth}=await reload());await assert.rejects(api.restore(),{code:'INVALID_TOKEN'});assert.equal(auth.snapshot().user,null);assert(!local.has(ownerKey));
// Logout clears the local session even if the API is unreachable; remembering username is independent.
mode='normal';await api.login('fixture_a','fixture-password');local.set('recycle-remembered-username-'+API_ENV,'fixture_a');mode='logoutFail';await assert.rejects(api.logout(),{code:'INTERNAL_ERROR'});assert(!tab.has(key));assert(!local.has(ownerKey));assert.equal(local.get('recycle-remembered-username-'+API_ENV),'fixture_a');({api,auth}=await reload());assert.equal(await api.restore(),null);
console.log('PASS: persisted short-lived access token across reload, bearer reuse, single-flight renewal, 500/429/offline retention, cookie recovery in new tab, invalidation and logout, identity isolation; no password or long-lived token stored.');
