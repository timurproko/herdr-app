// Real registry/controller/worker with fake host, Core RPC and isolated-account files.
// Agent terminals start without any plugin shell preparation: no BASH_ENV, no
// HERDR_AGENT_* keys and no sourced hook, even when a leftover Trello-era
// runtime/lib/trello/bash-env.txt still exists on disk or an older mod sends
// a preparations field.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {loadMod} from '../tools/plugin-harness.mjs';
const require=createRequire(import.meta.url);
const worker=require('../src/services/terminals/profile-launch.cjs');
const {launchProfile,profileShellArgv}=worker;
assert.equal(worker.preparedEnvironment,undefined,'the shell preparation step is gone');
const registry=await loadMod({host:{shared:()=>undefined},modules:{'plugins/index.js':{default:[]}},entry:'export * from "./plugins.js";'});
assert.equal(registry.pluginPrepareProfile,undefined,'plugins cannot contribute launch preparation');

const artifacts=path.resolve(process.env.HERDR_TEST_ARTIFACTS||'.artifacts');fs.mkdirSync(artifacts,{recursive:true});
const root=fs.mkdtempSync(path.join(artifacts,'no-shell-hook-'));
try {
 // A leftover file from an earlier Trello deployment, never read or named by a launch.
 const leftover=path.join(root,'.customizations/runtime/lib/trello/bash-env.txt');
 fs.mkdirSync(path.dirname(leftover),{recursive:true});fs.writeFileSync(leftover,'echo leftover-hook-ran\n');
 const leftoverPosix=leftover.replace(/\\/g,'/');
 const hookFree=(argv,env)=>{
  const text=JSON.stringify(argv);
  assert.ok(!text.includes('bash-env')&&!text.includes(leftoverPosix),'argv never sources the leftover hook');
  assert.ok(!/(^|; )\. /.test(argv.at(-1)),'bash argv has no sourced prefix');
  for(const key of Object.keys(env??{}))assert.ok(!/^(BASH_ENV|HERDR_AGENT_PATH|HERDR_AGENT_PREVIOUS_BASH_ENV)$/i.test(key),`no ${key} in the launch environment`);
 };
 const state=new Map(),notices=[],requests=[],terminalCalls=[],jobs=[];
 let currentMachine=null,available=true,gateOK=true;
 const options={platform:'win32',home:'C:/fixture-user',env:{PATH:'C:/base',BASH_ENV:leftoverPosix},exists:async()=>true,readText:async()=> '# account-switcher-launch-protocol: 1'};
 const world=()=>[{id:currentMachine?'pc2/space':'space',machine:currentMachine,tabs:[{id:currentMachine?'pc2/new-tab':'new-tab'}]}];
 const host={checking:()=>false,shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),appHome:()=>root,notify:n=>notices.push(n),
  machines:()=>available?[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}]:[],spaces:world,run:()=>{},readTextFile:async()=> 'fixture worker',
  exec:async(_command,args,route)=>{
   assert.ok(!args.includes('--prepare'),'no plugin preparation worker is started');
   const payload=JSON.parse(args.at(-1));requests.push({payload,route});
   const reply=await launchProfile(payload,async(method,params)=>{
    if(method==='doc.get')return {value:{spaces:[{id:'space'}]}};
    assert.equal(method,'terminal.run');terminalCalls.push(params);return {address:'fake',state:'live'};
   },options);
   return {code:0,stdout:JSON.stringify({...reply,space:'space',tab:'new-tab'})};
  }};
 const {start}=await loadMod({host,mod:'custom-tabs',modules:{'space-actions.js':{requestSpaceStart(){}},'settings-dialog.js':{openSettings:()=>assert.fail('unexpected repair')},'profile-launches.js':'src/features/tabs/profile-launches.js','plugins.js':{
  pluginGateReady:()=>false,pluginTransform:async(_name,argv)=>argv,
  pluginGate:async()=>gateOK?{ok:true,value:{cwd:'C:/crew-home',labels:{'custom.crew.home':'fixture'},env:{PATH:'C:/crew-bin;C:/base',CREW_HOME:'fixture'}}}:{ok:false,reason:'Required coordinator refusal'}
 }},entry:'export {startProfileLaunches as start} from "./profile-launches.js";'});
 async function run({machine=null,role=null,shell=['bash']}={}){
  currentMachine=machine;notices.length=requests.length=terminalCalls.length=0;
  // Saved settings from a Trello-era install are tolerated and ignored.
  state.set('custom.plugins',{trello:{enabled:true,settings:{boards:['fixture']}}});
  state.set('custom.profile-launches',[{token:'fixture',phase:'queued',expiresAt:Date.now()+60000,machine,space:machine?'pc2/space':'space',profile:'claude',name:'Claude Code',role,argv:['claude','--','literal $(no)'],shell,cwd:'C:/project'}]);
  start({}, {spawn:fn=>jobs.push(fn)});while(jobs.length)await jobs.shift()({sleep:async()=>{}});
  return state.get('custom.profile-launches')[0].phase;
 }
 for(const machine of [null,'pc2'])for(const role of [null,'crew'])for(const shell of [['bash'],['pwsh.exe'],['cmd.exe']]){
  assert.equal(await run({machine,role,shell}),'done');assert.equal(requests.length,1);assert.equal(terminalCalls.length,1);assert.equal(notices.length,0);
  const {payload,route}=requests[0];assert.equal(route.on,machine);assert.equal(payload.preparations,undefined);
  assert.deepEqual(payload.argv,['claude','--','literal $(no)']);assert.equal(payload.cwd,role?'C:/crew-home':'C:/project');
  hookFree(terminalCalls[0].argv,terminalCalls[0].env);
  if(role){assert.equal(terminalCalls[0].env.PATH,'C:/crew-bin;C:/base');assert.equal(terminalCalls[0].labels['custom.crew.home'],'fixture');}
  else assert.equal(terminalCalls[0].env,undefined,'an ordinary launch adds no environment');
 }
 // Required refusals and target checks still hold.
 gateOK=false;assert.equal(await run({role:'crew'}),'failed');assert.equal(requests.length,0);assert.match(notices[0].body,/Required coordinator/);gateOK=true;
 available=false;assert.equal(await run(),'failed');assert.equal(requests.length,0);available=true;
 const savedExists=options.exists;options.exists=async()=>false;assert.equal(await run(),'failed');assert.equal(terminalCalls.length,0);assert.match(notices[0].body,/account-switcher/);options.exists=savedExists;

 // An older in-flight mod may still send preparations naming the leftover file: ignored.
 const role={PATH:'C:/crew-bin;C:/base',CREW_HOME:'fixture'};
 for(const shell of [['bash'],['pwsh.exe'],['cmd.exe']]){
  const calls=[];
  const reply=await launchProfile({space:'space',profile:'custom',shell,argv:['agent'],role:'crew',cwd:'C:/crew-home',env:role,labels:{'custom.crew.home':'fixture'},preparations:[{pathEntries:['C:/trello-bin'],bashEnv:leftoverPosix}]},async(method,params)=>{
   if(method==='doc.get')return {value:{spaces:[{id:'space'}]}};calls.push(params);return {address:'fake',state:'live'};
  },options);
  assert.equal(reply.ok,true);assert.equal(calls.length,1);assert.deepEqual(calls[0].env,role);hookFree(calls[0].argv,calls[0].env);
  assert.deepEqual(calls[0].argv,profileShellArgv(shell,['agent']));
 }
 assert.equal(profileShellArgv(['bash'],['agent'],{bashEnv:leftoverPosix}).at(-1),"'agent'; exec 'bash'",'an extra argument cannot reintroduce a sourced hook');
 for(const bad of [{env:{HOME:'C:/other'}},{env:{PATH:'bad\npath'}},{labels:{'herdr.space':'hijack'}}]){
  let called=false;const reply=await launchProfile({argv:['agent'],role:'crew',cwd:'C:/crew-home',shell:['bash'],...bad},async()=>{called=true;},options);
  assert.equal(reply.ok,false);assert.equal(called,false);
 }
 console.log('PASS: local/remote ordinary and Crew launches source no shell hook, set no BASH_ENV/HERDR_AGENT_* and ignore a leftover bash-env.txt, stale preparations and saved Trello settings');
} finally {fs.rmSync(root,{recursive:true,force:true});}
