import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,words} from './support/git-row.mjs';
import {PULL_SCOPE_KEY} from '../src/plugins/git/mod/pull-scope.js';
const legacy=JSON.parse(fs.readFileSync(new URL('./fixtures/git-disclosure-pre138.json',import.meta.url)));
const repos=['fixture/.xrbuild','fixture/xrbuild','fixture/herdr-app','fixture/core'];
const spin=async()=>{for(let i=0;i<500;i++)await Promise.resolve();};
const settle=async f=>{for(let i=0;i<3;i++){f.render();await f.drain();}};
async function setup({scope='tasks',fold='expanded',remote=false,view='open',admit}={}){
 const f=await fixture({queryFaithful:true,admit,host:{machines:()=>[{name:'pc2',layout:'ready'}]}});
 f.data.clear();for(const [i,repo]of repos.entries()){f.data.set(i+1,raw(i+1,repo));f.data.set(i+101,raw(i+101,repo,'MERGED'));}f.links();
 if(remote){f.context.machine='pc2';f.place.on='pc2';f.place.space='pc2/coordinator';f.context.parent='pc2/coordinator';}
 const record=fold==='legacy'?{'custom.git.task-repositories.folded':JSON.stringify([repos[1]])}:legacy.records[fold];
 for(const [key,value]of Object.entries(record))f.folds.storage.setItem(key,value);
 if(scope!=='absent')f.folds.storage.setItem(PULL_SCOPE_KEY,JSON.stringify({version:1,scope}));
 f.p.setView(view,f.cx);return f;
}
let cases=0;
for(const scope of ['absent','tasks','all'])for(const fold of ['expanded','collapsed','individual','legacy'])for(const remote of [false,true])for(const view of ['open','closed']){
 const f=await setup({scope,fold,remote,view});await settle(f);const label=JSON.stringify({scope,fold,remote,view}),a=f.p.aggregate,tree=f.render();
 assert.equal(f.p.scopeChoice(),scope==='absent'?'tasks':scope,label);assert.equal(f.p.aggregateCold(),false,label);
 assert.equal(a.presentationRows(view).length,4,label);
 assert.doesNotMatch(words(tree).join(' '),/Loading|Refreshing…/,label);
 for(const repo of repos)assert.ok(find(tree,`task-repo-header-${repo}`),`${label}: real header ${repo}`);
 assert.equal(f.folds.collapsed,fold==='collapsed',label);if(['individual','legacy'].includes(fold))assert.equal(f.folds.has(repos[1]),true,label);
 if(fold!=='legacy')assert.equal(f.folds.storage.getItem('custom.git.repositories.disclosure'),legacy.records[fold]['custom.git.repositories.disclosure'],'Restoration does not rewrite pre-138 bytes');
 const before=f.calls.length;f.p.requestRefresh(f.cx);await settle(f);
 if(fold==='collapsed')assert.equal(f.calls.length,before,'Initialized collapsed groups stay quiet');
 cases++;
}
console.log(`PASS ${cases} pre-138 writer/older legacy migration paths: absent/tasks/all scope, folds, local/pc2, Open/Closed`);
for(const scope of ['tasks','all'])for(const remote of [false,true])for(const stderr of ['HTTP 403 API rate limit exceeded','HTTP 429 secondary rate limit exceeded']){
 const f=await setup({scope,remote,fold:'collapsed'});f.setFailure({code:1,stderr,headers:{'retry-after':'1200'}});await settle(f);
 assert.equal(f.p.aggregateCold(),false,'Confirmed refusal is not cold Loading');assert.match(words(f.render()).join(' '),/GitHub rate limit exceeded/);
 assert.doesNotMatch(words(f.render()).join(' '),/No open pull requests|not responding|Loading|Refreshing…/);
 if(scope==='tasks')assert.equal(f.p.aggregate.entries.size,8,'Unknown targets are not absent');
 else {assert.equal(f.p.aggregate.pages.size,4);assert.ok([...f.p.aggregate.pages.values()].every(p=>p.open.keys===null&&p.open.count===null),'Unread pages are not empty');}const calls=f.calls.length;
 await f.advance(70000);await settle(f);assert.equal(f.calls.length,calls,'Server cooldown remains authoritative');
 f.setFailure(null);await f.advance(1200000);await settle(f);assert.equal(f.p.aggregate.presentationRows('open').length,4,'Scheduled recovery needs no new navigation');
 assert.doesNotMatch(words(f.render()).join(' '),/rate limit|Loading|Refreshing…/);
 // Warm expanded refresh retains its last rows while refusing again.
 f.folds.setAll(false);f.p.invalidateDisclosure(f.cx);await settle(f);
 f.setFailure({code:1,stderr});f.p.requestRefresh(f.cx);await settle(f);assert.equal(f.p.aggregate.presentationRows('open').length,4);assert.match(words(f.render()).join(' '),/rate limit/);
}
console.log('PASS primary/secondary coordinator refusals leave Loading, retain warm rows and honor server deadlines on both source routes/scopes');
export {setup,settle,spin,repos};
