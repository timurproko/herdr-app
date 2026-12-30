import assert from 'node:assert/strict';
import {setup,settle,spin,repos} from './git-coordinator-upgrade.test.mjs';
import {words} from './support/git-row.mjs';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';
const text=f=>words(f.render()).join(' ');
for(const scope of ['tasks','all'])for(const remote of [false,true])for(const warm of [false,true]){
 const f=await setup({scope,remote});if(warm)await settle(f);
 const gate=f.hold(call=>call.repo===repos[0]);
 if(warm)f.p.requestRefresh(f.cx);else f.render();await spin();assert.ok(gate.release);
 const owner=f.p.aggregate,token=[...owner.pending.values()][0];
 assert.ok(token);assert.equal(token.task.is_done(),false,'The hung native task still appears live');
 await f.advance(60001,{settle:false});await spin();
 assert.equal(f.p.aggregateCold(),false,'Finite bound does not require task completion/finally');
 assert.match(text(f),/interrupted; refresh to retry/);assert.doesNotMatch(text(f),/No open pull requests|Loading|Refreshing…/);
 assert.equal(owner.busy,false,'Expired flights release their presentation lease');assert.equal(token.retired,true);
 assert.equal(token.task.is_done(),true,'Retirement cancels the adopted script task');
 assert.ok(gate.release,'The independent transport remains held until explicitly settled');
 assert.equal(owner.presentationRows('open').length,warm?4:3,'Good siblings/last-good rows remain');
 // Replacement must not serialize behind the never-settling obsolete flight.
 f.data.get(1).title='Newer replacement';f.p.requestRefresh(f.cx);await spin();
 assert.equal(owner.presentationRows('open').length,4);assert.equal(owner.entries.get(repos[0]+'#1').pr.title,'Newer replacement');
 gate.release();await f.drain();await settle(f);assert.equal(owner.entries.get(repos[0]+'#1').pr.title,'Newer replacement');
 assert.doesNotMatch(text(f),/interrupted|Loading|Refreshing…/);
}
console.log('PASS cold/warm never-settling native reads retire script tasks, keep rows, recover and reject late cleanup in both scopes/routes');
for(const scope of ['tasks','all'])for(const mode of ['unverified','denied','offline']){
 const f=await setup({scope,remote:mode==='offline'});if(mode==='unverified'||mode==='offline')f.context.stale=true; // provider refuses fresh authority while disconnected
 if(mode==='denied'){
  // Initialized-but-unread admission refusal: no task and no finally can help.
  f.p.groupReadToken=()=>null;f.render();const owner=f.p.aggregate;
  if(scope==='tasks'){owner.bootstrap=false;owner.pending.clear();for(const e of owner.entries.values())e.dirty=false;}
  else {owner.readToken=()=>null;owner.pending.clear();for(const p of owner.pages.values()){p.initialized=true;p.open.dirty=false;}}
 }
 f.render();await spin();
 await f.advance(60001,{settle:false});await spin();assert.equal(f.p.aggregateCold(),false,mode);
 assert.match(text(f),/interrupted; refresh to retry/,mode);assert.doesNotMatch(text(f),/No open pull requests|Loading|Refreshing…/,mode);
 // Re-enable genuine provider/admission rather than treating expiry as authority.
 f.context.stale=false;if(mode!=='unverified')f.p.groupReadToken=()=>1;
 if(mode==='denied'&&scope==='all')f.p.aggregate.readToken=()=>1;
 f.p.requestRefresh(f.cx);await f.drain();await settle(f);assert.equal(f.p.aggregate.presentationRows('open').length,4,mode);
}
console.log('PASS pending verification and unavailable admission leave Loading with truthful feedback and recover without invented absence');
// Quiet retries are not progress, and a long Retry-After cannot become an early read.
for(const scope of ['tasks','all']){
 const f=await setup({scope});f.setFailure({code:1,stderr:'HTTP 503 unavailable',headers:{'retry-after':'120'}});await settle(f);const calls=f.calls.length;
 await f.advance(60001);await settle(f);assert.equal(f.p.aggregateCold(),false);assert.match(text(f),/interrupted/);assert.equal(f.calls.length,calls);
 f.setFailure(null);await f.advance(61000);await settle(f);assert.equal(f.p.aggregate.presentationRows('open').length,4);assert.doesNotMatch(text(f),/interrupted/);
}
console.log('PASS silent deferred reads have a finite presentation bound without bypassing server deadlines');
// Hidden, disabled or replaced source cannot receive a late expiry or replacement publication.
for(const end of ['hidden','disabled','generation','owner']){
 const f=await setup(),gate=f.hold(()=>true);f.render();await spin();
 if(end==='hidden')f.setShown(false);if(end==='disabled')f.setEnabled(false);if(end==='generation')f.setGeneration(1);if(end==='owner')f.context.scope='replacement-home';
 f.render();await spin();
 if(end==='generation'||end==='owner')assert.equal(f.p.aggregate.presentationRows('open').length,4,'Fresh context dispatches independently of obsolete queue ownership');
 await f.advance(60001,{settle:false});await spin();
 gate.release();await f.drain();assert.ok(!f.p.aggregate.loadingNotice,`${end}: retired source does not install its failure in another context`);
}
console.log('PASS expiry callbacks reject hidden, disabled, generation and owner replacement contexts');
{
 const ledger=new Map(),admit=createExecAdmission({read:k=>ledger.get(k),write:(k,v)=>ledger.set(k,structuredClone(v)),sleep:async()=>{}});
 const f=await setup({admit}),gate=f.hold(call=>call.repo===repos[0]);f.render();await spin();assert.ok(gate.release);
 const reads=f.facts.gitReads(f.transport),old=[...reads.tails.values()];assert.equal(ledger.get(EXEC_LEDGER).active.length,1);
 await f.advance(60001,{settle:false});await spin();assert.equal(ledger.get(EXEC_LEDGER).active.length,1,'Presentation expiry never releases native capacity');
 assert.ok(old.every(job=>job.consumers.every(current=>!current())),'All old subscribers lose authority');
 f.p.requestRefresh(f.cx);await spin();assert.equal(f.p.aggregate.presentationRows('open').length,4);assert.equal(ledger.get(EXEC_LEDGER).active.length,1);
 gate.release();await f.drain();assert.equal(ledger.get(EXEC_LEDGER).active.length,0);
}
console.log('PASS real shared admission retains native reservations through deadline expiry and successful replacement');

