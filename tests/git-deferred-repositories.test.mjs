import assert from 'node:assert/strict';
import {rowHarness,find,words,t} from './support/git-row.mjs';
import {TaskReveal} from '../src/plugins/git/mod/task-reveal.js';
import {assertTaskSections} from './support/git-section-invariant.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {deferredFleet} from './fixtures/deferred-fleet.mjs';
const context={scope:'home',machine:null,links:[]};
const jobs=[],timers=[],calls=[];let now=1000000,shown=true;
const held=[],fixture=deferredFleet(now);
const h=await rowHarness({globals:{Date:class extends Date{static now(){return now;}}},host:{spaces:()=>fixture.groups,exec:async(_cmd,args,options)=>{
  calls.push(args);
  return await new Promise(resolve=>held.push({args,options,resolve}));
}},modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>context,pluginEvent(){}},
  'panel-kit.js':'src/ui/panel-kit.js'}});
const cx={...h.cx,spawn:fn=>{const job=Promise.resolve().then(()=>fn(cx));jobs.push(job);return job;},timer:{after(ms,fn){timers.push({at:now+ms,fn});}}};
const aggregate=new h.AggregatePulls({shown:()=>shown});
const entry=(repo,number,extra={})=>({link:{repo,number,key:`${repo}#${number}`,targets:[{terminal:'t1'}]},pr:null,error:null,...extra});
aggregate.context=context;
aggregate.entries.set('owner/repo#1',entry('owner/repo',1,{dirty:true}));
assert.equal(aggregate.loading('owner/repo'),true,'Queued cold PR stays unresolved');
assert.equal(aggregate.countsLoading,true);assert.deepEqual({...aggregate.counts()},{open:null,closed:null});
aggregate.entries.get('owner/repo#1').dirty=false;
assert.equal(aggregate.loading('owner/repo'),true,'In-flight cold PR stays unresolved even after dirty clears');
aggregate.entries.get('owner/repo#1').error={kind:'read',message:'Read failed'};
assert.equal(aggregate.loading('owner/repo'),false,'Actionable notice is not replaced with Loading');
assert.equal(aggregate.countsLoading,true,'Cold actionable failures cannot turn partial totals into exact totals');
aggregate.entries.get('owner/repo#1').missing=true;
assert.equal(aggregate.countsLoading,false);assert.equal(aggregate.loading('owner/repo'),false);
aggregate.entries.clear();aggregate.entries.set('owner/repo#1',entry('owner/repo',1,{pr:{state:'open'}}));
aggregate.rememberCounts();aggregate.entries.get('owner/repo#1').dirty=true;
assert.equal(aggregate.loading('owner/repo'),false);assert.deepEqual({...aggregate.counts()},{open:1,closed:0});
aggregate.entries.set('owner/repo#2',entry('owner/repo',2));
assert.equal(aggregate.countsLoading,true);assert.deepEqual({...aggregate.counts()},{open:1,closed:0},'New unread membership retains compatible last-complete counts');
aggregate.entries.delete('owner/repo#1');assert.deepEqual({...aggregate.counts()},{open:0,closed:0},'Removed membership is not retained in counts');
aggregate.stop();assert.equal(aggregate.lastCounts,null);
console.log('PASS cold queued/in-flight/error/missing completeness and warm/new/removed membership count projection');

