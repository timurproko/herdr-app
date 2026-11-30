import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,words} from './support/git-row.mjs';
import {PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';
const settle=async f=>{for(let i=0;i<4;i++){f.render();await f.drain();}};
const chooseAll=async f=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);find(f.render(),'git-options-all').attrs.on_click[0]({},f.cx);await settle(f);};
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
];
let failures=0;
for(const [name,test]of tests)try{await test();console.log(`PASS ${name}`);}catch(error){failures++;console.error(`FAIL ${name}: ${error.message}`);}
assert.equal(failures,0,'All coordinator tab/order review regressions pass');
