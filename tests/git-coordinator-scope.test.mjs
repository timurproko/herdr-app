import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,nodes,words} from './support/git-row.mjs';
import {PullScope,PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';

const choose=(f,id)=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);const menu=f.render();find(menu,`git-options-${id}`).attrs.on_click[0]({},f.cx);};
async function setup(){
  const f=await fixture({queryFaithful:true,paginate:true});
  for(let i=0;i<4;i++){f.render();await f.drain();}
  // Keep provider links fixed at #1 and other/repo#101. These extra PRs have
  // different authors and no task/worker membership in this verified home.
  for(let n=2;n<=16;n++)f.data.set(n,{...raw(n),author:{login:'unrelated'}});
  for(let n=201;n<=212;n++)f.data.set(n,{...raw(n,'owner/repo','MERGED'),closedAt:'2020-01-01T00:00:00Z',mergedAt:'2020-01-01T00:00:00Z'});
  return f;
}
{
  const f=await setup(),{p,cx,calls}=f;
  assert.equal(p.scopeChoice(),'tasks');assert.equal(p.aggregate.presentationRows('open').length,2);
  choose(f,'all');calls.length=0;await f.drain();f.render();await f.drain();
  assert.equal(p.scopeChoice(),'all');assert.equal(p.aggregate.mode,'all');
  assert.equal(new PullScope(f.folds.storage).value,'all','Only the choice survives recreation');
  assert.equal(p.aggregate.presentationRows('open').length,11,'Ten first-page repository rows plus the second repository');
  assert.equal(p.aggregate.sectionCount('owner/repo','open'),16,'Header count is repository-wide, not loaded rows or task count');
  assert.equal(p.aggregate.target(p.aggregate.entries.get('owner/repo#2').pr),null,'Unrelated PR has no invented worker');
  assert.equal(p.aggregate.entries.get('owner/repo#2').link.targets.length,0);
  assert.ok(calls.every(c=>['owner/repo','other/repo'].includes(c.repo)));
  assert.ok(calls.length<=4,`Cold All/Open costs at most two operations per represented repository: ${calls.length}`);
  assert.ok(calls.every(c=>!/pullRequests\(first:[^}]*states:\[CLOSED/.test(c.query)),'Hidden Closed never fetches');
  let tree=f.render();while(p.selectedTaskWindow.revealMore()){}tree=f.render();
  const more=find(tree,'git-page-more-owner/repo');assert.ok(more);assert.equal(words(more).join(''),'Load 10 more');
  calls.length=0;more.attrs.on_click[0]({},cx);await f.drain();f.render();
  assert.equal(p.aggregate.presentationRows('open').length,17);assert.ok(calls.length<=2);
  assert.ok(calls.some(c=>c.args.includes('after=10')),'Append uses cursor rather than redownloading first ten');
  assert.equal(p.aggregate.pageTail('owner/repo','open'),null);
  // Both scope choices use the shared check glyph, without a tooltip or any
  // extra explanatory text. The ordinary task view stays the default.
  find(f.render(),'git-options-popup').attrs.on_open_change[0](true,cx);tree=f.render();
  assert.ok(nodes(find(tree,'git-options-all')).some(n=>n.attrs.asset?.[0].endsWith('/check.svg')));
  assert.ok(!nodes(find(tree,'git-options-tasks')).some(n=>n.attrs.asset?.[0].endsWith('/check.svg')));
  assert.equal(words(find(tree,'git-options-tasks')).join(''),'Current scope');
  assert.equal(words(find(tree,'git-options-all')).join(''),'All scopes');
  assert.ok(words(find(tree,'git-options-menu')).includes('Show pull requests for'));
  assert.ok(nodes(find(tree,'git-options-tasks')).some(n=>n.attrs.asset?.[0].endsWith('/git-pull-request.svg')),'Task icon unchanged');
  assert.ok(nodes(find(tree,'git-options-all')).some(n=>n.attrs.asset?.[0].endsWith('/layers.svg')),'All icon unchanged');
  for(const id of ['tasks','all'])assert.equal(find(tree,`git-options-${id}`).attrs.tooltip,undefined);
  find(tree,'git-options-popup').attrs.on_open_change[0](false,cx);
  p.setView('closed',cx);f.render();await f.drain();f.render();
  assert.equal(p.aggregate.presentationRows('closed').length,10,'All includes old merged PRs, not 24-hour task history');
  assert.equal(p.aggregate.sectionCount('owner/repo','closed'),12);
  p.aggregate.rememberPresentation();
  const workerSeed=p.aggregate.presentations.repository(null,'owner/repo',()=>true);
  assert.equal(workerSeed.pulls.closed.length,10,'Compatible worker seed does not apply task-history expiry to All pages');
  assert.equal(workerSeed.counts.closed,12,'Qualified All totals remain repository totals when borrowed for worker entry');
  assert.equal(workerSeed.seed,true,'Borrowed presentation still grants no worker read or action authority');
  choose(f,'tasks');await f.drain();f.render();await f.drain();
  assert.equal(p.aggregate.mode,undefined);assert.equal(p.aggregate.presentationRows('closed').length,0);
  assert.equal(new PullScope(f.folds.storage).value,'tasks');
}
console.log('PASS task default, checked tooltip-free menu, unrelated-author All membership, full counts, ten-row cursors, hidden-tab isolation and old Closed history');
{
  const f=await setup(),{p,cx,calls}=f;choose(f,'all');await f.drain();f.render();
  const page=p.aggregate.pages.get('owner/repo').open,oldRows=p.aggregate.presentationRows('open').map(pr=>pr.key),cursor=page.cursor;
  f.setFailure(c=>c.args.includes('after=10')?{code:1,stderr:'HTTP 401 Bad credentials'}:null);
  p.aggregate.append('owner/repo',cx);await f.drain();f.render();
  assert.deepEqual(p.aggregate.presentationRows('open').map(pr=>pr.key),oldRows);assert.equal(page.cursor,cursor);assert.ok(page.error);
  f.setFailure(null);p.aggregate.append('owner/repo',cx);await f.drain();f.render();assert.equal(p.aggregate.presentationRows('open').length,17);
  f.fold('owner/repo');calls.length=0;p.requestRefresh(cx);await f.drain();f.render();await f.drain();
  assert.ok(calls.every(c=>c.repo!=='owner/repo'),'Folded All repository does no manual group/count reads');
  choose(f,'tasks');await f.drain();f.render();calls.length=0;choose(f,'all');await f.drain();f.render();
  assert.ok(calls.every(c=>c.repo!=='owner/repo'),'Scope switching cannot re-bootstrap an initialized folded group');
  f.fold('owner/repo');await f.drain();f.render();assert.ok(calls.some(c=>c.repo==='owner/repo'),'Expanding loads promptly');
  calls.length=0;const gate=f.hold(c=>c.repo==='owner/repo'&&c.query.includes('title'));
  p.aggregate.invalidate('owner/repo');p.aggregate.pump(cx);for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  const retired=p.aggregate;choose(f,'tasks');gate.release();await f.drain();f.render();
  assert.notEqual(p.aggregate,retired);assert.equal(p.aggregate.presentationRows('open').length,2,'Retired All page cannot populate task scope');
  choose(f,'all');await f.drain();f.render();calls.length=0;f.setShown(false);p.aggregate.invalidate();p.aggregate.pump(cx);await f.drain();assert.equal(calls.length,0);
}
console.log('PASS append failure retention/retry, manual fold quieting, scope-switch quieting, prompt expansion, held stale page rejection and hidden admission');
{
  // A plain shell (no agent app) is the only ordinary source without scope rows.
  const f=await fixture({coordinator:false});f.place.app=null;for(let i=0;i<4;i++){f.render();await f.drain();}
  find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);const tree=f.render();
  assert.equal(find(tree,'git-options-all'),undefined);assert.equal(find(tree,'git-options-tasks'),undefined);
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  for(const value of [null,'{broken',JSON.stringify({version:9,scope:'all'})]){if(value)store.set(PULL_SCOPE_KEY,value);else store.clear();assert.equal(new PullScope(storage).value,'tasks');assert.equal(storage.getItem(PULL_SCOPE_KEY),value);}
}
console.log('PASS plain-shell menus omit scope and absent/invalid/unsupported local memory defaults without writes');
{
  const f=await fixture({queryFaithful:true,paginate:true});f.p.view='closed';
  f.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope:'all'}));
  for(let n=201;n<=212;n++)f.data.set(n,raw(n,'owner/repo','MERGED'));
  for(let i=0;i<4;i++){f.render();await f.drain();}
  assert.equal(f.p.aggregate.presentationRows('closed').length,10);
  assert.ok(f.calls.length<=6,`Cold All/Closed uses at most three operations per repository: ${f.calls.length}`);
  assert.ok(f.calls.some(c=>c.query.includes('pr201:pullRequest'))&&f.calls.some(c=>c.query.includes('contexts(')),'Cold Closed really hydrates metadata and checks');
  f.context.links=f.context.links.filter(link=>!link.url.includes('/owner/repo/'));f.render();await f.drain();f.render();
  assert.equal(f.p.aggregate.repositories().includes('owner/repo'),false,'Authoritative source removal drops All repository eligibility');
  assert.equal(f.p.aggregate.presentationRows('closed').length,0);
}
{
  let active=0,max=0;
  const f=await fixture({queryFaithful:true,paginate:true,admit:async fn=>{active++;max=Math.max(max,active);try{await Promise.resolve();return await fn();}finally{active--;}}});
  f.data.clear();f.context.links=[];
  for(let n=1;n<=5;n++){const pr=raw(n,`owner/r${n}`);f.data.set(n,pr);f.context.links.push({url:pr.url,terminal:`t${n}`});}
  f.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope:'all'}));
  for(let i=0;i<4;i++){f.render();await f.drain();}
  assert.equal(f.p.aggregate.presentationRows('open').length,5);assert.ok(max<=3,`At most three repository reads active, measured ${max}`);
  assert.ok(f.calls.length<=10);f.calls.length=0;
  const oldGeneration=f.p.aggregate.presentationGeneration;f.setGeneration(1);f.render();await f.drain();
  assert.notEqual(f.p.aggregate.presentationGeneration,oldGeneration,'Provider/enable generations retire cached presentation');
  const prior=f.p.aggregate;
  f.setEnabled(false);f.render();await f.drain();assert.equal(prior.entries.size,0,'Disable clears inventory, not the scope choice');
  assert.equal(new PullScope(f.folds.storage).value,'all');
}
console.log('PASS cold Closed three-operation bound, cross-filter repository universe, source removal, three-request concurrency and generation/disable isolation');
{
  const f=await setup(),{p,cx,calls}=f;choose(f,'all');await f.drain();f.render();calls.length=0;
  const gate=f.hold(c=>c.repo==='owner/repo'&&c.query.includes('title'));
  p.aggregate.invalidate('owner/repo');p.aggregate.pump(cx);for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  p.requestRefresh(cx);p.requestRefresh(cx);
  f.data.set(2,{...raw(2),body:'- [x] fresh checklist'});gate.release();await f.drain();f.render();
  assert.equal(calls.filter(c=>c.repo==='owner/repo'&&c.query.includes('pullRequests(first:')).length,2,'Busy manual demand retains exactly one fresh same-repository replacement');
  assert.equal(p.aggregate.entries.get('owner/repo#2').pr.tasks.done,1);
  f.setFailure({code:1,stderr:'HTTP 502 Bad Gateway'});p.aggregate.invalidate('owner/repo');p.aggregate.pump(cx);await f.drain();f.render();
  const page=p.aggregate.pages.get('owner/repo').open;assert.ok(page.deferred?.retryAt);assert.equal(p.aggregate.presentationRows('open').length,11);
  const deadline=page.deferred.retryAt;f.setFailure(null);f.data.set(2,{...raw(2),body:'- [x] recovered\n- [x] second'});
  await f.advance(Math.max(1,deadline-Date.now()+70000));for(let i=0;i<3;i++){f.render();await f.drain();}
  assert.equal(p.aggregate.entries.get('owner/repo#2').pr.tasks.total,2,'All uses shared quiet automatic recovery, not another poller');
}
{
  const f=await fixture({collapsed:true,paginate:true,queryFaithful:true}),{p,cx}=f;
  const gate=f.hold(c=>c.query.includes('title'));f.render();for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  choose(f,'all');gate.release();await f.drain();for(let i=0;i<3;i++){f.render();await f.drain();}
  assert.ok(p.aggregate.pages.get('owner/repo').initialized,'Switching from cold unresolved tasks does not falsely seed initialized All pages');
  assert.equal(p.aggregate.sectionCount('owner/repo','open'),1);assert.equal(f.folds.collapsed,true);
}
console.log('PASS All busy replacement, real fresh checks, quiet recovery and cold scope-switch bootstrap');
{
  const f=await setup(),{p,cx,calls}=f;choose(f,'all');await f.drain();f.render();calls.length=0;
  const gate=f.hold(c=>c.repo==='owner/repo'&&c.query.includes('title'));
  p.aggregate.invalidate('owner/repo');p.aggregate.pump(cx);for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  f.context.links=f.context.links.filter(link=>!link.url.includes('/owner/repo/'));gate.release();await f.drain();f.render();
  assert.equal(calls.filter(c=>c.repo==='owner/repo').length,1,'Removed repository starts no post-metadata check or retry before the next render');
  assert.equal(p.aggregate.repositories().includes('owner/repo'),false);
}
console.log('PASS fresh provider membership gates follow-up reads even before another render');
