import assert from 'node:assert/strict';
import {rowHarness,find,words,t} from './support/git-row.mjs';
let epoch=0;const calls=[];
const context={scope:'home',links:[{url:'https://github.com/owner/repo/pull/128',terminal:'worker',task:'task'}],tasks:[{id:'task',terminal:'worker'}]};
const h=await rowHarness({host:{shared:()=>epoch,exec:(_cmd,args,options)=>new Promise(resolve=>calls.push({args,options,resolve}))},modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>context,pluginEvent(){}}}}),p=h.panel;
const tick=async()=>{for(let i=0;i<50;i++)await Promise.resolve();};
const raw=(labels)=>({number:128,title:'PR 128',state:'OPEN',url:'https://github.com/owner/repo/pull/128',labels,statusCheckRollup:[]});
const reply=async(value,target=false)=>{assert.equal(calls.length,1);calls.shift().resolve({code:0,stdout:JSON.stringify({data:{repository:target?{pr128:value}:{open:{totalCount:1},closed:{totalCount:0},pullRequests:{nodes:[value],pageInfo:{hasNextPage:false,endCursor:null}}}}})});await tick();};
const readPage=async(labels,options={})=>{const job=h.facts.readPullPage(h.transport,'open','owner/repo',null,{labelEpoch:epoch,...options});await tick();await reply(raw(labels));return (await job).rows[0];};
const readTarget=async(labels,options={})=>{const job=h.facts.readTargetPulls(h.transport,[128],'owner/repo',{labelEpoch:epoch,skipList:true,...options});await tick();await reply(raw(labels),true);return (await job).get(128).row;};
function row(pr,coordinator=false,ghost=false){
 p.context=coordinator?'tasks:home':JSON.stringify([h.place.cwd,h.place.on]);p.agentPresentation=p.captureInput();
 const value=coordinator?{...pr,key:'owner/repo#128',repo:'owner/repo'}:pr;
 return h.settle(()=>p.pullRow(t,value,ghost),390).tree;
}
const chip=(tree,coordinator=false,ghost=false)=>find(tree,`${ghost?'swap-':''}pr-stage-${coordinator?'owner/repo#128':128}`);
const first=await readPage([]);assert.equal(chip(row(first)),undefined);
const build=await readTarget([{name:'build',color:'9a6700'}]);
// Regression: a coordinator keeps its committed list while a worker's targeted
// facts advance. The shared renderer alone did not reconcile these snapshots.
assert.equal(words(chip(row(first,true),true)).join(''),'Build','A retained list must adopt the same accepted Build as the pin');
assert.equal(words(chip(row(build))).join(''),'Build');
assert.equal(chip(row(first,true),true).attrs.text_color[0],chip(row(build)).attrs.text_color[0]);
// Exercise actual scrolling/pinned layout, not just isolated row variants.
p.context=JSON.stringify([h.place.cwd,h.place.on]);p.pulls.open=[first];
for(const selected of [null,128]){p.agentPull=selected;p.agentPresentation=p.captureInput();const tree=h.render(()=>p.renderPulls(t));assert.equal(words(chip(tree)).join(''),'Build');assert.equal(Boolean(find(tree,'active-pull')),selected===128);}
// Held local rows must not accidentally use a different current machine's facts.
p.on='pc2';const held=p.pullRow(t,first,false,{context:p.context,repository:{repo:p.repo,on:null},frame:p.captureInput()});assert.equal(words(chip(held)).join(''),'Build');p.on=null;
// A chip projected onto stale owner facts remains actionable, but the same
// captured chip must refuse after an authoritative assignment change.
const agent={key:'worker',address:'worker',availability:'live',crew:{kind:'ship'}};
p.agentLinks={related:()=>agent};p.pulls.open=[first];
p.aggregate=new h.AggregatePulls({shown:()=>true,labelEpoch:()=>epoch});p.aggregate.context=context;
p.aggregate.entries.set('owner/repo#128',{pr:{...first,key:'owner/repo#128',repo:'owner/repo'},link:{targets:[{terminal:'worker'}]}});
const captured=[];
for(const coordinator of [false,true]){
 const button=chip(row(first,coordinator),coordinator),before=h.focus.length;captured.push({button,coordinator});
 button.attrs.on_key_down[0]({key:'enter'},h.cx);assert.equal(h.focus.length,before+1,'Accepted projected labels, not stale owner labels, guard stage actions');
}
const oldSnapshot=p.captureInput().labelFacts;
const removal=await readTarget([]);
for(const {button,coordinator}of captured){p.context=coordinator?'tasks:home':JSON.stringify([h.place.cwd,h.place.on]);const before=h.focus.length;button.attrs.on_key_down[0]({key:'enter'},h.cx);assert.equal(h.focus.length,before,'A captured stage cannot focus after its managed label is removed');}
assert.equal(h.facts.projectPullLabels(first,'owner/repo',oldSnapshot).stage,'build','A captured native-frame snapshot stays immutable');
for(const pr of [first,build,removal])for(const coordinator of [false,true])for(const ghost of [false,true]){
 const tree=row(pr,coordinator,ghost);assert.equal(chip(tree,coordinator,ghost),undefined,'Authoritative absence clears every retained placement');
 assert.equal(find(tree,`${ghost?'swap-':''}pr-agent-${coordinator?'owner/repo#128':128}`),undefined);
}
const reads=calls.length;
const narrow=h.facts.refreshPullFacts(build,{number:128,state:'OPEN',checks:null});
h.facts.rememberPull(h.transport,'owner/repo',narrow);
assert.equal(chip(row(narrow)),undefined,'A narrow safety publication cannot restore old labels');assert.equal(calls.length,reads);
const review=await readTarget([{name:'review',color:'840479'}]);
for(const pr of [first,removal,review])assert.equal(words(chip(row(pr))).join(''),'Review');
// A page finishing after a newer narrow write still carries authoritative
// labels, while state/check fields keep their independently newer ordering.
const session=h.facts.gitReads(h.transport);
const pending=h.facts.readPullPage(h.transport,'open','owner/repo',null,{labelEpoch:epoch});await tick();
const generation=++session.generation;
h.facts.rememberPull(h.transport,'owner/repo',{...review,checks:{state:'success',label:'11/11'}},{generation,labelEpoch:epoch});
await reply(raw([{name:'approved',color:'7a9a01'}]));const late=(await pending).rows[0];
assert.equal(late.stage,'approved','A narrow publication cannot veto the pending label-bearing read');assert.equal(late.checks.label,'11/11');
// A genuinely older label reply cannot restore a newer assignment.
h.facts.rememberPull(h.transport,'owner/repo',build,{generation:build.labelRevision.generation,labelEpoch:epoch,labelRead:true});
assert.equal(words(chip(row(first))).join(''),'Approved');
// Other repositories and unconfirmed failures cannot change this PR's labels.
h.facts.rememberPull(h.transport,'other/repo',{...first,labels:[],stage:null},{labelRead:true,labelEpoch:epoch});
assert.equal(words(chip(row(first))).join(''),'Approved');
const failed=h.facts.readTargetPulls(h.transport,[128],'owner/repo',{skipList:true,labelEpoch:epoch});await tick();calls.shift().resolve({code:1,stderr:'HTTP 403 permission denied'});await assert.rejects(failed);await tick();
assert.equal(words(chip(row(first))).join(''),'Approved','Inconclusive failed reads preserve accepted labels');
// Cross-machine identity cannot borrow local label facts.
p.on='pc2';h.place.on='pc2';assert.equal(chip(row(first)),undefined);p.on=null;h.place.on=null;
// A disable/re-enable generation cannot borrow a previous generation's facts.
let current=true;
const obsolete=h.facts.readTargetPulls(h.transport,[128],'owner/repo',{skipList:true,labelEpoch:epoch,current:()=>current});await tick();
current=false;epoch++;await reply(raw([{name:'build',color:'9a6700'}]),true);await assert.rejects(obsolete,error=>error.quietCause==='obsolete');
assert.equal(chip(row(first)),undefined);p.agentPresentation=p.captureInput();
const next=await readTarget([{name:'ready',color:'1a7f37'}]);assert.equal(words(chip(row(next))).join(''),'Ready');assert.equal(chip(row(first)),undefined);
console.log('PASS real list/target reads reconcile retained/coordinator/pinned stage labels and colours, absence, narrow safety writes and route/enable generation isolation without extra reads');
