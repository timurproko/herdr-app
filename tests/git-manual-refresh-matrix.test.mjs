import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find} from './support/git-row.mjs';
let cases=0;
for(const [coordinator,state] of [[false,'open'],[false,'closed'],[true,'open']])for(const origin of ['list','target','checks-detail','association','counts']) {
 const f=await fixture({coordinator,queryFaithful:true}),{p,cx,data,calls,facts}=f;
 p.view=state;if(state==='closed')data.set(1,raw(1,'owner/repo','MERGED'));
 for(let i=0;i<4;i++){f.render();await f.drain();}
 await f.advance(300001);f.render();await f.drain();
 const reader=facts.gitReads(f.transport),repository='owner/repo';
 const args={list:facts.pullListArgs(state,repository),target:facts.targetPullArgs([1],repository),
  'checks-detail':facts.pendingChecksArgs([1],repository),association:facts.REPO_ARGS,counts:facts.countArgs(repository)}[origin];
 // Seed a transport-classified failure from each operation kind, including
 // operations not needed by every projection (coordinator counts are derived,
 // for example). The real controller must still recover that routed scope.
 const error=reader.defer({code:1,stderr:'HTTP 502 Bad Gateway'},args,repository,{cwd:'/repo',on:null});
 error.since=reader.now()-300001;
 if(coordinator)p.aggregate.entries.get('owner/repo#1').deferred=error;
 else p.pullDeferrals[state]=error;
 assert.match(coordinator?p.aggregate.readNotice(repository,state):p.outageNotice(),/Retrying/);
 data.set(1,{...raw(1,repository,state==='closed'?'MERGED':'OPEN'),body:'- [x] matrix recovery'});calls.length=0;
 const before=reader.now(),deadline=error.retryAt;
 find(f.render(),'git-refresh').attrs.on_click[0]({},cx);
 for(let i=0;i<5;i++){await f.drain();f.render();}
 const row=(coordinator?p.aggregate.presentationRows(state):p.repositoryPresentation().pulls[state]).find(pr=>pr.number===1);
 assert.equal(row.tasks.done,1,`${coordinator}/${state}/${origin}: changed facts publish`);
 assert.ok(calls.some(c=>c.repo===repository&&c.query.includes('contexts(')),'Real checks-detail dependency completes');
 assert.ok(calls.filter(c=>c.repo===repository).length>=2,'Manual refresh is a multi-request controller operation');
 assert.equal(reader.now(),before);assert.ok(before<deadline,'Recovery does not wait for automatic cooldown expiry');
 assert.equal(reader.cooldowns.has(reader.failureScope(repository,{cwd:'/repo',on:null})),false,'Complete manual refresh retires covered backoff');
 assert.equal(coordinator?p.aggregate.readNotice(repository,state):p.outageNotice(),null);
 cases++;
}
for(const origin of ['association','counts']) {
 let failed=false,footerCalls=0;
 const f=await fixture({coordinator:false,queryFaithful:true,pageCounts:false,host:{hc:async()=>{
  footerCalls++;return origin==='association'&&failed?{code:1,timed_out:true}: {code:0,stdout:JSON.stringify({how:'screen',complete:true,text:'Fable 5.2 · 166.0k/200.0k 83% · $4.6684\n⏵⏵ auto mode on (shift+tab to cycle) · PR #1'})};
 }}}),{p,cx,data,calls}=f;f.place.app='claude-code';
 for(let i=0;i<4;i++){f.render();await f.drain();}
 failed=true;f.setFailure(call=>origin==='counts'&&!call.query.includes('pullRequests(first:')&&call.query.includes('totalCount')?{code:1,stderr:'HTTP 502 Bad Gateway'}:null);
 if(origin==='association')p.syncAgent(cx,true);else p.loadPulls('open',cx,true);
 await f.drain();await f.advance(300001);f.render();await f.drain();
 failed=false;f.setFailure(null);data.set(1,{...raw(1),body:'- [x] association/count recovery'});calls.length=0;const before=footerCalls;
 find(f.render(),'git-refresh').attrs.on_click[0]({},cx);
 for(let i=0;i<5;i++){await f.drain();f.render();}
 assert.equal(p.repositoryPresentation().pulls.open.find(pr=>pr.number===1).tasks.done,1);
 assert.equal(p.agentPull,1);assert.ok(footerCalls>before,'Manual refresh really re-reads the selected terminal footer');
 assert.ok(calls.some(c=>!c.query.includes('pullRequests(first:')&&c.query.includes('totalCount')),'Fallback counts are a real dependent request, not a fixture-supplied page value');
 assert.equal(p.manualRead,null,'All association/page/target/count work settles the one manual scope');
 cases++;
}
// Local detached-HEAD resolution must finish before the held network prefix.
// Coordinator intentionally has no production directory probe: exercise the
// same scoped local contract there without introducing one into its owner.
for(const coordinator of [false,true])for(const origin of ['list','checks-detail']) {
 const f=await fixture({coordinator,queryFaithful:true,branchResult:{code:1,stdout:''}}),{p,cx,data,calls,facts}=f;
 for(let i=0;i<4;i++){f.render();await f.drain();}
 await f.advance(300001);f.render();await f.drain();
 const reader=facts.gitReads(f.transport),repository='owner/repo';
 const args=origin==='list'?facts.pullListArgs('open',repository):facts.pendingChecksArgs([1],repository);
 const error=reader.defer({code:1,stderr:'HTTP 502 Bad Gateway'},args,repository,{cwd:'/repo',on:null});error.since=reader.now()-300001;
 if(coordinator)p.aggregate.entries.get('owner/repo#1').deferred=error;else p.pullDeferrals.open=error;
 data.set(1,{...raw(1),body:'- [x] detached recovery'});calls.length=0;
 const gate=f.hold(call=>call.repo===repository&&(coordinator?call.query.includes('pr1:'):call.query.includes('pullRequests(first:')));
 const before=reader.now();find(f.render(),'git-refresh').attrs.on_click[0]({},cx);
 for(let i=0;i<400&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release,'Hold the actual list/target prefix');
 const manual=coordinator?p.aggregate.manualRead:p.manualRead;assert.ok(manual);
 if(coordinator)await facts.localRead(f.transport,'branch',{cwd:'/repo',on:null,manual,current:()=>p.aggregate.manualRead===manual},active=>
  f.transport('git',['symbolic-ref','--quiet','--short','HEAD'],{cwd:'/repo',on:null,read:true,current:active}));
 else {
  for(let i=0;i<400&&p.loading;i++)await Promise.resolve();
  assert.equal(p.loading,false,'Real local root/branch lookup settles before list release');
  assert.equal(p.branch,null,'Exit 1 means detached HEAD, not a repository error');assert.equal(p.error,null);
 }
 assert.notEqual(manual.recovery.failed,true,'A local result cannot poison GitHub recovery');
 gate.release();for(let i=0;i<5;i++){await f.drain();f.render();}
 const row=(coordinator?p.aggregate.presentationRows('open'):p.repositoryPresentation().pulls.open).find(pr=>pr.number===1);
 assert.equal(row.tasks.done,1,`${coordinator}/${origin}: detached ordering publishes fresh facts`);
 assert.ok(calls.some(call=>call.repo===repository&&call.query.includes('contexts(')),'Later checks dependency actually dispatches');
 assert.equal(reader.now(),before);assert.ok(before<error.retryAt,'No cooldown expiry needed');
 assert.equal(reader.cooldowns.has(reader.failureScope(repository,{cwd:'/repo',on:null})),false);
 assert.equal(coordinator?p.aggregate.readNotice(repository,'open'):p.outageNotice(),null);cases++;
}
console.log(`PASS ${cases} query-faithful controller recovery cases: ordinary Open/Closed and coordinator across five origin kinds, actual footer/count failures and detached-HEAD-before-network ordering; dependent reads, fresh publication and scoped retirement before expiry`);
