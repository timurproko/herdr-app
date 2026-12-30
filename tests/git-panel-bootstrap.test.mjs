import assert from 'node:assert/strict';
import {find,words} from './support/git-row.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';

for(const coordinator of [true,false])for(const mixed of [false,true]) {
  // The agent iteration covers the repository-wide list (All scopes).
  const store=coordinator?new Map():new Map([['custom.git.coordinator.scope',JSON.stringify({version:1,revision:1,scope:'all'})]]);
  const f=await fixture({collapsed:true,coordinator,store}),{p,cx,calls}=f;
  if(mixed)f.folds.toggle('owner/repo');
  const saved=f.folds.signature(),gate=f.hold(call=>call.query.includes('title')||call.args[0]==='repo');
  let tree=f.render();
  const disclosure=find(tree,'git-disclosure');
  find(tree,'git-options-popup').attrs.on_open_change[0](true,cx);
  let action=find(f.render(),'git-options-disclosure');
  assert.equal(action.attrs.disabled[0],true,'Cold bulk action is disabled inside the menu');
  action.attrs.on_click[0]({},cx);
  find(f.render(),'git-options-menu').attrs.on_key_down[0]({key:'enter'},cx);
  assert.equal(f.folds.signature(),saved,'Cold pointer/keyboard activation cannot change saved folds');
  for(let i=0;i<200&&!gate.release;i++){await Promise.resolve();if(i%20===19)f.render();}
  assert.ok(gate.release,`Saved folds must not prevent first reads (${coordinator}/${mixed}): ${JSON.stringify(calls)}`);
  tree=f.render();assert.match(words(tree).join(' '),/Refreshing…/);
  assert.equal(find(tree,'task-repo-header-owner/repo'),undefined,'No fabricated/partial header beside cold Loading');
  assert.ok(p.loading||p.pullLoading||p.aggregate?.busy||f.timers.some(timer=>!timer.cancelled),'Loading has live work or a scheduled wake');
  gate.release();await f.drain();tree=f.render();await f.drain();tree=f.render();
  find(tree,'git-options-popup').attrs.on_open_change[0](true,cx);tree=f.render();
  assert.equal(Boolean(find(tree,'git-options-disclosure').attrs.disabled?.[0]),false,'Disclosure enables after first publication');
  find(tree,'git-options-popup').attrs.on_open_change[0](false,cx);
  assert.equal(f.folds.signature(),saved,'Bootstrap never rewrites saved disclosure');
  assert.ok(find(tree,'task-repo-header-owner/repo'),'First load establishes a real nonempty header');
  assert.equal(Boolean(find(tree,'pr-owner/repo#1')||find(tree,'pr-1')),mixed,'Saved folds apply only after real facts exist');
  assert.doesNotMatch(words(tree).join(' '),/Loading|Refreshing…/);
  calls.length=0;
  if(coordinator)p.aggregate.refresh(cx);else p.loadPulls('open',cx,true);
  await f.drain();
  if(!mixed)assert.equal(calls.length,0,'Initialized folded groups return to quiet read admission');
}
console.log('PASS saved all-collapsed/mixed ordinary+coordinator bootstrap, inert disclosure and real folded headers');

for(const coordinator of [true,false])for(const quiet of [true,false]) {
  const store=coordinator?new Map():new Map([['custom.git.coordinator.scope',JSON.stringify({version:1,revision:1,scope:'all'})]]);
  const f=await fixture({collapsed:true,coordinator,store}),{p}=f;
  f.setFailure({code:1,stderr:quiet?'HTTP 502: Bad Gateway':'HTTP 401: Bad credentials'});
  for(let i=0;i<4;i++){f.render();await f.drain();}
  const tree=f.render(),loading=/Refreshing…/.test(words(tree).join(' '));
  if(quiet) {
    assert.equal(loading,true,'Quiet first failure retains cold Loading');
    assert.ok(p.loading||p.pullLoading||p.aggregate?.busy||f.timers.some(timer=>!timer.cancelled),'Deferred Loading has an eligible scheduled retry');
  } else {assert.equal(loading,false,'Actionable cold failure cannot remain idle Loading');assert.match(words(tree).join(' '),/sign in|not accessible/i);}
  f.setFailure(null);await f.advance(70000);for(let i=0;i<3;i++){f.render();await f.drain();}
  assert.ok(find(f.render(),'task-repo-header-owner/repo'),'Timer recovers the initial saved-fold read without a click');
}
console.log('PASS cold transient/actionable failures have scheduled recovery or actionable feedback, never idle Loading');

