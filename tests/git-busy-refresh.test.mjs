import assert from 'node:assert/strict';
import {find} from './support/git-row.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';

for(const coordinator of [true,false]) {
  const f=await fixture({coordinator}),{p,cx,calls,data}=f;
  for(let i=0;i<4;i++){f.render();await f.drain();}p.headerHovered=true;calls.length=0;
  const gate=f.hold(call=>call.repo==='owner/repo'&&call.query.includes('title'));
  if(coordinator)f.event('owner/repo');else p.loadPulls('open',cx,true);
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  const refresh=find(f.render(),'git-refresh');
  assert.equal(refresh.attrs.disabled[0],false,'Busy Git Refresh stays enabled');assert.equal(refresh.attrs.opacity[0],1,'Revealed busy Git Refresh keeps normal contrast');
  for(let i=0;i<3;i++)refresh.attrs.on_click[0]({},cx);
  refresh.attrs.on_key_down[0]({key:'enter'},cx);
  assert.equal(calls.length,1,'Repeated busy clicks do not dispatch duplicate native reads');
  const feedback=find(f.render(),'git-refresh');assert.equal(feedback.attrs.disabled[0],true);
  assert.equal(feedback.kids.at(-1).attrs.spin[0],900,'Manual feedback uses the shared native rotation');
  data.set(1,{...raw(1),body:'- [x] task'});
  gate.release();const replacement=f.hold(call=>call.repo==='owner/repo'&&call.query.includes('title'));
  for(let i=0;i<300&&!replacement.release;i++){await Promise.resolve();if(i%30===29)f.render();}
  assert.ok(replacement.release,'The latest busy click starts a genuinely fresh replacement');
  const rows=()=>coordinator?p.aggregate.presentationRows('open'):p.repositoryPresentation().pulls.open;
  assert.equal(rows().find(pr=>pr.number===1).tasks.done,0,'Superseded completion cannot publish before the replacement');
  assert.equal(calls.filter(call=>call.repo==='owner/repo'&&call.query.includes('title')).length,2,'Four busy clicks retain exactly one replacement');
  replacement.release();await f.drain();f.render();await f.drain();
  assert.equal(rows().find(pr=>pr.number===1).tasks.done,1,'Fresh facts publish after replacement settles');
  await f.advance(600);
  assert.equal(find(f.render(),'git-refresh').attrs.disabled[0],false,'Shared timer releases manual feedback independently of work');
}
console.log('PASS normal-contrast busy Git Refresh, one fresh latest replacement, stale-result rejection and retained warm rows');

for(const coordinator of [true,false]) {
  const f=await fixture({coordinator}),{p,cx,calls}=f;
  for(let i=0;i<4;i++){f.render();await f.drain();}p.headerHovered=true;calls.length=0;
  const gate=f.hold(call=>call.repo==='owner/repo'&&call.query.includes('title'));
  if(coordinator)f.event('owner/repo');else p.loadPulls('open',cx,true);
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  find(f.render(),'git-refresh').attrs.on_click[0]({},cx);f.setShown(false);
  gate.release();await f.drain();f.render();assert.equal(calls.length,1,'Hidden replacement demand is discarded, not replayed');
}
console.log('PASS hidden ordinary/coordinator busy-refresh demand starts no follow-up reads');
for(const coordinator of [true,false])for(const fails of [false,true]) {
 const f=await fixture({coordinator}),{p,cx}=f;for(let i=0;i<4;i++){f.render();await f.drain();}
 const gate=!fails?f.hold(c=>c.repo==='owner/repo'&&c.query.includes('title')):null;
 if(fails)f.setFailure({code:1,timed_out:true,stderr:'GitHub command timed out'});
 p.headerHovered=false;
 const initial=find(f.render(),'git-refresh');assert.equal(initial.attrs.disabled[0],false);assert.equal(initial.attrs.opacity[0],0);
 const before=f.calls.length;initial.attrs.on_click[0]({},cx);assert.equal(f.calls.length,before,'Hidden pointer control is inert');assert.equal(p.refreshFeedback?.size??0,0);
 assert.ok(initial.attrs.focus,'Keyboard focus reveals Refresh without hovering');
 initial.attrs.on_key_down[0]({key:'space'},cx);
 for(let i=0;i<300;i++)await Promise.resolve();
 assert.equal(find(f.render(),'git-refresh').attrs.disabled[0],true);
 await f.advance(599,{settle:false});assert.equal(find(f.render(),'git-refresh').attrs.disabled[0],true);
 await f.advance(1,{settle:false});
 p.headerHovered=true;
 const ready=find(f.render(),'git-refresh');assert.equal(ready.attrs.disabled[0],false);assert.equal(ready.attrs.opacity[0],1);assert.equal(ready.kids.at(-1).attrs.spin,undefined);
 if(gate){assert.ok(gate.release);gate.release();}await f.drain();
}
console.log('PASS shared 600ms manual rotation/debounce ends even with an unresolved or failed read; background busy stays enabled');
