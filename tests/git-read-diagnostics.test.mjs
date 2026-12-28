import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {rowHarness} from './support/git-row.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {syncPreferences} from '../tools/runtime/preferences.mjs';
const f=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export * from "./pulls.js";'});
let now=1000;const events=[],logs=[];
const reads=new f.GitReads({now:()=>now,onDiagnostic:r=>events.push(r),log:line=>logs.push(line)});
const last=(repo='owner/repo',machine=null)=>reads.diagnostics.get(JSON.stringify([machine,repo]));
const refuse=()=>({code:1,stderr:'secondary rate limit SECRET raw payload C:/private'});
await assert.rejects(reads.read(f.targetPullArgs([74,76],'owner/repo'),'owner/repo',{cwd:'C:/private',credentialScope:'TOKEN'},refuse));
assert.equal(last().phase,'target');assert.equal(last().outcome,'quiet-refusal');assert.equal(last().lastRefusalAt,1000);assert.equal(last().retryAt,901000);
now=2000;await assert.rejects(reads.read(f.countArgs('owner/repo'),'owner/repo',{},()=>assert.fail('Cooldown starts no IO')));
assert.equal(last().phase,'count');assert.equal(last().outcome,'cooldown-skip');assert.equal(last().lastRefusalAt,1000);assert.equal(last().retryAt,901000);assert.equal(logs.length,1);
now=901000;await reads.read(f.pullListArgs('open','owner/repo'),'owner/repo',{},()=>({code:0}));
assert.equal(last().phase,'list');assert.equal(last().outcome,'success');assert.equal(last().lastRefusalAt,1000);assert.equal(last().retryAt,901000,'Recovery keeps refusal evidence');
await reads.read('a','owner/repo',{on:'peer'},()=>({code:0}));assert.equal(last('owner/repo','peer').outcome,'success');
let finish;const held=reads.read('old','owner/repo',{},()=>new Promise(resolve=>finish=resolve));now++;
const next=reads.read('new','owner/repo',{},()=>({code:0}));const attempt=last().attempt;
finish({code:0});await Promise.all([held,next]);assert.equal(last().attempt,attempt);assert.equal(last().startedAt,now);
// Even a late genuine refusal keeps evidence without replacing newer phase facts.
const old=reads.beginDiagnostic(f.targetPullArgs([1],'owner/repo'),'owner/repo',{});now++;
reads.beginDiagnostic(f.countArgs('owner/repo'),'owner/repo',{});reads.recordDiagnostic(old,'quiet-refusal',{quietCause:'refusal',retryAt:now+900000});
assert.equal(last().phase,'count');assert.equal(last().outcome,'queued');assert.equal(last().lastRefusalAt,now);
for(let i=0;i<150;i++){now++;await reads.read('a',`owner/repo${i}`,{},()=>({code:0}));}
assert.equal(reads.diagnostics.size,128);assert.equal(last(),undefined);
const before=reads.diagnostics.size;await reads.read('a',null,{cwd:'C:/private'},()=>({code:0}));assert.equal(reads.diagnostics.size,before,'Unknown repository cannot invent a diagnostic key');
await Promise.resolve();assert.doesNotMatch(JSON.stringify(events),/SECRET|TOKEN|C:\/private|stderr|query=/);
const broken=new f.GitReads({onDiagnostic(){throw Error('Sink unavailable');}});await broken.read('a','owner/repo',{},()=>({code:0}));await Promise.resolve();
let synchronous=true;const sinkTurns=[];const yielded=new f.GitReads({onDiagnostic(){sinkTurns.push(synchronous);}});const job=yielded.read('a','owner/repo',{},()=>({code:0}));synchronous=false;await job;assert.ok(sinkTurns.length);assert.ok(sinkTurns.every(turn=>turn===false));
console.log('PASS bounded per-repository read phases, genuine refusal vs cooldown skip, recovery evidence, late-attempt rejection, machine isolation, safe fields and best-effort yielded sink');

