// Optional read-only connectivity check. No login, credentials or game-data writes.
// Node 22+: node --experimental-default-type=module tools/api_connection_check.mjs
import {API_ENV,API_BASE_URL,API_AUTH_TIMEOUT_MS} from '../assets/script/config.js';
import {api} from '../assets/script/api.js';
if(!API_BASE_URL){console.log('API disabled; guest mode.');process.exit(0)}
console.log('Selected environment:',API_ENV,API_BASE_URL);
const root=new URL(API_BASE_URL).origin;
let failures=0;
async function check(label,url,options,verify){
 try{const res=await fetch(url,{...options,signal:AbortSignal.timeout(API_AUTH_TIMEOUT_MS)});const ok=await verify(res);if(!ok)failures++;console.log(`${ok?'PASS':'CHECK'} ${label}: HTTP ${res.status}`)}
 catch(e){failures++;console.log(`UNVERIFIED ${label}: ${e.cause?.code||e.name}`)}
}
try{const result=await api.checkConnection(new AbortController(),(i,n)=>console.log(`Health attempt ${i}/${n}`));console.log('PASS HTTP health:',result.status)}catch(e){failures++;console.log('UNVERIFIED HTTP health:',e.code||e.name)}
const ports=process.argv.includes('--all-origins')?[...Array.from({length:21},(_,i)=>5500+i),...Array.from({length:11},(_,i)=>3000+i),...Array.from({length:11},(_,i)=>5000+i)]:[5500,5501,5502,3000];
const origins=['https://recycle-adventure.netlify.app',...['localhost','127.0.0.1'].flatMap(host=>ports.map(port=>`http://${host}:${port}`))];
for(const origin of origins){await check('CORS '+origin,API_BASE_URL+'/auth/login',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,authorization'}},async res=>res.ok&&res.headers.get('access-control-allow-origin')===origin&&res.headers.get('access-control-allow-credentials')==='true')}
console.log('Read-only check does not establish database, login, browser Cookie or completion success.');
if(failures)process.exitCode=1;
