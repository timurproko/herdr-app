// Review regressions: production publication, stage reads and safety scheduler.
import assert from 'node:assert/strict';
import {setup,settle,spin,repos} from './git-coordinator-upgrade.test.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {words,find} from './support/git-row.mjs';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';
const text=f=>words(f.render()).join(' ');
for(const scope of ['tasks','all']){
 const f=await setup({scope}),gate=f.hold(c=>c.repo===repos[1]);f.p.syncChecksFallback=()=>{};
 f.setFailure(c=>c.repo===repos[1]?{code:1,stderr:'HTTP 429 secondary rate limit exceeded',headers:{'retry-after':'1200'}}:null);
 f.render();if(scope==='tasks')f.p.aggregate.returning=true; // Interrupted cold snapshot reconciliation has the same publication rule.
 await spin();assert.ok(gate.release);gate.release();await f.drain();await settle(f);
 const a=f.p.aggregate;assert.equal(a.presentationRows('open').length,3,'Successful siblings publish while failed repository retains retry demand');
 assert.equal(a.dirty,true);assert.equal(a.publicationPending,false);assert.equal(a.counts().open,null,'Partial inventory never becomes complete totals');
 assert.match(text(f),/rate limit/);assert.doesNotMatch(text(f),/Loading|Refreshing…|No open pull requests/);
 for(const repo of repos.filter(r=>r!==repos[1]))assert.ok(find(f.render(),`task-repo-header-${repo}`));
 const count=f.calls.length;await f.advance(60001);await settle(f);assert.equal(f.calls.length,count);assert.equal(a.presentationRows('open').length,3);
 f.setFailure(null);await f.advance(1200000);await settle(f);assert.equal(a.presentationRows('open').length,4);assert.doesNotMatch(text(f),/rate limit/);
}
console.log('PASS mixed success/rate publication in both coordinator scopes without fabricated totals or early retry');
for(const siblings of [false,true]){
 const f=await setup();f.context.links=f.context.links.filter(l=>siblings||l.url.includes('/.xrbuild/')).map(l=>l.url.includes('/.xrbuild/')?{...l,terminal:null,historical:true}:l);
 const gate=f.hold(c=>c.repo===repos[0]);f.render();await spin();assert.ok(gate.release);
 await f.advance(60001,{settle:false});await spin();
 assert.equal(f.p.aggregateCold(),false);assert.match(text(f),/interrupted; refresh to retry/);assert.doesNotMatch(text(f),/No open pull requests|Loading|Refreshing…/);
 assert.equal(f.p.aggregate.presentationRows('open').length,siblings?3:0);
 for(const view of ['closed','open']){f.p.setView(view,f.cx);await spin();assert.match(text(f),/interrupted/);assert.doesNotMatch(text(f),/No .* pull requests/);}
 await f.advance(10001,{settle:false});await spin();assert.equal(f.p.aggregate.presentationRows('open').length,siblings?4:1);assert.doesNotMatch(text(f),/interrupted/);
 gate.release();await f.drain();
}
console.log('PASS unknown historical-only Open timeout remains failure feedback through tab switches, sibling success and recovery');
for(const scope of ['tasks','all']){
 const reservations=new Map(),admit=createExecAdmission({read:k=>reservations.get(k),write:(k,v)=>reservations.set(k,structuredClone(v)),sleep:async()=>{}});
 const f=await setup({scope,admit});f.context.links=f.context.links.filter(l=>l.url.includes('/.xrbuild/'));await settle(f);
 const gate=f.hold(()=>true);await f.advance(45001,{settle:false});await spin();assert.ok(gate.release,'Automatic safety read starts');
 const a=f.p.aggregate,scheduler=f.p.checksFallback,old=f.p.fallbackRequest,oldJob=scheduler.jobs.get(repos[0]);assert.equal(oldJob.running,true);
 assert.equal(reservations.get(EXEC_LEDGER).active.length,1);
 await f.advance(60001,{settle:false});await spin();
 assert.equal(old.retired,true);assert.equal(a.busy,false);assert.equal(f.p.fallbackRequest,null);assert.equal(oldJob.running,false);
 assert.equal(reservations.get(EXEC_LEDGER).active.length,1,'Retirement keeps native work reserved');assert.match(text(f),/interrupted/);
 const replacement=f.hold(()=>true);await f.advance(10001,{settle:false});await spin();assert.ok(replacement.release,'Scheduler retries without Refresh or navigation');
 const current=f.p.fallbackRequest;assert.notEqual(current,old);assert.equal(oldJob.running,true);assert.equal(reservations.get(EXEC_LEDGER).active.length,2);
 gate.release();await spin();assert.equal(f.p.fallbackRequest,current,'Late old cleanup cannot clear replacement request');assert.equal(oldJob.running,true);
 replacement.release();await f.drain();await settle(f);assert.equal(scheduler.jobs.get(repos[0]).running,false);assert.equal(f.p.fallbackRequest,null);
 assert.equal(reservations.get(EXEC_LEDGER).active.length,0);assert.doesNotMatch(text(f),/interrupted|Loading|Refreshing…/);
 const count=f.calls.length;await f.advance(45001);await settle(f);assert.ok(f.calls.length>count,'Normal automatic CI safety cadence resumes');
}
console.log('PASS expired safety request and scheduler leases retire together, retry automatically and preserve native/late-reply accounting in both scopes');
for(const scope of ['tasks','all']){
 const f=await setup({scope});f.context.links=f.context.links.filter(l=>l.url.includes('/.xrbuild/'));await settle(f);
 const gate=f.hold(()=>true);await f.advance(45001,{settle:false});await spin();const request=f.p.fallbackRequest;assert.ok(gate.release);
 f.setShown(false);f.render();await spin();assert.equal(request.retired,true);assert.equal(f.p.fallbackRequest,null,'Hidden safety demand releases the panel request without waiting for native settlement');
 assert.ok(!f.p.aggregate.entries.get(repos[0]+'#1').checksFailure,'Withdrawal is not a read failure');gate.release();await f.drain();
}
console.log('PASS safety withdrawal also retires request ownership without publishing an obsolete failure');
for(const view of ['closed','open']){
 let f,slow=view==='closed';
 f=await fixture({queryFaithful:true,paginate:true,admit:async(read,_argv,options)=>{assert.equal(options.onProgress,undefined,'Logical progress hooks never reach native exec');if(slow)await f.advance(21000,{settle:false});return read();}});
 f.p.syncChecksFallback=()=>{};f.folds.storage.setItem('custom.git.coordinator.scope',JSON.stringify({version:1,scope:'all'}));
 f.data.clear();for(let i=1;i<=(view==='closed'?10:30);i++)f.data.set(i,raw(i,'owner/repo',view==='closed'?'MERGED':'OPEN'));f.links();f.p.view=view;
 f.render();await f.drain();await settle(f);const a=f.p.aggregate;
 if(view==='open'){
  for(let i=0;i<2;i++){a.append('owner/repo',f.cx);await f.drain();await settle(f);}
  assert.equal(a.pages.get('owner/repo').open.depth,3);f.data.get(1).title='Fresh healthy slow title';slow=true;f.event('owner/repo');await f.drain();await settle(f);
  assert.equal(a.entries.get('owner/repo#1').pr.title,'Fresh healthy slow title');
 }
 assert.equal(a.presentationRows(view).length,view==='closed'?10:30);assert.equal(a.pages.get('owner/repo')[view].error,null);assert.doesNotMatch(text(f),/interrupted|Loading|Refreshing…/);
 const calls=f.calls.length;await f.advance(10001);await settle(f);assert.equal(f.calls.length,calls,'Healthy slow operation does not enter a retry loop');
}
console.log('PASS 21-second successful Closed list/target/detail and retained depth-three Open refresh exceed a minute without losing progress');
for(const scope of ['tasks','all']){
 const f=await setup({scope});await settle(f);f.setFailure({code:1,stderr:'HTTP 429 secondary rate limit exceeded',headers:{'retry-after':'1200'}});
 const a=f.p.aggregate,rows=a.presentationRows('open').filter(pr=>pr.repo===repos[0]);
 await f.p.readPendingChecks({name:repos[0],rows},f.cx,()=>true);assert.equal(a.entries.get(repos[0]+'#1').checksDeferred.kind,'rate');
 assert.match(a.readNotice(repos[0],'open'),/rate limit/);assert.match(text(f),/rate limit/);assert.equal(a.presentationRows('open').length,4);assert.doesNotMatch(text(f),/Loading|Refreshing…/);
}
console.log('PASS All and tasks both project rate-refused safety reads while retaining rows');
{
 const f=await setup(),policy=new f.facts.GitReads();let finish,alive=true,old=0,current=0;
 const first=policy.read('stage',repos[0],{current:()=>alive,onProgress:()=>old++},()=>new Promise(resolve=>finish=resolve));
 const second=policy.read('stage',repos[0],{current:()=>true,onProgress:()=>current++},()=>assert.fail('Coalesced stage must not dispatch twice'));
 alive=false;finish({code:0,stdout:'{}'});await Promise.all([first,second]);assert.equal(old,0);assert.equal(current,1);
 await assert.rejects(policy.read('refusal',repos[0],{onProgress:()=>current++},async()=>({code:1,stderr:'HTTP 429 secondary rate limit'})),e=>e.kind==='rate');assert.equal(current,1,'Refusals do not count as stage progress');
}
console.log('PASS shared stage progress reaches only surviving consumers and never counts a refusal');
