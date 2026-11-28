// Real registry/controller/worker with fake host, Core RPC and isolated-account files.
// No agent, SSH, provider request or live private store is used.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import cp from 'node:child_process';
import {createRequire} from 'node:module';
import {loadMod} from '../tools/plugin-harness.mjs';
const require=createRequire(import.meta.url);
const {launchProfile,preparedEnvironment}=require('../src/services/terminals/profile-launch.cjs');
const plain=value=>JSON.parse(JSON.stringify(value));

// One failed provider cannot suppress a later successful provider, including
// disabled cleanup providers. Obsolete results cannot be reused as authority.
{
 const store=new Map(),notices=[],seen=[];
 const good={launch:{pathEntries:['C:/owned/bin'],bashEnv:'C:/owned/bash-env'}};
 let change=false;
 const providers=[{id:'bad',prepareProfile:async cx=>{seen.push(cx.enabled);throw Error('secret fixture');}},
  {id:'good',defaultEnabled:true,prepareProfile:async()=>{if(change)store.set('custom.plugins',{good:{enabled:false}});return good;}}];
 const {prepare}=await loadMod({host:{shared:k=>store.get(k),notify:n=>notices.push(n)},modules:{'plugins/index.js':{default:providers}},entry:'export {pluginPrepareProfile as prepare} from "./plugins.js";'});
 assert.deepEqual(plain(await prepare()),[good]);assert.deepEqual(seen,[false]);assert.equal(notices.length,0);
 assert.deepEqual(plain(await prepare({isCurrent:()=>false})),[]);
 change=true;assert.deepEqual(plain(await prepare()),[]);
}