// Owner's screenshot: a coordinator stuck on Loading. A waiting coordinator's
// provisional scope id churns with owner/pane candidates and provider
// generations; that churn must not restart the 60-second bound forever.
{
  const {fixture}=await import('./git-panel-progress.test.mjs');
  for(const churn of ['scope','generation','both'])for(const scope of ['tasks','all']) {
    const store=new Map([['custom.git.coordinator.scope',JSON.stringify({version:1,revision:1,scope})]]);
    const f=await fixture({store});Object.assign(f.context,{stale:true,links:[],scope:'fleet-waiting-0'});
    for(let i=0;i<4;i++){f.render();await f.drain();}
    assert.match(text(f),/Refreshing…/,`${churn}/${scope}: a waiting coordinator starts on Loading`);
    for(let n=1;n<=10;n++){
      await f.advance(20000);
      if(churn!=='generation')f.context.scope=`fleet-waiting-${n}`;
      if(churn!=='scope')f.context.presentationGeneration=n;
      for(let i=0;i<3;i++){f.render();await f.drain();}
    }
    assert.doesNotMatch(text(f),/Loading|Refreshing…/,`${churn}/${scope}: churning waiting identity cannot hold Loading past its bound`);
    assert.match(text(f),/refresh to retry/);
    // A verified scope for the same coordinator is a new episode: rows, not the old notice.
    Object.assign(f.context,{stale:false,scope:'verified'});f.links();
    for(let i=0;i<6;i++){f.render();await f.drain();}
    assert.doesNotMatch(text(f),/Loading|Refreshing…|refresh to retry/,`${churn}/${scope}: verification replaces the waiting notice`);
  }
}
console.log('PASS a waiting coordinator whose provisional scope churns still leaves Loading within its bound, and verification starts fresh');
