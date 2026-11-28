import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const state=new Map(),notices=[],jobs=[];
const secret='FAKE_SECRET_SENTINEL https://private.invalid/token C:/private/path';
let reply,obsolete=false;
const host={checking:()=>false,shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),notify:n=>notices.push(n),appHome:()=>'/fixture',
 exec:async()=>{if(reply instanceof Error)throw reply;return reply;}};
const {prepare,provider,registry}=await loadMod({host,entry:'export {prepareProfile as prepare} from "./plugins/trello/discovery.js"; export {default as provider} from "./plugins/trello/plugin.js"; export * as registry from "./plugins.js";'});
const context={enabled:true,machine:'pc2',isCurrent:()=>!obsolete};
const failure=()=>state.get('custom.trello.discovery.failure');
for(const code of ['MACHINE_IDENTITY','MACHINE_ELEVATED','SSH_UNAVAILABLE','RUNTIME_MISSING','RUNTIME_OUTDATED','DISCOVERY_CONFLICT','DISCOVERY_BUSY','STORE_PERMISSION_CHECK','PUBLIC_STATE_INVALID','INTERNAL']){
 reply={code:3,stdout:JSON.stringify({ok:false,error:{code,message:secret,stack:secret}}),stderr:secret};
 await assert.rejects(prepare(context),error=>error.code===code&&!String(error).includes(secret)&&!String(error).includes('ownership'));
 assert.equal(failure().code,code);assert.equal(typeof failure().at,'number');assert.deepEqual(Object.keys(failure()).sort(),['at','code']);
 assert.ok(!JSON.stringify([...state]).includes(secret));
}
for(const value of [{code:3,stdout:'',stderr:secret},Object.assign(Error(secret),{code:'MODULE_NOT_FOUND'}),
 {code:3,stdout:JSON.stringify({ok:false,error:{code:secret,message:secret}})},
 {code:0,stdout:'bad json '+secret},{code:0,stdout:JSON.stringify({ok:true,data:{launch:{pathEntries:[secret]}}})},
 {code:0,stdout:JSON.stringify({ok:true,data:null})}]){
 reply=value;await assert.rejects(prepare(context),{code:'PREPARATION_UNAVAILABLE'});assert.equal(failure().code,'PREPARATION_UNAVAILABLE');
 assert.ok(!JSON.stringify([...state]).includes(secret));assert.equal(notices.length,0);
}
// The normal registry launch stays silent, even when cleanup or IO throws.
state.set('custom.plugins',{trello:{enabled:true}});
reply=Error(secret);assert.equal((await registry.pluginPrepareProfile({machine:'pc2'})).length,0);assert.equal(notices.length,0);
// Obsolete completion cannot overwrite the last current diagnostic.
const previous=failure();obsolete=true;
reply={code:3,stdout:JSON.stringify({ok:false,error:{code:'INTERNAL'}})};
await assert.rejects(prepare(context));assert.equal(failure(),previous);obsolete=false;
reply={code:0,stdout:JSON.stringify({ok:true,data:{announced:true}})};await prepare(context);assert.equal(failure(),null);
// Reconciliation on reload/enable must not reintroduce a blocking error toast.
const lifecycle=async response=>{reply=response;state.set('custom.plugins',{trello:{enabled:true}});provider.lifecycle['sidebar.sync']({owner:{},enabled:true,cx:{spawn:fn=>jobs.push(fn)}});await jobs.shift()({sleep:async()=>{}});};
await lifecycle({code:3,stdout:JSON.stringify({ok:false,error:{code:'RUNTIME_MISSING',message:secret}})});
assert.equal(failure().code,'RUNTIME_MISSING');assert.equal(state.get('custom.trello.discovery').pending,true);assert.equal(notices.length,0);
await lifecycle({code:0,stdout:JSON.stringify({ok:true,data:{pending:['pc2'],announced:[],cleaned:[]}})});
assert.deepEqual([...state.get('custom.trello.discovery').pending],['pc2']);assert.equal(notices.length,0);
await lifecycle({code:0,stdout:JSON.stringify({ok:true,data:{pending:[],announced:[],cleaned:[]}})});
assert.equal(failure(),null);assert.equal(notices.length,0);
console.log('PASS: allowlisted code-only preparation diagnostics, hostile output/secret suppression, obsolete-result guard and quiet startup reconciliation');
