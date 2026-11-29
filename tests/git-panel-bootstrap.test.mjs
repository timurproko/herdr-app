import assert from 'node:assert/strict';
import {find,words} from './support/git-row.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';

for(const coordinator of [true,false])for(const mixed of [false,true]) {
  const f=await fixture({collapsed:true,coordinator}),{p,cx,calls}=f;
  if(mixed)f.folds.toggle('owner/repo');
  const saved=f.folds.signature(),gate=f.hold(call=>call.query.includes('title')||call.args[0]==='repo');
  let tree=f.render();
  const disclosure=find(tree,'git-disclosure');
  assert.equal(disclosure.attrs.disabled[0],true,'Cold bulk disclosure is disabled');
  disclosure.attrs.on_click[0]({},cx);disclosure.attrs.on_key_down[0]({key:'enter'},cx);
  assert.equal(f.folds.signature(),saved,'Cold pointer/keyboard activation cannot change saved folds');
  for(let i=0;i<200&&!gate.release;i++){await Promise.resolve();if(i%20===19)f.render();}
  assert.ok(gate.release,`Saved folds must not prevent first reads (${coordinator}/${mixed}): ${JSON.stringify(calls)}`);
  tree=f.render();assert.match(words(tree).join(' '),/Loading/);
  assert.equal(find(tree,'task-repo-header-owner/repo'),undefined,'No fabricated/partial header beside cold Loading');
  assert.ok(p.loading||p.pullLoading||p.aggregate?.busy||f.timers.some(timer=>!timer.cancelled),'Loading has live work or a scheduled wake');
  gate.release();await f.drain();tree=f.render();await f.drain();tree=f.render();
  assert.equal(find(tree,'git-disclosure').attrs.disabled[0],false,'Disclosure enables after first publication');
  assert.equal(f.folds.signature(),saved,'Bootstrap never rewrites saved disclosure');
  assert.ok(find(tree,'task-repo-header-owner/repo'),'First load establishes a real nonempty header');
  assert.equal(Boolean(find(tree,'pr-owner/repo#1')||find(tree,'pr-1')),mixed,'Saved folds apply only after real facts exist');
  assert.doesNotMatch(words(tree).join(' '),/Loading/);
  calls.length=0;
  if(coordinator)p.aggregate.refresh(cx);else p.loadPulls('open',cx,true);
  await f.drain();
  if(!mixed)assert.equal(calls.length,0,'Initialized folded groups return to quiet read admission');
}
console.log('PASS saved all-collapsed/mixed ordinary+coordinator bootstrap, inert disclosure and real folded headers');

for(const coordinator of [true,false])for(const quiet of [true,false]) {
  const f=await fixture({collapsed:true,coordinator}),{p}=f;
  f.setFailure({code:1,stderr:quiet?'HTTP 502: Bad Gateway':'HTTP 401: Bad credentials'});
  for(let i=0;i<4;i++){f.render();await f.drain();}
  const tree=f.render(),loading=/Loading/.test(words(tree).join(' '));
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
  const f=await fixture({collapsed:true}),gate=f.hold(call=>call.repo==='owner/repo');f.render();
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  await Promise.all(f.tasks.filter(task=>task.done).map(()=>Promise.resolve()));
  // Model native cancellation: the Task is done but JS finally never resumed.
  for(const token of f.p.aggregate.pending.values())if(token.task)token.task.done=true;
  f.render();
  assert.equal(f.p.aggregate.busy,false);assert.equal(f.p.aggregate.waiting,false);
  assert.doesNotMatch(words(f.render()).join(' '),/Loading/);
  assert.match(words(f.render()).join(' '),/interrupted; refresh to retry/);
  gate.release();await f.drain();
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