// Actual render + atomic prefix: Loading is real content, never a PR/safety row.
const {panel}=h;panel.context='tasks:home';panel.shown=()=>shown;panel.aggregate=aggregate;aggregate.context=context;
panel.notices={sync(){},presentation(){}};panel.enrollmentPicker={render(){},stop(){}};panel.syncChecksFallback=()=>{};
aggregate.entries.set('owner/loading#1',entry('owner/loading',1));
const render=()=>{const tree=h.render(()=>panel.renderAggregate(cx,t));assertTaskSections(tree,panel);return tree;};
let tree=render();assert.equal(words(find(tree,'git-task-empty')).join(' '),'Refreshing…');assert.equal(find(tree,'task-repo-header-owner/loading'),undefined);
for(const state of ['open','closed'])assert.equal(find(tree,`git-view-${state}`).attrs.accessibility_label[0],state==='open'?'Open':'Closed');
const headerId='task-repo-header-owner/loading',listId=panel.selectedTaskWindow.key;
panel.foldedRepositories.add('owner/loading');tree=render();assert.equal(find(tree,headerId),undefined);assert.ok(find(tree,'git-task-waiting'));assert.equal(find(tree,'task-loading-owner/loading'),undefined);
panel.foldedRepositories.clear();tree=render();
const e=aggregate.entries.get('owner/loading#1');e.pr={...h.facts.pullRow({number:1,title:'Arrived',state:'OPEN'},'fixture'),repo:'owner/loading',key:'owner/loading#1'};
tree=render();assert.ok(find(tree,headerId));assert.ok(find(tree,'pr-owner/loading#1'));assert.equal(find(tree,'task-loading-owner/loading'),undefined);assert.equal(panel.selectedTaskWindow.key,listId);
const unknown=new TaskReveal();unknown.project([{repo:'owner/unknown',rows:[],loading:true}],new Set(),28,2,'130');assert.equal(unknown.items.length,0,'Unknown-only headers do not flash');
for(const count of [80,120]){
 const reveal=new TaskReveal(),sections=Array.from({length:count},(_,i)=>({repo:`owner/r${i}`,rows:[],error:'Read failed'}));
 reveal.project(sections,new Set(sections.map(s=>s.repo)),28,2,'130');
 while(reveal.revealMore()){}
 assert.equal(reveal.range().items.length,Math.min(count,100));assert.equal(reveal.range().revealedRows.length,0);assert.equal(reveal.atCap,count>100);
 for(const item of reveal.range().items){assert.equal(item.header,undefined);assert.equal(item.headerless,true);assert.equal(item.error,'Read failed');}
 if(count>100){const first=new Set(reveal.range().items.map(item=>item.repo));reveal.nextChunk();while(reveal.revealMore()){}assert.equal(reveal.range().items.length,20);assert.ok(reveal.range().items.every(item=>item.headerless&&!first.has(item.repo)),'Continuation never synthesizes a header for an error-only repository');}
}
const boundary=new TaskReveal();boundary.project([{repo:'owner/a',rows:Array.from({length:8},(_,i)=>({key:`owner/a#${i}`}))},{repo:'owner/b',rows:[{key:'owner/b#1'}],error:'Read failed'}],new Set(),28,2,'130');
assert.equal(boundary.range().items.length,9,'Boundary header waits for its first PR');boundary.revealMore();assert.equal(boundary.range().items.at(-1).error,'Read failed');
const noticeBoundary=new TaskReveal();noticeBoundary.project([{repo:'owner/a',rows:Array.from({length:8},(_,i)=>({key:`owner/a#${i}`}))},{repo:'owner/b',rows:[],error:'Read failed'}],new Set(),28,2,'130');
assert.equal(noticeBoundary.range().items.length,10,'A headerless failure fits the last slot without an orphan header');assert.equal(noticeBoundary.range().items.at(-1).error,'Read failed');
const anchor=new TaskReveal();const loaded=[{repo:'owner/a',rows:[{key:'owner/a#1'}]},{repo:'owner/b',rows:[],error:'Read failed'},{repo:'owner/c',rows:[{key:'owner/c#1'}]}];
anchor.project(loaded,new Set(),28,2,'130');anchor.observe(200,100);const prior=anchor.offset;
loaded[1]={repo:'owner/b',rows:[{key:'owner/b#1'},{key:'owner/b#2'}]};anchor.project(loaded,new Set(),28,2,'130');
assert.ok(anchor.offset>prior);assert.ok(anchor.correction,'Arrival preserves the surviving lower repository anchor');
await Promise.all(jobs);
console.log('PASS standard Loading, label-only tabs with internal count uncertainty, folded/header/list continuity, atomic boundaries, 100-item cap and surviving scroll anchor');

