import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,find,words,Popover} from './support/choice-menu.mjs';
import {legacyTargetResponses,githubInvocation} from './support/github-read.mjs';
import {gitWorkReceipt} from './support/git-paint-receipts.mjs';

// Exercise the real location, native frame capture, registry, Crew reader/binder
// and Git controllers together. Native collections/exec are inert host fixtures.
const state={'custom.plugins':{crew:{enabled:true},git:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
const groups=[],all=[],list=[],statuses=new Map(),reads=[],statusReads=[],focusRuns=[],jobs=[];
const urls=['crew','MyWorkflows','xrbuild','herdr-app'].map((repo,i)=>`https://github.com/example/${repo}/pull/${[46,67,209,192][i]}`);
let selected='pc2/coordinator',held=null,statusGate=null,pullGate=null,now=Date.now();
const hosts=[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}];
for(const machine of [null,'pc2']) {
 const q=id=>machine?`${machine}/${id}`:id;
 groups.push({id:q('coordinator'),machine,tabs:[{id:q('c'),active:true}]});
 all.push({pane:q('cp'),tab:q('c'),terminal:q('t1'),cwd:'/coordinator'});
 list.push({address:q('t1'),state:'live',labels:{'custom.crew.home':'1'}});
 // Same absolute home string and owner basename must not identify the host.
 statuses.set(machine,{home:'C:/fixture/.crew',owner:{terminal:'t1',live:true},tasks:[]});
}
const remoteChild={id:'pc2/fm-crew-home',machine:'pc2',tabs:[]};groups.push(remoteChild);
for(let i=0;i<urls.length;i++) {
 const tab=`pc2/w${i}`,terminal=`pc2/t${i+2}`,task=`task-${i}`;
 remoteChild.tabs.push({id:tab,active:i===0});all.push({pane:`pc2/wp${i}`,tab,terminal,cwd:'/remote-worker'});
 list.push({address:terminal,state:'live',labels:{'crew.task':task,'crew.home':'home','herdr.space':'fm-crew-home'}});
 statuses.get('pc2').tasks.push({id:task,terminal:`t${i+2}`,state:'working',pr:urls[i]});
}
// An ordinary MyConfigs child on this computer already correctly has no PRs.
groups.push({id:'myconfigs',machine:null,tabs:[{id:'m',active:true}]});
all.push({pane:'mp',tab:'m',terminal:'t8',cwd:'/myconfigs'});list.push({address:'t8',state:'live',labels:{}});
const cx={notify(){},stop_propagation(){},focus_handle:()=>({focus(){}}),spawn(fn){
 const task={done:false,is_done(){return this.done;}};
 jobs.push(Promise.resolve().then(()=>fn(cx)).finally(()=>task.done=true));return task;
},timer:{every(){},after(){return {cancel(){}};}}};
const tick=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
const drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
const gate=()=>{let release;const promise=new Promise(resolve=>release=resolve);return {promise,release};};
const focus=()=>{const space=groups.find(s=>s.id===selected),tab=space?.tabs.find(t=>t.active),pane=all.find(p=>p.tab===tab?.id);return {space:selected,tab:tab?.id,pane:pane?.pane,terminal:pane?.terminal,cwd:pane?.cwd};};
let topology=null;
const observe=(key,value)=>{if(topology)topology[key]=(topology[key]??0)+1;return value;};
const host={shared:k=>state[k],setShared:(k,v)=>state[k]=v,checking:()=>false,
 spaces:()=>observe('spaces',groups.map(s=>({...s,active:s.id===selected}))),panes:()=>observe('panes',all),terminals:()=>observe('terminals',list),machines:()=>hosts,agents:()=>[],focused:focus,home:()=>'/home/fixture',
 layout:()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]}),props:()=>null,settings:()=>({zoom:1}),theme:()=>({}),window:()=>({platform:'windows'}),run:(...args)=>focusRuns.push(args),notify(){},closeOverlay(){},openOverlay(){},nextCommand(){return new Promise(()=>{});},
 hc:async args=>{
  assert.equal(args[0],'exec');const machine=args.includes('--on')?args[args.indexOf('--on')+1]:null;
  assert.match(args.at(-1),/InvokeCrew status/,'Use production Crew status script, not injected status sourcing');
  statusReads.push(machine);const result=JSON.stringify(statuses.get(machine));
  if(statusGate?.machine===machine){const wait=statusGate;statusGate=null;await wait.promise;}
  return {code:0,stdout:JSON.stringify({code:0,stdout:Buffer.from(result).toString('base64'),stderr:'',timed_out:false})};
 },
 exec:legacyTargetResponses(async(command,args,options)=>{
  ({command,args,options}=githubInvocation(command,args,options));
  const on=options.on??null;reads.push({command,args,on});
  if(pullGate&&command==='gh'&&on==='pc2'){const wait=pullGate;pullGate=null;await wait.promise;}
  if(command==='git')return {code:0,stdout:args[0]==='rev-parse'?'/myconfigs':'main'};
  assert.equal(command,'gh');
  if(args[0]==='repo')return {code:0,stdout:JSON.stringify({nameWithOwner:'example/myconfigs'})};
  if(args[0]==='api'){
   const repo=options.env?.GH_REPO,url=on==='pc2'?urls.find(url=>url.toLowerCase().includes(`/${repo.toLowerCase()}/pull/`)):null;
   const node=(number,url)=>({number,title:`${on} ${repo}`,url,state:'OPEN',author:{login:'same-author'},body:'',labels:[],statusCheckRollup:[]});
   const nodes=url?[node(Number(url.split('/').at(-1)),url),node(999,`https://github.com/${repo}/pull/999`)]:[];
   return {code:0,stdout:JSON.stringify({data:{repository:{open:{totalCount:nodes.length},closed:{totalCount:0},pullRequests:{nodes,totalCount:nodes.length,pageInfo:{hasNextPage:false,endCursor:null}}}}})};
  }
  const repo=args[args.indexOf('--repo')+1],number=Number(args[2]);
  return {code:0,stdout:JSON.stringify({number,title:`${on??'local'} ${repo}`,url:`https://github.com/${repo}/pull/${number}`,state:'OPEN',author:{login:'same-author'},body:'',labels:[],statusCheckRollup:[]})};
 })};