const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'optional-preparation-'));
try {
 // Execute an actually absent transport in a disposable fixture, reproducing the
 // execution-machine omission without reading the person's runtime or credentials.
 const absent=path.join(root,'missing-runtime/lib/private-actions/trello-transport.cjs');
 const missing=cp.spawnSync(process.execPath,[absent,'--prepare',root,'"pc2"','true','1'],{encoding:'utf8',timeout:10000,windowsHide:true});
 assert.notEqual(missing.status,0);assert.match(missing.stderr,/MODULE_NOT_FOUND/);
 const failures=[...['MACHINE_IDENTITY','MACHINE_ELEVATED','SSH_UNAVAILABLE','RUNTIME_MISSING','RUNTIME_OUTDATED','DISCOVERY_CONFLICT','STORE_PERMISSION_CHECK','STALE','INTERNAL'].map(code=>({code:3,stdout:JSON.stringify({ok:false,error:{code}})})),
  {code:0,stdout:'not JSON'}, {code:missing.status,stdout:missing.stdout,stderr:missing.stderr},
  Object.assign(Error('timeout secret sentinel'),{code:'ETIMEDOUT'}),
  {code:0,stdout:JSON.stringify({ok:true,data:null})}];
 const state=new Map(),notices=[],requests=[],terminalCalls=[],jobs=[];
 let currentMachine=null,response=failures[0],owned=false,retire=false,available=true,gateOK=true;
 const options={platform:'win32',home:'C:/fixture-user',env:{PATH:'C:/base'},exists:async()=>true,readText:async()=> '# account-switcher-launch-protocol: 1'};
 const world=()=>[{id:currentMachine?'pc2/space':'space',machine:currentMachine,tabs:[{id:currentMachine?'pc2/new-tab':'new-tab'}]}];
 const host={checking:()=>false,shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),appHome:()=>'/fixture',notify:n=>notices.push(n),
  machines:()=>available?[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}]:[],spaces:world,run:()=>{},readTextFile:async()=> 'fixture worker',
  exec:async(_command,args,route)=>{
   if(args[0]==='-e')return {code:0,stdout:JSON.stringify({owned})};
   if(args.includes('--prepare')){
    if(retire)state.set('custom.plugins',{trello:{enabled:false}});
    if(response instanceof Error)throw response;
    return response;
   }
   const payload=JSON.parse(args.at(-1));requests.push({payload,route});
   const reply=await launchProfile(payload,async(method,params)=>{
    if(method==='doc.get')return {value:{spaces:[{id:'space'}]}};
    assert.equal(method,'terminal.run');terminalCalls.push(params);return {address:'fake',state:'live'};
   },options);
   return {code:0,stdout:JSON.stringify({...reply,space:'space',tab:'new-tab'})};
  }};
 const {prepare}=await loadMod({host,entry:'export {pluginPrepareProfile as prepare} from "./plugins.js";'});
 const {start}=await loadMod({host,modules:{'profile-launches.js':'src/features/tabs/profile-launches.js','plugins.js':{
  pluginPrepareProfile:prepare,pluginTransform:async(_name,argv)=>argv,
  pluginGate:async()=>gateOK?{ok:true,value:{cwd:'C:/crew-home',labels:{'custom.crew.home':'fixture'},env:{PATH:'C:/crew-bin;C:/base',CREW_HOME:'fixture'}}}:{ok:false,reason:'Required coordinator refusal'}
 }},entry:'export {startProfileLaunches as start} from "./profile-launches.js";'});
 async function run({machine=null,role=null,enabled=true}={}){
  currentMachine=machine;notices.length=requests.length=terminalCalls.length=0;
  state.set('custom.plugins',{trello:{enabled}});
  state.set('custom.profile-launches',[{token:'fixture',phase:'queued',expiresAt:Date.now()+60000,machine,space:machine?'pc2/space':'space',profile:'claude',name:'Claude Code',role,argv:['claude','--','literal $(no)'],shell:['bash'],cwd:'C:/project'}]);
  start({}, {spawn:fn=>jobs.push(fn)});while(jobs.length)await jobs.shift()({sleep:async()=>{}});
  return state.get('custom.profile-launches')[0].phase;
 }
 for(const machine of [null,'pc2'])for(const role of [null,'crew'])for(const failure of failures){
  response=failure;
  assert.equal(await run({machine,role}),'done');assert.equal(requests.length,1);assert.equal(terminalCalls.length,1);assert.equal(notices.length,0);
  const {payload,route}=requests[0];assert.equal(route.on,machine);assert.equal(payload.preparations,undefined);
  assert.deepEqual(payload.argv,['claude','--','literal $(no)']);assert.equal(payload.cwd,role?'C:/crew-home':'C:/project');
  assert.equal(terminalCalls[0].env?.HERDR_AGENT_PATH,undefined);
  if(role){assert.equal(terminalCalls[0].env.PATH,'C:/crew-bin;C:/base');assert.equal(terminalCalls[0].labels['custom.crew.home'],'fixture');}
 }
 // Disabled cleanup is best effort too, without claiming successful removal.
 owned=true;response=failures[5];assert.equal(await run({machine:'pc2',role:'crew',enabled:false}),'done');assert.equal(notices.length,0);owned=false;
 // A settings change rejects otherwise successful optional capabilities.
 response={code:0,stdout:JSON.stringify({ok:true,data:{announced:true,launch:{pathEntries:['C:/trello'],bashEnv:'C:/hook'}}})};
 retire=true;assert.equal(await run({role:'crew'}),'done');assert.equal(requests[0].payload.preparations,undefined);retire=false;
 // Success still applies the exact verified host contribution with role prefix intact.
 assert.equal(await run({role:'crew'}),'done');assert.equal(terminalCalls[0].env.PATH,'C:/crew-bin;C:/trello;C:/base');assert.equal(terminalCalls[0].env.BASH_ENV,'C:/hook');
 // Optional capabilities cannot turn required refusals into ordinary/shared sessions.
 gateOK=false;assert.equal(await run({role:'crew'}),'failed');assert.equal(requests.length,0);assert.match(notices[0].body,/Required coordinator/);gateOK=true;
 available=false;assert.equal(await run(),'failed');assert.equal(requests.length,0);available=true;
 const savedExists=options.exists;options.exists=async()=>false;assert.equal(await run(),'failed');assert.equal(terminalCalls.length,0);assert.match(notices[0].body,/account-switcher/);options.exists=savedExists;

 // Worker defence: bad optional data grants nothing, even from a malformed provider.
 const role={PATH:'C:/crew-bin;C:/base',CREW_HOME:'fixture'};
 for(const preparations of [{},new Array(9).fill({}),[null],[{pathEntries:['relative'],bashEnv:'C:/hook'}],[{pathEntries:['C:/bin'],bashEnv:'relative'}],
  [{pathEntries:['C:/bin'],bashEnv:'C:/hook',HOME:'C:/other'}],
  [{pathEntries:['C:/bin'],bashEnv:'C:/hook'},{pathEntries:['C:/bin'],bashEnv:'C:/conflict'}],
  [{pathEntries:Array.from({length:8},(_,i)=>'C:/'+i+'x'.repeat(8100)),bashEnv:'C:/hook'}]]){
  assert.throws(()=>preparedEnvironment({preparations},role,options));
  const calls=[];
  const reply=await launchProfile({space:'space',profile:'custom',shell:['bash'],argv:['agent'],role:'crew',cwd:'C:/crew-home',env:role,labels:{'custom.crew.home':'fixture'},preparations},async(method,params)=>{
   if(method==='doc.get')return {value:{spaces:[{id:'space'}]}};calls.push(params);return {address:'fake',state:'live'};
  },options);
  assert.equal(reply.ok,true);assert.equal(calls.length,1);assert.deepEqual(calls[0].env,role);assert.equal(calls[0].labels['custom.crew.home'],'fixture');
 }
 for(const bad of [{env:{HOME:'C:/other'}},{env:{PATH:'bad\npath'}},{labels:{'herdr.space':'hijack'}}]){
  let called=false;const reply=await launchProfile({argv:['agent'],role:'crew',cwd:'C:/crew-home',shell:['bash'],preparations:[null],...bad},async()=>{called=true;},options);
  assert.equal(reply.ok,false);assert.equal(called,false);
 }
 console.log('PASS: optional local/remote refusal matrix, actual missing-runtime exit, ordinary/Claude Start Crew launch, stale/malformed capability discard and mandatory gate/isolation/target checks');
} finally {fs.rmSync(root,{recursive:true,force:true});}
