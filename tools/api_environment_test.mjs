// Offline, isolated verification of the actual config file and environment isolation.
import assert from 'node:assert/strict';
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const tmp=await mkdtemp(join(tmpdir(),'recycle-env-'));
try{
 await cp(new URL('assets/script/',root),join(tmp,'assets/script'),{recursive:true});
 await cp(new URL('assets/data/',root),join(tmp,'assets/data'),{recursive:true});
 await cp(new URL('assets/levels/',root),join(tmp,'assets/levels'),{recursive:true});
 await cp(new URL('tools/api_integration_test.mjs',root),join(tmp,'api-test-original.mjs'));
 const source=await readFile(new URL('assets/script/config.js',root),'utf8');
 assert.match(source,/API_ENV\s*=\s*'production'/);
 const localConfig=source.replace("API_ENV = 'production'","API_ENV = 'local'");
 await writeFile(join(tmp,'assets/script/config.js'),localConfig);
 await writeFile(join(tmp,'package.json'),'{"type":"module"}');
 const state=new Map([['recycle-api-env','production']]);globalThis.localStorage={getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,v),removeItem:k=>state.delete(k)};
 const cfg=await import(pathToFileURL(join(tmp,'assets/script/config.js')));
 assert.equal(cfg.API_BASE_URL,'http://localhost:3000/api/v1');
 const {api,auth}=await import(pathToFileURL(join(tmp,'assets/script/api.js')));
 let calls=0;globalThis.fetch=async(url,opts)=>{calls++;assert.equal(url,'http://localhost:3000/api/v1/auth/login');assert.equal(opts.credentials,'include');throw Error('offline')};
 assert.equal(await api.restore(),null);assert.equal(calls,0);assert.equal(state.get('recycle-logout-production'),'1');assert.equal(state.get('recycle-logout-local'),'1');assert.equal(auth.snapshot().user,null);
 await assert.rejects(api.login('mock_user','test-password'),{code:'NETWORK'});assert.equal(calls,1);assert.equal(auth.snapshot().user,null);
 // Run the complete existing route/lifecycle test against the Local URL in a fresh process.
 const test=await readFile(join(tmp,'api-test-original.mjs'),'utf8');await writeFile(join(tmp,'api-test.mjs'),test.replaceAll('../assets/','./assets/'));
 const run=spawnSync(process.execPath,[join(tmp,'api-test.mjs')],{encoding:'utf8',timeout:18000});assert.equal(run.status,0,run.stderr||run.stdout);console.log(run.stdout.trim());
 console.log('PASS: production default, explicit local URL, environment switch blocks old refresh, local offline fallback, all 13 routes under local configuration (mock only)');
}finally{await rm(tmp,{recursive:true,force:true})}