const storage=new Map(),localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const modules={'main.js':'src/plugins/git/mod/main.js','aggregate.js':'src/plugins/git/mod/aggregate.js','pulls.js':'src/plugins/git/mod/pulls.js','location.js':'src/plugins/git/mod/location.js',
 'agent-links.js':'src/plugins/git/mod/agent-links.js','gpui-kit':{View:class{},div:element,svg:asset=>element().asset(asset),PathBuilder:{}},'gpui-base':{v_flex:element,h_flex:element,Popover,Input:{}},'ui.js':'src/ui/ui.js',
 'pin-swap.js':'src/plugins/git/mod/pin-swap.js','panel-pin.js':{panelPin:element},'sidebar-title.js':{sidebarTitle:element},'settings-dialog.js':{openSettings(){}},
 'directory.js':{paneDirectory:p=>({cwd:p?.cwd??null})},'panel-state.js':{panelSource:()=>held,changePanel(){}},'panel-kit.js':'src/ui/panel-kit.js',
 'webhooks.js':{GitWebhooks:class{sync(){}stop(){}retryNow(){}}},'notices.js':{GitNotices:class{sync(){return null;}presentation(){return null;}stop(){}}}};
const {Main,f,r,location,readFleetStatus,capturePanelSource}=await loadMod({host,modules,globals:{URL,localStorage,Date:class extends Date{static now(){return now;}}},mod:'custom-changes',entry:'export {default as Main} from "./main.js";export * as f from "./plugins/crew/fleet.js";export * as r from "./plugins.js";export {readFleetStatus} from "./plugins/crew/plugin.js";export {location} from "./location.js";export {capturePanelSource} from "./panel-context.js";'});
const refresh=async()=>{f.refreshFleets(cx,readFleetStatus,true);await drain();};
await refresh();
assert.deepEqual(statusReads,[null,'pc2']);
assert.equal(state[f.DISPLAY_KEY]?.entries?.['null'],undefined,'Local has no remembered child identity');
const empty=r.pluginPullContext('coordinator');
assert.ok(empty,'A witnessed coordinator without a child, remembered display or PR is still a task scope');
assert.equal(empty.machine,null);assert.equal(empty.links.length,0);assert.equal(empty.stale,false);
const p=new Main();p.init({},cx);p.setView('open',cx);await drain();
const paint=()=>gitWorkReceipt(p.render(cx),cx);
const render=async()=>{paint();await drain();const tree=paint();await drain();return tree;};
const emptyFrame=tree=>{
 assert.equal(words(find(tree,'git-task-empty')).join(''),'No open pull requests');
 assert.equal(p.aggregate.context.machine,null);assert.equal(p.aggregate.entries.size,0);
 for(const repo of ['crew','MyWorkflows','xrbuild','herdr-app'])assert.equal(find(tree,`task-repo-header-example/${repo}`),undefined);
};
for(const machine of ['pc2',null,'pc2',null]) {
 selected=machine?'pc2/coordinator':'coordinator';const before=reads.length,tree=await render();
 const frame=p.captureInput();assert.ok(frame.groups&&frame.all&&frame.list&&frame.hosts,'Use actual captured native collections');
 const passive=frame.pullPresentations[selected];assert.equal(passive.machine,machine);assert.equal(passive.displayOnly,true);
 assert.equal(location().on,machine);assert.equal(p.aggregate.context.machine,machine);
 if(machine){assert.equal(p.aggregate.entries.size,4);assert.ok(find(tree,'pr-example/crew#46'));}
 else {emptyFrame(tree);assert.equal(reads.length,before,'Empty coordinator never probes its folder or borrows pc2 reads');}
}
const closedReads=reads.length;p.setView('closed',cx);
assert.equal(words(find(await render(),'git-task-empty')).join(''),'No closed pull requests');
assert.equal(reads.length,closedReads);p.setView('open',cx);emptyFrame(await render());
// No-PR historical scout does not create a child, PR history or folder fallback.
statuses.get(null).tasks=[{id:'scout',terminal:'t2',state:'reported',pr:null}];
await refresh();emptyFrame(await render());
// Selecting the child remains ordinary folder Git rather than a coordinator.
selected='myconfigs';assert.equal(r.pluginPullContext(selected),null);await render();
assert.equal(p.aggregate.context,null);assert.equal(p.repo.name,'example/myconfigs');
assert.equal(p.pulls.open.length,0);
selected='coordinator';emptyFrame(await render());
// A live local scout establishes a child, but still contributes no task PR.
const localChild=groups.find(s=>s.id==='myconfigs'),localScout=list.find(t=>t.address==='t8');
localChild.id='fm-crew-home-project-myconfigs';localScout.labels={'crew.task':'scout','crew.home':'home','herdr.space':localChild.id,'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':'myconfigs','crew.space.name':'MyConfigs'};
statuses.get(null).tasks=[{id:'scout',terminal:'t8',state:'working',project:'myconfigs',pr:null}];
await refresh();const scoutReads=reads.length;emptyFrame(await render());assert.equal(reads.length,scoutReads);
selected=localChild.id;assert.equal(r.pluginPullContext(selected),null);await render();assert.equal(p.aggregate.context,null);assert.equal(p.repo.name,'example/myconfigs');
selected='coordinator';emptyFrame(await render());
// All broadens only represented repositories, never the source host. Repeated
// mode/host switches must not seed pc2's rows into the local empty scope.
selected='pc2/coordinator';await render();p.pullScope.set('all');await render();
assert.equal(p.aggregate.presentationRows('open').length,8);
const counts=[];
for(const [mode,space] of [['tasks','pc2/coordinator'],['all','pc2/coordinator'],['folder','myconfigs']]) {
 selected=space;if(mode!=='folder')p.pullScope.set(mode);await render();
 assert.equal(p.aggregate.mode,mode==='tasks'?undefined:'all','Use the real Current and All controllers');
 const before=[reads.length,statusReads.length];
 const controller=p.aggregate,sync=controller.sync;let reconciledInPaint=0;
 controller.sync=function(...args){if(topology)reconciledInPaint++;return sync.apply(this,args);};
 for(let frame=0;frame<3;frame++) {
  topology={};const tree=p.render(cx);counts.push([mode,topology]);topology=null;
  assert.ok(find(tree,mode==='folder'?'git-empty':'pr-example/crew#46'),`${mode} stays warm`);
 }
 controller.sync=sync;
 assert.deepEqual([reads.length,statusReads.length],before,`${mode} starts no native transport in paint`);
 assert.equal(reconciledInPaint,0,`${mode} must not enter the fresh inventory controller during paint`);
 await drain();
}
for(const [mode,reads] of counts)assert.deepEqual(reads,{spaces:1,panes:1,terminals:1},`${mode}: one captured native topology per unchanged paint`);
selected='coordinator';const allReads=reads.length;emptyFrame(await render());assert.equal(reads.length,allReads);
p.pullScope.set('tasks');emptyFrame(await render());selected='pc2/coordinator';await render();
assert.equal(p.aggregate.presentationRows('open').length,4);
selected='coordinator';p.pullScope.set('all');emptyFrame(await render());p.pullScope.set('tasks');emptyFrame(await render());
// Explicit holds capture the verified home/machine, not native current selection.
selected='pc2/coordinator';await render();held=capturePanelSource('changes');
assert.equal(held.git.identity.machine,'pc2');selected='coordinator';
assert.ok(find(await render(),'pr-example/crew#46'));assert.equal(location().on,'pc2');
held=null;emptyFrame(await render());
// A detached old-host PR read cannot replace the local empty publication.
selected='pc2/coordinator';await render();const pendingPull=gate();pullGate=pendingPull;
const remoteAggregate=p.aggregate,remoteScope=p.aggregate.context.scope,remotePR=p.aggregate.presentationRows('open')[0],remoteTarget=p.aggregate.target(remotePR);
p.aggregate.refresh(cx);await tick();assert.equal(pullGate,null,'Remote read was dispatched');
selected='coordinator';paint();await tick();remoteAggregate.focus(remotePR,remoteTarget,remoteScope,p.agentLinks);assert.equal(focusRuns.length,0,'Old-host callbacks cannot focus a worker from the local scope');pendingPull.release();await drain();emptyFrame(await render());
// Cold local verification must not reuse pc2 rows or allow old read completions.
f.invalidateFleet();const pendingStatus=gate();statusGate={...pendingStatus,machine:null};
f.refreshFleets(cx,readFleetStatus,true);await tick();
const waiting=paint();assert.equal(words(find(waiting,'git-task-empty')).join(''),'Loading');
assert.equal(p.aggregate.entries.size,0);assert.equal(r.pluginPullContext('coordinator'),null);
pendingStatus.release();await drain();emptyFrame(await render());
// Scope ownership changes are distinct even when the native space survives.
const oldScope=r.pluginPullContext('coordinator').scope;
statuses.get(null).home='C:/fixture/other-home';await refresh();emptyFrame(await render());
assert.notEqual(r.pluginPullContext('coordinator').scope,oldScope);
// A local view cannot adopt a status explicitly naming pc2's owner/workers,
// even if those terminals and the home exist elsewhere in the same snapshot.
statuses.set(null,{...statuses.get('pc2'),owner:{terminal:'pc2/t1',live:true},tasks:statuses.get('pc2').tasks.map(task=>({...task,terminal:`pc2/${task.terminal}`}))});
await refresh();assert.equal(r.pluginPullContext('coordinator'),null);
const refused=await render();assert.equal(find(refused,'pr-example/crew#46'),undefined);
assert.equal(p.aggregate.entries.size,0);assert.equal(focusRuns.length,0);
assert.ok(reads.filter(read=>read.on===null).every(read=>!JSON.stringify(read.args).includes('example/crew')));
p.close();await drain();
console.log('PASS production two-host scope routing, childless empty inventory, captured-frame isolation, worker folder mode, holds and obsolete replies');
