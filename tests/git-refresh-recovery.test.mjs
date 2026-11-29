import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';

for(const state of ['open','closed']) {
  const f=await fixture({coordinator:false}),{p,cx}=f;
  if(state==='closed')f.data.set(1,raw(1,'owner/repo','CLOSED'));
  p.view=state;
  const queryState=state==='open'?'[OPEN]':'[CLOSED,MERGED]';
  f.setFailure(call=>call.query.includes(`states:${queryState}`)?{code:1,stderr:'HTTP 401: Bad credentials'}:null);
  for(let i=0;i<4;i++){f.render();await f.drain();}
  assert.equal(p.pulls[state],null);assert.match(p.pullErrors[state],/sign in/i);
  const sibling=state==='open'?'closed':'open';p.setView(sibling,cx);f.setFailure(null);
  for(let i=0;i<4;i++){f.render();await f.drain();}
  p.requestRefresh(cx);await f.drain();f.render();await f.drain();
  assert.notEqual(p.pulls[sibling],null,'Manual Refresh settles the selected sibling normally');
  p.setView(state,cx);f.calls.length=0;await f.advance(70000);
  for(let i=0;i<4;i++){f.render();await f.drain();}
  assert.notEqual(p.pulls[state],null,`${state}: the sibling's manual supersession cannot strand a cold actionable retry`);
  assert.equal(p.pulls[state].length,1);assert.equal(p.pullErrors[state],null);assert.equal(p.repositoryOwner().pullRechecks[state],null);
  assert.equal(f.calls.filter(call=>call.query.includes(`states:${queryState}`)).length,1,'Recovery issues one real first page without another Refresh or event');
}
console.log('PASS failed cold Open/Closed retries survive successful manual Refresh in the sibling tab, in both directions');

for(const invalidation of ['generation','context']) {
  const f=await fixture({coordinator:false});
  f.setFailure(call=>call.query.includes('states:[OPEN]')?{code:1,stderr:'HTTP 401: Bad credentials'}:null);
  for(let i=0;i<4;i++){f.render();await f.drain();}
  assert.ok(f.p.repositoryOwner().pullRechecks.open);f.calls.length=0;f.setFailure(null);
  if(invalidation==='generation')f.setGeneration(1);else f.p.context='different-context';
  await f.advance(70000);
  assert.equal(f.calls.length,0,`${invalidation}: durable retry still rejects obsolete plugin generations and contexts`);
}
console.log('PASS durable tab retry keeps generation/context safety while ignoring only manual supersession');
