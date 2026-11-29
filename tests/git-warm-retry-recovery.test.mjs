import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,words} from './support/git-row.mjs';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';
const tick=async()=>{for(let i=0;i<400;i++)await Promise.resolve();};
for(const coordinator of [true,false]) {
 const reservations=new Map(),admit=createExecAdmission({read:k=>reservations.get(k),write:(k,v)=>reservations.set(k,structuredClone(v)),sleep:async()=>{}});
 const f=await fixture({coordinator,queryFaithful:true,admit}),{p,cx,data,calls}=f;
 for(let i=0;i<4;i++){f.render();await f.drain();}
 const rows=()=>coordinator?p.aggregate.presentationRows('open'):p.repositoryPresentation().pulls.open;
 const notice=()=>coordinator?p.aggregate.readNotice('owner/repo','open'):p.outageNotice();
 f.setFailure({code:1,timed_out:true,stderr:'GitHub command timed out'});
 if(coordinator)f.event('owner/repo');else p.loadPulls('open',cx,true);
 await f.drain();await f.advance(300001);f.render();await f.drain();
 assert.match(notice(),/Retrying/);assert.equal(rows().find(pr=>pr.number===1).tasks.done,0);
 const wake=coordinator?p.aggregate.readWake:p.readWake;assert.ok(wake,'Retrying has an actual scheduled wake');
 // The next timeout retry is dispatched, then the native owner is abandoned:
 // its JS finally and promise never resume while GitHub becomes healthy.
 const gate=f.hold(call=>call.repo==='owner/repo');f.setFailure(null);
 await f.advance(70000,{settle:false});await tick();assert.ok(gate.release);
 const old=coordinator?p.aggregate.pending.get('owner/repo#1'):p.pullRequest;
 assert.ok(old?.task);old.task.done=true;
 const readLeases=p.aggregate?f.facts.gitReads(f.transport):null;
 data.set(1,{...raw(1),body:'- [x] task\n- [x] second'});calls.length=0;
 f.render();await tick();
 assert.ok(reservations.get(EXEC_LEDGER).active.length>=1,'Abandonment does not release dispatched native capacity');
 // Do not drain the abandoned native promise: allow only the new lifecycle work.
 await f.advance(70000,{settle:false});for(let i=0;i<4;i++){f.render();await tick();}
 assert.ok(calls.some(call=>call.repo==='owner/repo'&&call.query.includes('title')),'Warm abandoned work recovers automatically without a click');
 assert.equal(rows().find(pr=>pr.number===1).tasks.total,2,'Fresh changed checklist is published');
 assert.equal(notice(),null,'First successful replacement clears the applicable outage');
 const tree=f.render(),button=find(tree,'git-refresh');
 assert.equal(button.attrs.disabled[0],false,'Refresh is usable without header hover');
 assert.equal(find(tree,'git-actions').attrs.opacity?.[0]??1,1,'Refresh is visible without header hover');
 const before=calls.length;button.attrs.on_key_down[0]({key:'enter'},cx);await tick();f.render();await tick();
 assert.ok(calls.length>before,'Header Refresh forces a real read after recovery');
 gate.release();await f.drain();assert.equal(rows().find(pr=>pr.number===1).tasks.total,2,'Late abandoned reply cannot replace fresh facts');
 assert.equal(reservations.get(EXEC_LEDGER).active.length,0);
 assert.ok(!readLeases||readLeases.pending.size===0);
}
for(const [coordinator,state] of [[true,'open'],[false,'open'],[false,'closed']])for(const failedPhase of ['initial','checks-detail']) {
 const f=await fixture({coordinator,queryFaithful:true}),{p,cx,calls,data}=f;
 p.view=state;if(state==='closed')data.set(1,raw(1,'owner/repo','MERGED'));
 for(let i=0;i<4;i++){f.render();await f.drain();}
 f.setFailure(call=>failedPhase==='initial'||call.query.includes('contexts(')?{code:1,stderr:'HTTP 502 Bad Gateway'}:null);
 if(coordinator)f.event('owner/repo');else p.loadPulls(state,cx,true);
 await f.drain();await f.advance(300001);f.render();await f.drain();
 f.setFailure(null);data.set(1,{...raw(1,'owner/repo',state==='closed'?'MERGED':'OPEN'),body:'- [x] manual recovery'});calls.length=0;
 find(f.render(),'git-refresh').attrs.on_click[0]({},cx);await f.drain();f.render();await f.drain();
 assert.ok(calls.some(c=>c.repo==='owner/repo'&&c.query.includes('title')),'Manual Refresh bypasses transient cooldown for a real fresh read');
 assert.ok(calls.some(c=>c.repo==='owner/repo'&&c.query.includes('contexts(')),'Successful manual refresh completes its required dependent checks read');
 if(state==='closed')assert.ok(calls.some(c=>c.query.includes('pullRequests(first:')) && calls.some(c=>c.query.includes('pr1:pullRequest')),'Closed refresh completes list → target → checks');
 assert.equal((coordinator?p.aggregate.presentationRows(state):p.repositoryPresentation().pulls[state]).find(pr=>pr.number===1).tasks.done,1);
 assert.equal(coordinator?p.aggregate.readNotice('owner/repo',state):p.outageNotice(),null,'Successful multi-request refresh clears Retrying before cooldown expiry');
}
console.log('PASS warm timeout/outage → abandoned retry → automatic healthy publication, retained native leases and visible real-read Refresh including cooldown bypass');