// Actual main sink: reads started in a render-like synchronous turn cannot
// publish shared state until that turn yields. No UI or notifications involved.
const state={};let rendering=false,writes=0,renderWriteAttempts=0,failSink=false;
const h=await rowHarness({host:{shared:k=>state[k],setShared:(k,v)=>{if(rendering)renderWriteAttempts++;assert.equal(rendering,false);if(failSink)throw Error('Disk unavailable');writes++;state[k]=v;},exec:async()=>({code:0,stdout:'{}'})}});
h.panel.enableReadDiagnostics();const runtime=h.facts.gitReads(h.transport);
rendering=true;const pending=runtime.read(h.facts.targetPullArgs([74],'owner/repo'),'owner/repo',{cwd:'C:/secret'},()=>({code:1,stderr:'private'}));assert.equal(writes,0);rendering=false;await pending;await Promise.resolve();
assert.equal(renderWriteAttempts,0);const key=JSON.stringify([null,'owner/repo']);assert.equal(state['custom.git.read-diagnostics'].entries[key].phase,'target');
const existing=state['custom.git.read-diagnostics'].entries[key];runtime.onDiagnostic({...existing,startedAt:existing.startedAt-1,outcome:'success'});
assert.equal(state['custom.git.read-diagnostics'].entries[key].outcome,'failure','Older producer cannot replace newer runtime phase');
const publish=async()=>{for(let turn=0;turn<8;turn++)await Promise.resolve();};
let finishCheck;const startWrites=writes,batch=runtime.diagnosticBatch();
const options={observeDiagnostic:batch.observe};
const stateRead=runtime.read(h.facts.countArgs('owner/repo'),'owner/repo',options,()=>new Promise(resolve=>finishCheck=resolve));
await publish();assert.equal(writes,startWrites,'A queued or running stage does not invalidate the App');
assert.equal(runtime.diagnostics.get(key).outcome,'reading','The current runtime still retains progress evidence');
finishCheck({code:0});await stateRead;await publish();
assert.equal(writes,startWrites,'A completed prefix is still private to the composed read');
await runtime.read(h.facts.pendingChecksArgs([74],'owner/repo'),'owner/repo',options,()=>({code:0}));
await publish();batch.flush();await publish();
assert.equal(writes,startWrites+1,'One shared diagnostic snapshot for the completed composed read');
const repeat=runtime.diagnosticBatch();
await runtime.read(h.facts.pendingChecksArgs([74],'owner/repo'),'owner/repo',{observeDiagnostic:repeat.observe},()=>({code:0}));
await publish();repeat.flush();await publish();
assert.equal(writes,startWrites+1,'Identical completed check evidence does not republish a timestamp');
const realNow=runtime.now;let refusalNow=realNow();runtime.now=()=>refusalNow;
for(const batched of [false,true]) {
  const repo='owner/refused',on=batched?'batched':'ordinary',route={on},id=JSON.stringify([on,repo]);
  const diagnostics=runtime.diagnosticBatch();
  let refuseTarget,completeCount;
  const beforeRefusal=writes;
  const refusal=runtime.read(h.facts.targetPullArgs([74],repo),repo,{...route,...(batched?{observeDiagnostic:diagnostics.observe}:{})},()=>new Promise(resolve=>refuseTarget=resolve));
  const rejection=assert.rejects(refusal,error=>error.quietCause==='refusal');
  refusalNow++;
  const count=runtime.read(h.facts.countArgs(repo),repo,{...route,lane:'safety'},()=>new Promise(resolve=>completeCount=resolve));
  await publish();
  const ledger=()=>runtime.diagnostics.get(id),sharedRecord=()=>state['custom.git.read-diagnostics'].entries[id];
  const newer=ledger();assert.equal(newer.phase,'count');assert.equal(newer.outcome,'reading');
  assert.equal(writes,beforeRefusal,'Routine queued and reading updates stay private');
  refusalNow++;
  refuseTarget({code:1,stdout:'HTTP/2 429 Too Many Requests\r\nRetry-After: 1200\r\n\r\n'});
  await rejection;
  const evidence=sharedRecord();
  assert.equal(writes,beforeRefusal+1,'The refusal publishes while the count is still held and before any batch flush');
  assert.equal(evidence.phase,'count');assert.equal(evidence.outcome,'reading');assert.equal(evidence.attempt,newer.attempt);
  assert.equal(evidence.lastRefusalAt,refusalNow);assert.equal(evidence.lastRefusalAt,ledger().lastRefusalAt);
  assert.equal(evidence.retryAt,evidence.lastRefusalAt+1200000);
  diagnostics.flush();await publish();assert.equal(writes,beforeRefusal+1,'Flushing does not republish that refusal');
  completeCount({code:0});await count;await publish();
  assert.equal(sharedRecord().outcome,'success');assert.equal(sharedRecord().attempt,newer.attempt);
  assert.equal(sharedRecord().lastRefusalAt,evidence.lastRefusalAt);assert.equal(sharedRecord().retryAt,evidence.retryAt);
}
runtime.now=realNow;
// Exercise the real target → pending-checks sequence, not just the sink.
{
  const repo='fixture/composed',id=JSON.stringify([null,repo]),model={};let writeCount=0,unblock;
  const pr={number:1,url:`https://github.com/${repo}/pull/1`,title:'Fixture PR',state:'OPEN',isDraft:false,
    commits:{nodes:[{commit:{statusCheckRollup:{state:'PENDING'}}}]}};
  const reply=pr=>({code:0,stdout:JSON.stringify({data:{repository:{pr1:pr}}})});
  const exec=async(_cmd,args)=>{
    const query=JSON.parse(args[3]).find(arg=>arg.startsWith('query='));
    if(!query.includes('contexts('))return reply(pr);
    await new Promise(resolve=>unblock=resolve);
    return reply({...pr,commits:{nodes:[{commit:{statusCheckRollup:{state:'PENDING',contexts:{nodes:[{name:'CI',status:'IN_PROGRESS'}]}}}}]}});
  };
  const reader=f.gitReads(exec);reader.shareDiagnostics(k=>model[k],(k,v)=>{model[k]=v;writeCount++;});
  let firstCompletion;
  for(let i=0;i<2;i++){
    unblock=null;const reads=f.readTargetPulls(exec,[1],repo,{fresh:true});
    for(let i=0;i<80&&!unblock;i++)await Promise.resolve();
    assert.ok(unblock,'The first stage really dispatched the checks read');
    assert.equal(writeCount,i===0?0:1,'Target completion does not publish an intermediate diagnostic');
    if(i===0)firstCompletion=reader.diagnostics.get(id).attempt;
    unblock();assert.equal((await reads).get(1).row.checks.state,'pending');await publish();
    assert.equal(writeCount,1,'Equivalent refreshes publish one settled result in total');
  }
  const settled=model['custom.git.read-diagnostics'].entries[id];
  assert.equal(settled.attempt,firstCompletion);assert.equal(settled.outcome,'success');
}
{
  // Aliases and two indexes for the same flight share one synchronous proof.
  const reads=new f.GitReads();let checks=0,live=true;
  const consumers=[()=>{checks++;return live;}],flight={consumers,scope:'batch'};
  reads.pending.set('one',flight);reads.tails.set('batch',flight);
  for(let i=0;i<12;i++)reads.targets.set(i,{consumers});
  reads.retireObsolete();assert.equal(checks,1);assert.equal(reads.targets.size,12);
  live=false;reads.retireObsolete();assert.equal(checks,2);
  assert.equal(reads.targets.size+reads.pending.size+reads.tails.size,0,'The next sweep rechecks fresh authority');
}
for(let i=0;i<140;i++)await runtime.read('x',`owner/r${i}`,{on:i%2?'peer':null},()=>({code:0}));
assert.equal(Object.keys(state['custom.git.read-diagnostics'].entries).length,128);
assert.doesNotMatch(JSON.stringify(state),/C:\/secret|private|stderr/);
failSink=true;await runtime.read('x','owner/healthy',{},()=>({code:0}));await Promise.resolve();
fs.mkdirSync('.artifacts',{recursive:true});const home=fs.mkdtempSync(path.resolve('.artifacts/git-diagnostic-export-'));
try{fs.writeFileSync(path.join(home,'shared.json'),JSON.stringify({...state,'agents.sort':'grouped'}));syncPreferences('export',home,{hostname:'fixture'});const exported=JSON.parse(fs.readFileSync(path.join(home,'preferences/fixture.json')));assert.deepEqual(exported.shared,{'agents.sort':'grouped'});}finally{fs.rmSync(home,{recursive:true,force:true});}
console.log('PASS actual yielded main runtime publication, bounded shared snapshot, stale-producer guard, safe fields, sink failure tolerance and portable export exclusion');