// Real Crew verification/admission, aggregate, read queue and renderer; only
// transport, clock and native builders are synthetic. Healthy replies complete
// before the refusal so machine-shared cooldown does not prevent those replies.
const state={'custom.plugins':{crew:{enabled:true},git:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
const provider=await loadMod({host:{shared:k=>state[k],setShared:(k,v)=>state[k]=v,spaces:()=>fixture.groups,panes:()=>fixture.all,terminals:()=>fixture.list,machines:()=>[{name:null,layout:'ready'}],checking:()=>false},
  globals:{Date:class extends Date{static now(){return now;}}},modules:{'space-color-state.js':{currentSpaceColor:()=>null}},entry:'export {refreshFleets,fleetPullContext} from "./plugins/crew/fleet.js";'});
provider.refreshFleets(cx,async()=>JSON.stringify(fixture.status));await Promise.all(jobs);
const admitted=provider.fleetPullContext('coordinator');assert.equal(admitted.stale,false);assert.equal(admitted.links.length,9);
Object.assign(context,admitted);aggregate.stop();aggregate.sync(cx);panel.context=`tasks:${context.scope}`;
const flush=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};await flush();assert.equal(held.length,3);
const respond=(repository,result)=>{const at=held.findIndex(r=>r.options.env.GH_REPO===repository);assert.ok(at>=0,`Expected pending ${repository}`);held.splice(at,1)[0].resolve(result);};
const healthy=repository=>({code:0,stdout:JSON.stringify({data:{repository:Object.fromEntries(fixture.rows.filter(r=>r.url.toLowerCase().includes(`/${repository.toLowerCase()}/`)).map(r=>[`pr${r.number}`,r]))}})});
respond('timurproko/crew',healthy('timurproko/crew'));respond('timurproko/myworkflows',healthy('timurproko/myworkflows'));await flush();
respond('timurproko/herdr-app',{code:1,stderr:'You have exceeded a secondary rate limit'});await flush();
const allVisible=()=>{let out=render();while(panel.selectedTaskWindow.revealMore())out=render();return out;};
tree=allVisible();assert.equal(find(tree,'task-repo-header-timurproko/herdr-app'),undefined);assert.equal(find(tree,'git-task-empty'),undefined);assert.equal(find(tree,'task-loading-timurproko/herdr-app'),undefined);
assert.ok(find(tree,'task-repo-header-timurproko/crew'),'Healthy siblings publish when the remaining first read is rate-deferred');
assert.equal(find(tree,'task-repo-header-timurproko/myworkflows'),undefined,'Closed-only repository has no Open header');assert.equal(aggregate.presentationRows('open').length,2);
assert.equal(aggregate.rows('open').length,2);assert.equal(aggregate.rows('closed').length,5);
assert.deepEqual({...aggregate.counts()},{open:null,closed:null});assert.match(words(tree).join(' '),/GitHub rate limit exceeded/);assert.doesNotMatch(words(tree).join(' '),/Loading|Refreshing…|No open pull requests|Stale/);
for(const tab of ['open','closed'])assert.equal(find(tree,`git-view-${tab}-count`),undefined,'Cold tabs stay label-only');
panel.view='closed';tree=allVisible();assert.equal(find(tree,'git-task-empty'),undefined);assert.equal(find(tree,'task-repo-header-timurproko/herdr-app'),undefined);assert.equal(aggregate.presentationRows('closed').length,5);assert.ok(find(tree,'task-repo-header-timurproko/myworkflows'));assert.match(words(tree).join(' '),/rate limit/);
panel.view='open';tree=allVisible();const selectedWindow=panel.selectedTaskWindow,readsBefore=calls.length;
const due=aggregate.readWake.due;now=due-1;aggregate.pump(cx);await flush();assert.equal(calls.length,readsBefore,'No automatic read before cooldown ends');
now=due;timers.find(w=>w.at===due).fn(cx);await flush();assert.equal(held.length,1,'Cold aggregate retries without another event');
respond('timurproko/herdr-app',healthy('timurproko/herdr-app'));await flush();tree=allVisible();
assert.ok(find(tree,'pr-timurproko/herdr-app#74'));assert.ok(find(tree,'pr-timurproko/herdr-app#76'));assert.equal(find(tree,'task-loading-timurproko/herdr-app'),undefined);
assert.equal(panel.selectedTaskWindow,selectedWindow);assert.deepEqual({...aggregate.counts()},{open:4,closed:5});
assert.equal(find(tree,'git-view-open-count'),undefined);
// Newly admitted membership retains compatible known totals, explicitly loading.
context.links.push({url:'https://github.com/other/new/pull/99',terminal:'t9'});aggregate.sync(cx);await flush();tree=allVisible();
assert.equal(find(tree,'git-view-open-count'),undefined);assert.deepEqual({...aggregate.counts()},{open:4,closed:5});assert.equal(aggregate.countsLoading,true);
respond('other/new',{code:1,stderr:'secondary rate limit'});await flush();
// Warm repository refusal retains facts and never replaces them with Loading.
aggregate.refresh(cx);await flush();if(held.length)respond(held[0].options.env.GH_REPO,{code:1,stderr:'secondary rate limit'});await flush();tree=allVisible();
assert.ok(find(tree,'pr-timurproko/herdr-app#74'));assert.equal(find(tree,'task-loading-timurproko/herdr-app'),undefined);
shown=false;const beforeHide=calls.length;now=aggregate.readWake.due;timers.filter(w=>w.at<=now).forEach(w=>w.fn(cx));await flush();assert.equal(calls.length,beforeHide,'Hidden scope cannot retry');
shown=true;context.scope='replacement-home';context.links=[];aggregate.sync(cx);assert.deepEqual({...aggregate.counts()},{open:0,closed:0});assert.equal(aggregate.lastCounts.size,0);
await Promise.all(jobs);
console.log('PASS verified mixed fleet publishes healthy 2/5 beside rate feedback with unknown totals, retries exactly to 4/5, and retains warm/hidden/superseded guards');
