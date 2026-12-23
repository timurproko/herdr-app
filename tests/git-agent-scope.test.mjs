import assert from 'node:assert/strict';
import {fixture} from './git-panel-progress.test.mjs';
import {find,nodes,words} from './support/git-row.mjs';
import {PullScope,PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';

// Agent views reuse the coordinator's options menu and stored scope choice.
const open=f=>{find(f.render(),'git-options-popup').attrs.on_open_change[0](true,f.cx);return f.render();};
const choose=(f,id)=>find(open(f),`git-options-${id}`).attrs.on_click[0]({},f.cx);
const checked=(tree,id)=>nodes(find(tree,`git-options-${id}`)).some(n=>n.attrs.asset?.[0].endsWith('/check.svg'));
const settle=async f=>{for(let i=0;i<4;i++){f.render();await f.drain();}};
const agent=async({branch='branch-1',store}={})=>{const f=await fixture({coordinator:false,store,branchResult:{code:0,stdout:branch}});await settle(f);return f;};

{
  const f=await agent();
  let tree=open(f);
  assert.ok(find(tree,'git-options-tasks')&&find(tree,'git-options-all'),'A selected agent offers both scope rows');
  assert.equal(words(find(tree,'git-options-tasks')).join(''),'Current scope');
  assert.ok(checked(tree,'tasks')&&!checked(tree,'all'),'Absent memory defaults to Current scope');
  tree=f.render();
  assert.ok(find(find(tree,'active-pull'),'pr-1'),'Current scope keeps the agent\'s own PR');
  assert.equal(find(tree,'pr-2'),undefined,'No other repository PR in Current scope');
  assert.equal(find(tree,'task-repo-header-owner/repo'),undefined,'No repository section in Current scope');
  f.data.set(2,{...f.data.get(1),number:2,title:'PR 2',url:'https://github.com/owner/repo/pull/2',headRefName:'branch-2'});
  f.p.requestRefresh(f.cx);await settle(f);
  const calls=f.calls.length;
  choose(f,'all');tree=f.render();
  assert.ok(find(tree,'pr-2'),'All scopes shows the repository-wide list');
  assert.ok(find(find(tree,'active-pull'),'pr-1'),'The agent PR stays pinned in All scopes');
  assert.equal(f.calls.length,calls,'Switching to a warm All scopes list starts no read');
  assert.equal(new PullScope({getItem:k=>f.folds.storage.getItem(k)}).value,'all','The agent choice is stored in the shared record');
  tree=open(f);assert.ok(checked(tree,'all')&&!checked(tree,'tasks'));
  choose(f,'tasks');tree=f.render();
  assert.equal(find(tree,'pr-2'),undefined);assert.ok(find(find(tree,'active-pull'),'pr-1'));
}
console.log('PASS agent menu rows and default, Current scope shows only the agent PR, All scopes shows the pinned repository list without a new read');

{
  const f=await agent({branch:'no-pull-request'});
  let tree=f.render();
  assert.equal(find(tree,'active-pull'),undefined);assert.equal(find(tree,'pr-1'),undefined);
  assert.equal(words(find(tree,'git-empty')).join(''),'No open pull requests','An agent without a PR shows the ordinary empty text');
  choose(f,'all');tree=f.render();assert.ok(find(tree,'pr-1'),'All scopes still lists the repository');
  f.p.setView('closed',f.cx);await settle(f);choose(f,'tasks');tree=f.render();
  assert.equal(words(find(tree,'git-empty')).join(''),'No closed pull requests');
}
console.log('PASS agent without its own PR shows the per-tab empty text in Current scope');

{
  const f=await agent();f.place.app=null;
  const tree=open(f);
  assert.equal(find(tree,'git-options-tasks'),undefined);assert.equal(find(tree,'git-options-all'),undefined);
  assert.ok(find(tree,'git-options-disclosure'),'A plain shell keeps disclosure only');
  assert.ok(find(f.render(),'pr-1'),'A plain shell keeps the repository list');
}
console.log('PASS a plain shell with no agent keeps disclosure only and the ordinary list');

{
  const store=new Map();
  const coordinator=await fixture({store});await settle(coordinator);
  const worker=await agent({store});
  worker.data.set(2,{...worker.data.get(1),number:2,title:'PR 2',url:'https://github.com/owner/repo/pull/2',headRefName:'branch-2'});
  worker.p.requestRefresh(worker.cx);await settle(worker);
  assert.equal(coordinator.p.aggregate.mode??'tasks','tasks');assert.equal(find(worker.render(),'pr-2'),undefined);
  choose(coordinator,'all');await settle(coordinator);
  assert.equal(coordinator.p.aggregate.mode,'all');
  let tree=open(worker);assert.ok(checked(tree,'all'),'A coordinator choice is checked in the agent view');
  assert.ok(find(worker.render(),'pr-2'),'and applies to the agent list without another menu action');
  choose(worker,'tasks');await settle(coordinator);
  assert.equal(coordinator.p.aggregate.mode??'tasks','tasks','An agent choice applies to the coordinator on its next render');
  tree=open(coordinator);assert.ok(checked(tree,'tasks')&&!checked(tree,'all'));
  assert.equal(JSON.parse(store.get(PULL_SCOPE_KEY)).scope,'tasks');assert.equal(JSON.parse(store.get(PULL_SCOPE_KEY)).version,1);
}
console.log('PASS one stored choice is shared between coordinator and agent views in both directions');

{
  const f=await agent();
  const stale=find(open(f),'git-options-all');
  f.place.terminal='replacement-agent';f.render();stale.attrs.on_click[0]({},f.cx);
  assert.equal(f.p.scopeChoice(),'tasks','A menu captured for another agent cannot change the choice');
  f.place.terminal='t1';
}
console.log('PASS stale agent menu callbacks cannot apply to a replacement agent');