{
 const f=await fixture({collapsed:true});
 f.setFailure(call=>call.repo==='other/repo'?{code:1,stderr:'HTTP 401: Bad credentials'}:null);
 f.render();await f.drain();f.render();f.calls.length=0;
 f.p.aggregate.refresh(f.cx);await f.drain();
 assert.ok(f.calls.length>0);assert.ok(f.calls.every(call=>call.repo==='other/repo'),'A failed first repository keeps recovery admission without waking known folded siblings');
 f.setFailure(null);await f.advance(70000);f.render();await f.drain();
 assert.equal(f.p.aggregate.bootstrap,false);assert.ok(find(f.render(),'task-repo-header-other/repo'));
}
console.log('PASS partial initial failure retries only unresolved groups while successful folded siblings stay quiet');

{
  const reservations=new Map(),admit=createExecAdmission({read:key=>reservations.get(key),write:(key,value)=>reservations.set(key,structuredClone(value)),sleep:async()=>{}});
  const f=await fixture({collapsed:true,admit}),gate=f.hold(call=>call.repo==='owner/repo');f.render();
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  for(let i=0;i<200;i++)await Promise.resolve();
  assert.deepEqual([...f.p.aggregate.pending.keys()],['owner/repo#1'],'Healthy sibling settles before only the held task is abandoned');
  const reads=f.facts.gitReads(f.transport),abandoned=[...reads.tails.values()];assert.equal(abandoned.length,1);
  // Model native cancellation: the Task is done but JS finally never resumed.
  for(const [key,token]of f.p.aggregate.pending)if(key==='owner/repo#1')token.task.done=true;
  f.render();
  assert.equal(f.p.aggregate.busy,false);assert.equal(f.p.aggregate.waiting,false);
  assert.doesNotMatch(words(f.render()).join(' '),/Loading|Refreshing…/);
  assert.match(words(f.render()).join(' '),/interrupted; refresh to retry/);
  assert.equal(reservations.get(EXEC_LEDGER).active.length,1,'Retiring a dead domain task does not release its dispatched native reservation');
  assert.ok(abandoned.every(job=>job.consumers.every(current=>!current())),'Abandoned subscriber authority retires, not just the panel token');
  f.data.set(1,{...raw(1),body:'- [x] task'});f.calls.length=0;f.p.requestRefresh(f.cx);
  // Do not settle the abandoned native promise: the replacement must dispatch
  // and publish independently, not merely clear the panel's busy flag.
  for(let i=0;i<400;i++){await Promise.resolve();if(i%40===39)f.render();}
  assert.ok(f.calls.some(call=>call.repo==='owner/repo'),'Refresh dispatches without settling the abandoned native promise');
  assert.equal(f.p.aggregate.presentationRows('open').find(pr=>pr.number===1)?.tasks.done,1);
  assert.equal(f.p.aggregate.busy,false);assert.ok(abandoned.every(job=>![...reads.tails.values()].includes(job)),'Obsolete domain queue tails retire');
  assert.equal(reservations.get(EXEC_LEDGER).active.length,1,'The abandoned native reservation survives successful replacement publication');
  gate.release();await f.drain();assert.equal(reservations.get(EXEC_LEDGER).active.length,0);
  assert.equal(f.p.aggregate.presentationRows('open').find(pr=>pr.number===1).tasks.done,1,'Late abandoned cleanup cannot erase replacement facts');
}
console.log('PASS abandoned native aggregate task leaves actionable recovery instead of a permanent cold busy latch');

for(const enabled of [false,true]) {
  const f=await fixture({collapsed:true}),gate=f.hold(call=>call.repo==='owner/repo');f.render();
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  if(enabled)f.setShown(false);else f.setEnabled(false);
  gate.release();await f.drain();const before=f.calls.length;f.render();await f.advance(70000);
  assert.equal(f.calls.length,before,'Retired hidden/disabled bootstrap starts no follow-up reads');
}
console.log('PASS bootstrap visibility and enable retirement preserve read admission');
