import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,words} from './support/git-row.mjs';
import {PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';
const settle=async f=>{for(let i=0;i<4;i++){f.render();await f.drain();}};
const chooseAll=async f=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);find(f.render(),'git-options-all').attrs.on_click[0]({},f.cx);await settle(f);};
const menu=async(f,id)=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);find(f.render(),`git-options-${id}`).attrs.on_click[0]({},f.cx);await settle(f);};
const REPOS=['owner/repo','other/repo'];
const stateOf=pr=>pr.state==='OPEN'?'open':'closed';
// The rule every All path must keep: a repository with PRs in the selected tab is
// visible as a header or rows; an empty message only when that tab is known empty.
const visible=(f,where)=>{
  const tree=f.render(),view=f.p.view,text=words(tree).join(' ');
  const truth=new Map(REPOS.map(repo=>[repo,[...f.data.values()].filter(pr=>pr.url.includes(`/${repo}/`)&&stateOf(pr)===view).length]));
  for(const [repo,count]of truth)if(count>0)assert.ok(find(tree,`task-repo-header-${repo}`)||[...f.data.values()].some(pr=>pr.url.includes(`/${repo}/`)&&find(tree,`pr-${repo}#${pr.number}`)),`${where}: ${repo} with ${count} ${view} PR(s) is visible`);
  const empty=text.includes(`No ${view} pull requests`);
  assert.equal(empty,[...truth.values()].every(count=>count===0),`${where}: empty message only when ${view} is known empty`);
};
const step=async(f,where,action)=>{await action();await settle(f);visible(f,where);};
const walk=async(f,label,steps)=>{for(const [name,action]of steps)await step(f,`${label} / ${name}`,action);};
const tests=[
  ['hidden-tab webhook demand survives until tab entry',async()=>{
    const f=await fixture({queryFaithful:true,paginate:true});await settle(f);await chooseAll(f);
    f.p.setView('closed',f.cx);await settle(f);f.calls.length=0;
    f.data.set(2,raw(2));f.event('owner/repo');await settle(f);
    assert.equal(f.p.aggregate.pages.get('owner/repo').open.count,2);
    assert.ok(f.calls.every(c=>!/pullRequests\(first:[^}]*states:\[OPEN/.test(c.query)),'Invalidation never fetches the hidden Open page');
    assert.equal(f.p.aggregate.pages.get('owner/repo').open.dirty,true,'Hidden page retains invalidation demand');
    f.calls.length=0;f.p.setView('open',f.cx);await settle(f);
    assert.ok(f.calls.some(c=>c.repo==='owner/repo'&&/pullRequests\(first:[^}]*states:\[OPEN/.test(c.query)),'Returning reads the dirty Open page');
    assert.deepEqual(Array.from(f.p.aggregate.presentationRows('open').filter(pr=>pr.repo==='owner/repo'),pr=>pr.number),[1,2]);
    assert.equal(f.p.aggregate.sectionCount('owner/repo','open'),2);
  }],
  ['saved All folds keep an unread positive Closed section usable',async()=>{
    const f=await fixture({collapsed:true,queryFaithful:true,paginate:true});
    f.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope:'all'}));
    f.data.set(2,raw(2,'owner/repo','MERGED'));await settle(f);
    assert.ok(f.p.aggregate.pages.get('owner/repo').initialized);
    const saved=f.folds.signature();f.calls.length=0;f.p.setView('closed',f.cx);await settle(f);
    let tree=f.render();assert.equal(f.p.aggregate.sectionCount('owner/repo','closed'),1);
    assert.ok(find(tree,'task-repo-header-owner/repo'),'Authoritative positive Closed total supplies the folded header');
    assert.equal(words(find(tree,'task-repo-count-owner/repo')).join(''),'1');
    assert.equal(find(tree,'task-repo-header-other/repo'),undefined,'A zero Closed total gets no header');
    assert.equal(find(tree,'git-task-waiting'),undefined);assert.equal(find(tree,'git-task-empty'),undefined);
    assert.equal(find(tree,'pr-owner/repo#2'),undefined,'No invented PR or placeholder is needed');
    assert.equal(f.p.aggregate.pages.get('owner/repo').closed.keys,null);assert.equal(f.calls.length,0,'Unread folded tab stays quiet');
    f.context.stale=true;await settle(f);tree=f.render();
    assert.ok(find(tree,'task-repo-header-owner/repo'),'Same-scope verification uncertainty retains the shown folded header');
    assert.equal(find(tree,'git-task-waiting'),undefined,'A previously shown folded header does not become cold Loading');
    f.context.stale=false;await settle(f);
    f.p.requestRefresh(f.cx);await settle(f);tree=f.render();
    assert.ok(find(tree,'task-repo-header-owner/repo'),'Manual Refresh preserves the usable folded header');
    assert.equal(f.calls.length,0);assert.equal(f.folds.signature(),saved,'Refresh preserves individual exceptions and default');
    find(tree,'task-repo-header-owner/repo').attrs.on_click[0]({},f.cx);
    tree=f.render();assert.ok(find(tree,'git-task-waiting'),'First expanded Closed read uses Loading, not a false empty tab');
    await settle(f);tree=f.render();assert.ok(find(tree,'pr-owner/repo#2'),'Individual expansion loads Closed promptly');
    assert.ok(f.calls.length>0&&f.calls.every(c=>c.repo==='owner/repo'));
    assert.equal(f.folds.has('other/repo'),true,'Expansion leaves the other saved fold intact');
  }],
  ['refresh publication follows the new GitHub page order',async()=>{
    const f=await fixture({queryFaithful:true,paginate:true});await settle(f);await chooseAll(f);
    const previous=[...f.data];f.data.clear();f.data.set(2,raw(2));for(const [key,value]of previous)f.data.set(key,value);
    f.event('owner/repo');await settle(f);
    assert.deepEqual(Array.from(f.p.aggregate.pages.get('owner/repo').open.keys),['owner/repo#2','owner/repo#1']);
    assert.deepEqual(Array.from(f.p.aggregate.presentationRows('open').filter(pr=>pr.repo==='owner/repo'),pr=>pr.number),[2,1],'Rows follow page keys, not historical Map insertion order');
    f.p.setView('closed',f.cx);await settle(f);f.p.setView('open',f.cx);await settle(f);
    assert.deepEqual(Array.from(f.p.aggregate.presentationRows('open').filter(pr=>pr.repo==='owner/repo'),pr=>pr.number),[2,1],'Tab return retains refreshed order');
    f.data.set(3,raw(3,'owner/repo','MERGED'));f.event('owner/repo');await settle(f);
    f.p.setView('closed',f.cx);await settle(f);
    const closedPrevious=[...f.data];f.data.clear();f.data.set(4,raw(4,'owner/repo','MERGED'));for(const [key,value]of closedPrevious)f.data.set(key,value);
    f.event('owner/repo');await settle(f);
    assert.deepEqual(Array.from(f.p.aggregate.presentationRows('closed').filter(pr=>pr.repo==='owner/repo'),pr=>pr.number),[4,3],'Closed refresh also follows page-key order');
  }],
  ['menu toggle to All keeps folded repositories visible in Closed (Collapse all saved before)',async()=>{
    const f=await fixture({collapsed:true,queryFaithful:true,paginate:true});f.data.set(2,raw(2,'owner/repo','MERGED'));await settle(f);
    await walk(f,'collapsed-before',[
      ['choose All',()=>chooseAll(f)],
      ['Closed',()=>f.p.setView('closed',f.cx)],
      ['Refresh on Closed',()=>f.p.requestRefresh(f.cx)],
      ['Open',()=>f.p.setView('open',f.cx)],
      ['Expand all',()=>menu(f,'disclosure')],
      ['Closed expanded',()=>f.p.setView('closed',f.cx)],
      ['Collapse all on Closed',()=>menu(f,'disclosure')],
      ['Refresh folded',()=>f.p.requestRefresh(f.cx)],
      ['Open folded',()=>f.p.setView('open',f.cx)],
      ['back to tasks',()=>menu(f,'tasks')],
      ['All again',()=>menu(f,'all')],
      ['Closed after return',()=>f.p.setView('closed',f.cx)],
    ]);
    assert.ok(find(f.render(),'task-repo-header-owner/repo'));
    f.calls.length=0;f.p.requestRefresh(f.cx);await settle(f);assert.equal(f.calls.length,0,'Folded repositories with known totals stay quiet on Refresh');
  }],
  ['menu toggle to All keeps folded repositories visible in Closed (folded after bootstrap)',async()=>{
    const f=await fixture({queryFaithful:true,paginate:true});f.data.set(2,raw(2,'owner/repo','MERGED'));await settle(f);
    await walk(f,'fold-after',[
      ['choose All',()=>chooseAll(f)],
      ['fold owner',()=>f.fold('owner/repo')],
      ['Closed',()=>f.p.setView('closed',f.cx)],
      ['Refresh on Closed',()=>f.p.requestRefresh(f.cx)],
      ['unfold owner',()=>f.fold('owner/repo')],
      ['fold owner on Closed',()=>f.fold('owner/repo')],
      ['Open',()=>f.p.setView('open',f.cx)],
      ['Collapse all',()=>menu(f,'disclosure')],
      ['Closed collapsed',()=>f.p.setView('closed',f.cx)],
      ['Expand all on Closed',()=>menu(f,'disclosure')],
    ]);
    assert.ok(find(f.render(),'pr-owner/repo#2'),'Expanded Closed lists the merged PR');
  }],
  ['toggling to All while on Closed with saved folds, and restart with All saved',async()=>{
    for(const collapsed of [true,false]){
      const f=await fixture({collapsed,queryFaithful:true,paginate:true});f.data.set(2,raw(2,'owner/repo','MERGED'));
      f.p.setView('closed',f.cx);await settle(f);
      await walk(f,`closed-first collapsed=${collapsed}`,[['choose All on Closed',()=>chooseAll(f)],['Refresh',()=>f.p.requestRefresh(f.cx)],['Open',()=>f.p.setView('open',f.cx)],['Closed',()=>f.p.setView('closed',f.cx)]]);
      const g=await fixture({collapsed,queryFaithful:true,paginate:true});g.data.set(2,raw(2,'owner/repo','MERGED'));
      g.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope:'all'}));
      await walk(g,`restart collapsed=${collapsed}`,[['bootstrap Open',async()=>{}],['Closed',()=>g.p.setView('closed',g.cx)],['Refresh',()=>g.p.requestRefresh(g.cx)],['Open',()=>g.p.setView('open',g.cx)]]);
    }
  }],
  ['a folded All tab known to be empty says so, and seeded first Closed entry is not a false empty',async()=>{
    const f=await fixture({collapsed:true,queryFaithful:true,paginate:true});await settle(f);
    await walk(f,'known-empty',[['choose All',()=>chooseAll(f)],['Closed',()=>f.p.setView('closed',f.cx)],['Refresh',()=>f.p.requestRefresh(f.cx)]]);
    const g=await fixture({queryFaithful:true,paginate:true});g.data.set(2,raw(2,'owner/repo','MERGED'));await settle(g);await chooseAll(g);
    g.p.setView('closed',g.cx);const tree=g.render();
    assert.ok(!words(tree).join(' ').includes('No closed pull requests'),'Seeded first Closed entry is never a false empty state');
    await settle(g);assert.ok(find(g.render(),'pr-owner/repo#2'));
  }],
];
let failures=0;
for(const [name,test]of tests)try{await test();console.log(`PASS ${name}`);}catch(error){failures++;console.error(`FAIL ${name}: ${error.message}`);}
assert.equal(failures,0,'All coordinator tab/order review regressions pass');
