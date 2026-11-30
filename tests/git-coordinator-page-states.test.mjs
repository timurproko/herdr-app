// Generic checks of the All-scope repository page state table in
// openspec/changes/archive/2026-11-30-git-panel-header-fixes/design.md.
// Every combination of entry path, fold state, selected tab, which repository
// finishes last and how its read ends is driven through the production panel.
import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,words} from './support/git-row.mjs';
import {PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';

const REPOS=['owner/repo','other/repo'];
const settle=async f=>{for(let i=0;i<4;i++){f.render();await f.drain();}};
const spin=async()=>{for(let i=0;i<500;i++)await Promise.resolve();};
const chooseAll=f=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);find(f.render(),'git-options-all').attrs.on_click[0]({},f.cx);};
const listRead=repo=>c=>c.repo===repo&&c.query.includes('pullRequests(first:');
const stateOf=pr=>pr.state==='OPEN'?'open':'closed';
const truth=(f,repo,view)=>[...f.data.values()].filter(pr=>pr.url.includes(`/${repo}/`)&&stateOf(pr)===view).length;
const visible=(tree,repo)=>Boolean(find(tree,`task-repo-header-${repo}`))||[...new Set([1,2,101])].some(n=>find(tree,`pr-${repo}#${n}`));
const shown=f=>{const tree=f.render();return new Set(REPOS.filter(repo=>visible(tree,repo)));};

// Quiescent rule: a repository with PRs in the selected tab is a header or rows,
// unless its read failed with nothing retained and no known total; the empty
// message appears only when the selected tab is known to be empty.
function quiescent(f,where){
  const tree=f.render(),view=f.p.view,a=f.p.aggregate,text=words(tree).join(' ');
  for(const repo of REPOS){
    const page=a.pages.get(repo)[view],failedUnknown=Boolean(page.error||page.deferred)&&page.count===null&&!(a.pageKeys?.(repo,view).length??0);
    if(truth(f,repo,view)>0&&!failedUnknown)assert.ok(visible(tree,repo),`${where}: ${repo} with ${view} PRs is visible`);
  }
  const knownEmpty=REPOS.every(repo=>{const page=a.pages.get(repo)[view];return page.count===0||page.keys?.length===0&&page.count===null;});
  assert.equal(text.includes(`No ${view} pull requests`),knownEmpty,`${where}: empty message iff ${view} is known empty`);
  if(text.includes(`No ${view} pull requests`))assert.ok(REPOS.every(repo=>truth(f,repo,view)===0),`${where}: never a false empty state`);
}

async function run({path,folds,view,held,outcome}){
  const where=`${path}/${folds}/${view}/held=${held}/${outcome}`;
  const f=await fixture({collapsed:folds==='collapsed',queryFaithful:true,paginate:true});
  f.data.set(2,raw(2,'owner/repo','MERGED'));
  if(folds==='owner'||folds==='other')f.folds.toggle(`${folds}/repo`);
  f.p.setView(view,f.cx);
  let before=new Set();
  if(path==='restart')f.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope:'all'}));
  else {await settle(f);before=shown(f);}
  const gate=f.hold(listRead(held));
  if(outcome!=='ok')f.setFailure(c=>listRead(held)(c)?{code:1,stderr:'HTTP 401 Bad credentials'}:null);
  if(path==='toggle')chooseAll(f);else f.render();
  await spin();
  // A sibling finishing never removes what was visible (state table: sibling settles).
  const during=shown(f);
  for(const repo of before)assert.ok(during.has(repo),`${where}: ${repo} stays visible while ${held} is reading and its sibling settles`);
  if(gate.release)gate.release();else f.hold(()=>false);
  await settle(f);
  const after=shown(f);
  for(const repo of before)assert.ok(after.has(repo),`${where}: ${repo} keeps its last-good presentation after ${held} settles`);
  quiescent(f,`${where} settled`);
  if(outcome!=='ok'&&gate.release){
    const page=f.p.aggregate.pages.get(held)[view];assert.ok(page.error||page.deferred,`${where}: the held read failed`);
    f.setFailure(null);f.calls.length=0;
    if(outcome==='fail-refresh')f.p.requestRefresh(f.cx);else await f.advance(70000);
    await settle(f);
    assert.ok(f.calls.some(listRead(held)),`${where}: the failed page is read again`);
    const recovered=f.p.aggregate.pages.get(held)[view];
    assert.ok(!recovered.error&&!recovered.deferred&&recovered.count!==null,`${where}: recovery establishes the total`);
    quiescent(f,`${where} recovered`);
  }
  f.setFailure(null);
  // Known totals keep folded groups quiet on Refresh (state table: folded, read/known).
  f.calls.length=0;f.p.requestRefresh(f.cx);await settle(f);
  for(const repo of REPOS)if(f.folds.has(repo)&&f.p.aggregate.pages.get(repo)[view].count!==null)
    assert.ok(!f.calls.some(listRead(repo)),`${where}: folded ${repo} with a known total stays quiet on Refresh`);
  quiescent(f,`${where} refreshed`);
  // Tab switches: only the selected tab is admitted; both tabs keep the rule.
  const other=view==='open'?'closed':'open';
  f.p.setView(other,f.cx);await settle(f);quiescent(f,`${where} -> ${other}`);
  f.p.setView(view,f.cx);await settle(f);quiescent(f,`${where} -> ${view}`);
  // Collapse all and Expand all in both orders.
  for(let i=0;i<2;i++){
    find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);find(f.render(),'git-options-disclosure').attrs.on_click[0]({},f.cx);
    await settle(f);quiescent(f,`${where} bulk ${i}`);
  }
}

let count=0;const failures=[];
for(const path of ['toggle','restart'])for(const folds of ['none','collapsed','owner','other'])for(const view of ['open','closed'])
  for(const held of REPOS)for(const outcome of ['ok','fail-refresh','fail-retry']){count++;try{await run({path,folds,view,held,outcome});}catch(error){failures.push(error.message.split(String.fromCharCode(10))[0]);}}
for(const failure of failures)console.error(`FAIL ${failure}`);
assert.equal(failures.length,0,`${failures.length}/${count} All-scope page state paths fail`);
console.log(`PASS ${count} All-scope page state paths: seed/restart x folds x tab x completion order x ok/failed->Refresh/failed->retry`);
