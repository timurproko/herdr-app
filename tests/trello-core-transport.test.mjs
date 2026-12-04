import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';
import {build} from '../tools/build.mjs';
const require=createRequire(import.meta.url),core=require('../src/services/private-actions/trello-core.cjs'),transport=require('../src/services/private-actions/trello-transport.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-core-transport-'));
const key='FAKE_CORE_KEY_NOT_REAL',token='FAKE_CORE_TOKEN_NOT_REAL',binding={id:'fixture-core',session:'default',principal:'a'.repeat(64),home:'b'.repeat(64)},proof='c'.repeat(64);
const machine={id:binding.id,session:'default',name:'pc2',target:'fixture-host',state:'connected'};
try{
 const {output}=build(),runtime=path.join(root,'runtime');fs.cpSync(output,runtime,{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 // A desktop staging failure is not evidence about the selected host. It must
 // win over capability discovery, even when that discovery cannot supply proof.
 const incomplete=path.join(root,'incomplete-runtime');fs.mkdirSync(path.join(incomplete,'lib/trello'),{recursive:true});fs.writeFileSync(path.join(incomplete,'lib/trello/cli.cjs'),'// incomplete local payload\n');
 let stagingProbes=0,stagingSpawns=0;
 const staging=await transport.dispatch(path.join(root,'staging-home'),{machine:'pc2'},{action:'runtime.probe'},()=>{},{runtime:incomplete,
  spawnSync:()=>{stagingProbes++;return {status:0,stdout:JSON.stringify({machines:[machine]})};},
  spawn:()=>{stagingSpawns++;throw Error('Incomplete local payload must not dispatch');}});
 assert.equal(staging.ok,false);assert.equal(staging.error.code,'RUNTIME_MISSING');assert.equal(staging.data,undefined);
 assert.equal(stagingProbes,0);assert.equal(stagingSpawns,0);
 let mode='normal',requests=[],children=0,lookups=0;
 const spawnSync=(_program,args)=>{
  if(args[0]==='schema')return {status:0,stdout:JSON.stringify({methods:[{name:'machine.exec',params:[{name:'input'}]}]})};
  lookups++;return {status:0,stdout:JSON.stringify({machines:[mode==='route-change'&&lookups>1?{...machine,target:'changed'}:machine]})};
 };
 const spawn=(program,args,options)=>{
  children++;assert.match(program,/hc(?:\.exe)?$/);assert.ok(args.includes('-i'));assert.ok(args.includes('--on'));assert.equal(options.stdio[0],'pipe');
  assert.ok(!JSON.stringify(args).includes(token));assert.ok(!JSON.stringify(options).includes(key));
  const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{};
  let bytes='';child.stdin.on('data',b=>bytes+=b);child.stdin.on('end',()=>{
   const request=JSON.parse(bytes);requests.push(request);
   assert.equal(request.remaining,request.kind==='install'?180000:55000);assert.equal(args[args.indexOf('--timeout')+1],request.kind==='install'?'310':'55','Core hard timeout reserves install cleanup without extending credentials');
   if(mode==='lost'&&request.kind!=='probe'){queueMicrotask(()=>child.emit('close',1));return;}
   let result={version:1,ok:true,data:{runtime:'ready',destination:mode==='wrong'?{...binding,id:'wrong-core'}:binding,proof}};
   if(mode==='identity')result={version:1,ok:false,error:{code:'MACHINE_IDENTITY',message:token}};
   if(mode==='echo'&&request.kind!=='probe')result.data.account={name:token};
   if(mode==='remote-unsupported'||mode==='action-unsupported'&&request.kind!=='probe')result={version:1,ok:false,error:{code:'CORE_STDIN_UNSUPPORTED'}};
   if(request.kind==='install'&&mode.startsWith('conflict'))result={version:1,ok:false,error:{code:'RUNTIME_CONFLICT',reason:mode==='conflict-safe'?'launcher':token,outcome:mode==='conflict-unknown'?'unknown':'refused',message:token}};
   if(request.kind!=='probe')result.data={...result.data,configured:false,revision:'d'.repeat(64),boards:[],allowedBoards:0,localWrites:false};
   child.stdout.end(JSON.stringify({code:0,stdout:Buffer.from(JSON.stringify(result)).toString('base64'),timed_out:false,truncated:false}));queueMicrotask(()=>child.emit('close',0));
  });return child;
 };
 const options={runtime,spawn,spawnSync,storeOptions:{security:()=>{}}};
 const run=(payload={action:'runtime.probe'},extra={})=>{lookups=0;return transport.dispatch(path.join(root,'desktop'),{machine:'pc2',binding},payload,()=>{},{...options,...extra});};
 const first=await run();assert.equal(first.ok,true,JSON.stringify(first));assert.equal(requests.length,1);
 for(const failure of ['wrong','identity','route-change']){
  mode=failure;const before=requests.length,r=await run({action:'save',apiKey:key,token});assert.equal(r.ok,false);assert.ok(!JSON.stringify(r).includes(token));assert.equal(requests.length,before+(failure==='route-change'?0:1));assert.equal(requests.at(-1).kind,'probe','No credentials before validated public evidence');
 }
 mode='normal';const status=await run({action:'status'});assert.equal(status.ok,true);assert.deepEqual(requests.slice(-2).map(r=>r.kind),['probe','owner']);
 mode='lost';const lost=await run({action:'save',apiKey:key,token});assert.equal(lost.error.code,'CONFIG_UNKNOWN');assert.equal(lost.error.outcome,'unknown');assert.equal(requests.at(-1).payload.token,token);assert.equal(requests.at(-2).kind,'probe');
 mode='echo';const echo=await run({action:'save',apiKey:key,token});assert.equal(echo.error.code,'CONFIG_UNKNOWN');assert.ok(!JSON.stringify(echo).includes(token));
 mode='normal';let active=true;const obsolete=await run({action:'save',apiKey:key,token},{isCurrent:()=>active,spawn:(...args)=>{active=false;return spawn(...args);}});assert.equal(obsolete.ok,false);assert.equal(requests.at(-1).kind,'probe');
 assert.equal(core.capability(()=>({status:0,stdout:JSON.stringify({methods:[{name:'machine.exec',params:[]}]})})),false);
 assert.throws(()=>core.capability(()=>({status:1})),{code:'MACHINE_UNAVAILABLE'});
 const before=children;const offline=await run({action:'save',apiKey:key,token},{spawnSync:(_p,args)=>args[0]==='schema'?spawnSync(_p,args):{status:0,stdout:JSON.stringify({machines:[{...machine,state:'disconnected'}]})}});assert.equal(offline.error.code,'MACHINE_UNAVAILABLE');assert.equal(children,before);
 mode='remote-unsupported';let ssh=0;
 const unsupported=await run({action:'save',apiKey:key,token},{spawn:(program,...args)=>{if(program==='ssh'){ssh++;throw Error('injected SSH unavailable');}return spawn(program,...args);}});assert.equal(unsupported.error.code,'SSH_UNAVAILABLE');assert.equal(ssh,1);assert.equal(requests.at(-1).kind,'probe');
 mode='action-unsupported';ssh=0;
 const noReplay=await run({action:'save',apiKey:key,token},{spawn:(program,...args)=>{if(program==='ssh'){ssh++;throw Error('Must not fall back after owner dispatch');}return spawn(program,...args);}});assert.equal(noReplay.error.code,'CORE_STDIN_UNSUPPORTED');assert.equal(ssh,0);
 for(const conflict of ['conflict-safe','conflict-hostile','conflict-unknown']){
  mode=conflict;const r=await run({action:'runtime.install'});
  assert.equal(r.ok,false);assert.equal(r.error.code,'RUNTIME_CONFLICT');assert.equal(r.error.reason,conflict==='conflict-safe'?'launcher':undefined);
  assert.equal(r.error.outcome,conflict==='conflict-unknown'?'unknown':'refused');assert.ok(!JSON.stringify(r).includes(token));
 }
 mode='normal';
 // A positively unsupported schema takes the strict SSH path, not an arbitrary fallback.
 const fallback=await run({action:'runtime.probe'},{coreCapability:()=>false,spawn(program){assert.equal(program,'ssh');throw Error('injected SSH unavailable');}});assert.equal(fallback.error.code,'SSH_UNAVAILABLE');
 console.log('PASS: Core public preflight, pipe-only input, binding checks, bounded results, no replay/failure fallback and explicit SSH compatibility');
}finally{fs.rmSync(root,{recursive:true,force:true});}
