import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,svg,find,nodes,t} from './support/git-row.mjs';
const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
let groups=[],all=[],list=[],status,now=100000;
const clock={Date:class extends Date {static now(){return now;}}};
const host={shared:k=>state[k],setShared:(k,v)=>state[k]=v,spaces:()=>groups,panes:()=>all,terminals:()=>list,machines:()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}],checking:()=>false};
const {f,r,links}=await loadMod({host,globals:clock,entry:'import * as f from "./plugins/crew/fleet.js";import * as r from "./plugins.js";import * as links from "./workspace-links.js";export {f,r,links};',modules:{'workspace-links.js':'src/shared/workspace-links.js','space-color-state.js':'src/shared/space-color-state.js'}});
const storage=new Map(),drag={view:null,active:false,item:e=>e,sourceLayer:e=>e,guard:fn=>fn,click:fn=>fn,control:e=>e,surface:e=>e};
const {Main}=await loadMod({mod:'custom-spaces',host:{...host,openOverlay(){},watchFolder(){throw Error('No IO');},props:()=>null,settings:()=>({zoom:1}),theme:()=>t,window:()=>({active:false}),layout:()=>({id:'sidebar',size:{px:268}})},
 globals:{...clock,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}},modules:{
  'main.js':'src/features/spaces/main.js','space-title.js':'src/ui/space-title.js','workspace-links.js':'src/shared/workspace-links.js','ui.js':'src/ui/ui.js',
  'gpui-kit':{View:class{},div:element,svg},'gpui-base':{h_flex:element,v_flex:element,Input:{},Popover:{},ScrollHandle:{}},
  'plugins.js':{pluginWorkspaceLinks:r.pluginWorkspaceLinks,pluginSpaceTags:r.pluginSpaceTags,pluginMenuItems:r.pluginMenuItems,pluginEvent(){}},'reorder.js':{reorder:()=>drag},
  'space-rename.js':{beginSpaceRename(){},cancelSpaceRename(){},saveSpaceRename(){},syncSpaceRename(){}},'sidebar-scroll.js':{sidebarScroll:(_v,_id,_t,rows)=>element().children(rows)},
  'directory.js':{displaySpace:s=>s,spaceDirectory:()=>({cwd:'/fixture'})},'space-color-state.js':{reconcileSpaceColors(){}},'tab-arrival.js':{startTabArrivals(){},tabArrivalMotion:(_v,e)=>e},
 },entry:'export {default as Main} from "./main.js";'});
const jobs=[],cx={spawn(fn){const job=Promise.resolve().then(()=>fn(cx));jobs.push(job);return {is_done:()=>false};},notify(){},stop_propagation(){}};
const verify=async value=>{f.refreshFleets(cx,async()=>JSON.stringify(value),true);await Promise.all(jobs.splice(0));};
const view=()=>{const v=new Main();v.shown=new Set(groups.map(s=>s.id));v.born={};v.git={};v.rebuilt=()=>false;v.machines=[{name:'pc2',state:'connected'}];v.folded=new Set();v.reconnecting={};return v;};
const ids=rows=>Array.from(rows,row=>row.w.id);
let renders=0;
const render=v=>{
 let tree;assert.doesNotThrow(()=>tree=v.render(cx),'Every intermediate full Spaces render must complete');renders++;
 const keys=nodes(tree).map(n=>n.attrs.id?.[0]).filter(Boolean);
 assert.equal(new Set(keys).size,keys.length,'Every mounted element identity is unique');
 for(const row of v.ordered())assert.equal(row.i,groups.findIndex(s=>s.id===row.w.id),'Badges retain native indices, not filtered row positions');
 return tree;
};
// First-worker coverage deliberately has NO previously verified child/display.
for(const machine of [null,'pc2'])for(const mode of ['combined','per-project','self']) {
 const q=id=>machine?`${machine}/${id}`:id;
 now+=10000;storage.clear();delete state[f.DISPLAY_KEY];delete state[f.FLEET_KEY];f.invalidateFleet();
 groups=[{id:q('owner'),name:'coordinator',named:true,machine,tabs:[{id:q('ot')}]}];
 all=[{tab:q('ot'),pane:q('op'),terminal:q('t0')}];list=[{address:q('t0'),state:'live',labels:{'custom.crew.home':'1'}}];
 status={home:'/fixture/home',owner:{terminal:'t0',live:true},tasks:[]};await verify(status);
 const id='fm-crew-home'+(mode==='combined'?'':mode==='self'?'-self':'-project-demo'),child=q(id),project=mode==='self'?'crew:self':'demo';
 groups.push({id:child,name:'worker',named:false,machine,tabs:[{id:q('wt')}]});
 const v=view(),start=now;
 const held=()=>{const tree=render(v);assert.ok(!ids(v.visibleRows(false)).includes(child),`${machine}/${mode}: no detached first paint`);assert.ok(!find(tree,`space-content-${child}`),'The full render tree contains no detached row');assert.ok(ids(v.visibleRows(true)).includes(child));};
 held();state['custom.spaces.preferences'].connectFleetToCoordinator=false;
 assert.ok(ids(v.visibleRows(false)).includes(child),'Disabled attachment never defers first workers');
 state['custom.spaces.preferences'].connectFleetToCoordinator=true;held();
 state['custom.plugins'].crew.enabled=false;assert.ok(ids(v.visibleRows(false)).includes(child));state['custom.plugins'].crew.enabled=true;held();
 all.push({tab:q('wt'),pane:q('wp'),terminal:q('t1')});held();
 const labels={'crew.home':'home','crew.task':'demo','herdr.space':id,'crew.space.version':'1','crew.space.mode':mode==='combined'?'combined':'per-project','crew.space.project':project,...(mode==='combined'?{}:{'crew.space.name':'Demo'})};
 list.push({address:q('t1'),state:'live',labels:{}});
 for(const [key,value]of Object.entries(labels)){list.at(-1).labels[key]=value;held();}
 assert.equal(r.pluginWorkspaceLinks().length,0,'Provisional native labels grant no action link');
 for(const [key,value]of [['crew.home','foreign'],['herdr.space','wrong'],['crew.space.version','2'],['crew.space.name','../unsafe']]) {
   const old=list.at(-1).labels[key];list.at(-1).labels[key]=value;
   assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(l=>l.child===child),'Cold conflicting placement cannot defer');
   if(old===undefined)delete list.at(-1).labels[key];else list.at(-1).labels[key]=old;
 }
 all.push({...all.at(-1)});assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(l=>l.child===child),'Duplicate cold membership cannot defer');all.pop();
 list.push({address:q('other-owner'),state:'live',labels:{'custom.crew.home':'1'}});all.push({terminal:q('other-owner'),tab:q('ot'),pane:q('other-pane')});
 assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(l=>l.child===child),'Ambiguous coordinator cannot defer');list.pop();all.pop();held();
 status.tasks=[{id:'demo',project,state:'preparing',terminal:null}];await verify(status);held();
 let reads=0;
 const poll=async()=>{f.refreshFleets(cx,async()=>{reads++;return JSON.stringify(status);});await Promise.all(jobs.splice(0));};
 now=start+250;await poll();held();assert.equal(reads,0,'Preparing result keeps the healthy TTL until bounded arrival demand');
 status.tasks[0]={id:'demo',project,state:'working',terminal:'t1'};now=start+500;await poll();
 assert.equal(reads,1,'First bounded lifecycle recheck sees the post-Core task address');
 const tree=render(v),row=v.visibleRows(false).find(r=>r.w.id===child);
 assert.ok(row?.linked,'The first visible expanded row is attached');assert.ok(find(tree,`space-branch-${child}`));assert.equal(row.i,1);
 // Use another valid adoption slot on a cold coordinator for fallback.
 delete state[f.DISPLAY_KEY];delete state[f.FLEET_KEY];groups=groups.slice(0,1);all=all.slice(0,1);list=list.slice(0,1);
 const unresolved=q('fm-crew-fresh-project-demo');groups.push({id:unresolved,machine,tabs:[]});v.shown.add(unresolved);now+=10000;
 render(v);assert.ok(!ids(v.visibleRows(false)).includes(unresolved));
 status.tasks=[];let attempts=0,release;const fallbackStart=now;
 const read=async()=>{attempts++;if(attempts===2 && mode==='combined')throw Error('fixture transport failure');if(attempts===3)return new Promise(resolve=>release=resolve);return JSON.stringify(status);};
 f.refreshFleets(cx,read);await Promise.all(jobs.splice(0));assert.equal(attempts,1,'Cold enrollment invalidates the empty cache immediately');
 now+=500;f.refreshFleets(cx,read);await Promise.all(jobs.splice(0));assert.equal(attempts,2);
 now=fallbackStart+(mode==='combined'?2500:1500);f.refreshFleets(cx,read);for(let i=0;!release && i<10;i++)await Promise.resolve();assert.ok(release);assert.equal(attempts,3);
 now=fallbackStart+2999;f.refreshFleets(cx,read);assert.equal(attempts,3,'A hung active lease admits no overlapping arrival read');render(v);assert.ok(!ids(v.visibleRows(false)).includes(unresolved));
 now++;let notified=0;v.due=()=>new Set();v.checkNew({...cx,notify(){notified++;}});
 assert.ok(notified,'The existing lifecycle requests fallback paint without user input');
 render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved),'Three-second fallback releases unresolved slots even with a hung read');
 notified=0;v.checkNew({...cx,notify(){notified++;}});assert.equal(notified,0,'Consumed arrival deadlines do not create permanent 250 ms redraw demand');
 release(JSON.stringify(status));await Promise.all(jobs.splice(0));f.refreshFleets(cx,read);await Promise.all(jobs.splice(0));assert.equal(attempts,3,'Expired arrival demand does not change healthy polling');
 now+=100;render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved),'Repeated renders cannot restart the hold');
 all.push({tab:q('late-tab'),pane:q('late-pane'),terminal:q('late-terminal')});groups.at(-1).tabs=[{id:q('late-tab')}];
 list.push({address:q('late-terminal'),state:'live',labels:{}});
 for(const [key,value]of Object.entries({'crew.home':'fresh','crew.task':'late','herdr.space':'fm-crew-fresh-project-demo','crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':'demo','crew.space.name':'Late'})) {
   list.at(-1).labels[key]=value;render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved),'Late metadata never renews the expired hold');
 }
 state['custom.spaces.preferences'].connectFleetToCoordinator=false;render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved));
 state['custom.spaces.preferences'].connectFleetToCoordinator=true;render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved),'Toggle does not rehide released identity');
 groups.pop();render(v);all.pop();list.pop();groups.push({id:unresolved,machine,tabs:[]});render(v);assert.ok(!ids(v.visibleRows(false)).includes(unresolved),'Removal retires arrival state');
 // A coherent no-owner result for this exact snapshot releases immediately.
 await verify({...status,owner:null});render(v);assert.ok(ids(v.visibleRows(false)).includes(unresolved),'Authoritative absence releases a cold provisional slot');
}
for(const machine of [null,'pc2']) {
 const q=id=>machine?`${machine}/${id}`:id;
 storage.clear();delete state[f.DISPLAY_KEY];delete state[f.FLEET_KEY];f.invalidateFleet();
 groups=[{id:q('owner'),name:'coordinator',named:true,machine,tabs:[{id:q('owner-tab')}]}];
 all=[{tab:q('owner-tab'),pane:q('owner-pane'),terminal:q('t0')}];list=[{address:q('t0'),state:'live',labels:{'custom.crew.home':'1'}}];
 status={home:'/fixture/home',owner:{terminal:'t0',live:true},tasks:[]};
 let currentView=null;
 const add=project=>{
  const id=`fm-crew-home-project-${project}`,tab=q(project+'-tab'),terminal=q(project+'-terminal');
  groups.push({id:q(id),name:project,named:false,machine,tabs:[{id:tab}]});
  if(currentView){currentView.shown.add(q(id));render(currentView);assert.ok(!ids(currentView.visibleRows(false)).includes(q(id)),'Canonical adoption slot waits before its pane and labels');}
  all.push({tab,pane:q(project+'-pane'),terminal});if(currentView){render(currentView);assert.ok(!ids(currentView.visibleRows(false)).includes(q(id)));}
  list.push({address:terminal,state:'live',labels:{'crew.home':'home','crew.task':project,'herdr.space':id,'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':project,'crew.space.name':project}});
  if(currentView)render(currentView);
  status.tasks.push({id:project,terminal:project+'-terminal',project,state:'working'});return q(id);
 };
 const first=add('one');await verify(status);const v=view();currentView=v;render(v);
 const parent=()=>v.ordered().find(row=>row.w.id===q('owner'));
 v.toggleConnected(parent(),cx);assert.deepEqual(ids(v.visibleRows(false)),[q('owner')]);
 const captured=links.captureSpaceBlock(groups,r.pluginWorkspaceLinks({presentation:true}),q('owner'));
 const second=add('two');v.shown.add(second);render(v);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'A native child preceding its verified link must not appear as a sibling');
 assert.ok(v.ordered().find(row=>row.w.id===second).pending,'Exact native enrollment is presentation-only pending');
 assert.equal(find(v.row(parent(),t),`space-count-${q('owner')}`).kids[0].kids[0],'1','Pending candidates do not inflate verified counts');
 assert.ok(ids(v.visibleRows(true)).includes(second),'Compact native navigation remains available');
 assert.ok(!r.pluginWorkspaceLinks({presentation:true}).some(link=>link.child===second),'Ordinary consumers do not receive pending links');
 assert.ok(!r.pluginWorkspaceLinks({pending:true}).some(link=>link.child===second),'Pending facts cannot become action links');
 groups.push({id:q('ordinary'),name:'fm-crew-home-project-three',machine,named:true,tabs:[]});v.shown.add(q('ordinary'));render(v);
 assert.ok(ids(v.visibleRows(false)).includes(q('ordinary')),'A matching display name never defers an ordinary space');groups.pop();
 // The status read before a terminal is published cannot establish that its
 // canonical automatic slot is unrelated.
 const worker=list.pop(),pane=all.pop();await verify({...status,tasks:status.tasks.slice(0,1)});
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')]);list.push(worker);all.push(pane);
 const savedWorker=structuredClone(list.at(-1)),savedPane=structuredClone(all.at(-1));
 for(const mutate of [t=>t.labels['crew.home']='other',t=>t.labels['herdr.space']='wrong',t=>t.labels['crew.space.version']='2',t=>t.labels['crew.space.name']='../unsafe']) {
  mutate(list.at(-1));assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(link=>link.pending && link.child===second),'Unknown, unsafe and cross-machine identities cannot defer an ordinary row');
  list[list.length-1]=structuredClone(savedWorker);render(v);
 }
 list.at(-1).labels={};
 for(const [key,value]of Object.entries(savedWorker.labels)) {
  list.at(-1).labels[key]=value;render(v);
  assert.ok(!ids(v.visibleRows(false)).includes(second),`Separate positive label update ${key} cannot promote the pending slot`);
 }
 const savedMachine=groups.at(-1).machine;groups.at(-1).machine='foreign';
 assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(link=>link.pending),'Automatic IDs on another machine cannot defer this machine');groups.at(-1).machine=savedMachine;
 all.push(savedPane);assert.ok(!r.pluginWorkspaceLinks({presentation:true,pending:true}).some(link=>link.pending),'Ambiguous native membership does not invent a pending relation');all.pop();
 state['custom.spaces.preferences'].connectFleetToCoordinator=false;
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner'),first,second],'Disablement immediately removes pending and connected presentation');
 state['custom.spaces.preferences'].connectFleetToCoordinator=true;
 let attempts=0;f.refreshFleets(cx,async()=>{attempts++;throw Error('fixture transport timeout');});await Promise.all(jobs.splice(0));
 assert.equal(attempts,1,'Exact new enrollment invalidates the existing status TTL through the normal lifecycle');
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'A failed verification cannot promote the pending child');
 const full=structuredClone(status);await verify({...status,tasks:status.tasks.slice(0,1)});
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner'),second],'Completed negative evidence releases an independent row');
 groups.push({id:q('fm-crew-home-project-new-slot'),name:'New slot',machine,tabs:[]});v.shown.add(q('fm-crew-home-project-new-slot'));render(v);
 assert.ok(ids(v.visibleRows(false)).includes(second),'Another arrival cannot erase this member\'s authoritative negative acknowledgment');groups.pop();
 // Changed enrollment facts must invalidate that negative acknowledgment.
 list.at(-1).labels['crew.space.name']='Two renamed';
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')]);
 await verify(full);render(v);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Adding a verified child must not unfold its coordinator');
 assert.notEqual(JSON.stringify(links.captureSpaceBlock(groups,r.pluginWorkspaceLinks({presentation:true}),q('owner'))),JSON.stringify(captured),'Fold continuity must not weaken captured reorder membership');
 assert.equal(find(v.row(parent(),t),`space-count-${q('owner')}`).kids[0].kids[0],'2');
 const reloaded=view();assert.deepEqual(ids(reloaded.visibleRows(false)),[q('owner')],'Saved disclosure survives child arrival and reload');
 v.shown.delete(q('owner'));v.born[q('owner')]=Date.now();
 assert.deepEqual(ids(v.visibleRows(false)),[],'An unready parent cannot turn verified children into top-level rows');
 v.shown.add(q('owner'));
 groups=[groups[0],groups[2],groups[1]];assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Sibling order preserves disclosure');
 v.toggleConnected(parent(),cx);assert.deepEqual(ids(v.visibleRows(false)),[q('owner'),second,first]);
 for(const row of v.visibleRows(false).filter(row=>row.linked))assert.ok(find(v.row(row,t),`space-branch-${row.w.id}`));
 v.toggleConnected(parent(),cx);groups=groups.filter(s=>s.id!==second);status.tasks=status.tasks.filter(task=>task.id!=='two');await verify(status);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Child removal preserves disclosure');
 // Import a pre-upgrade full-block fold, including after membership changes.
 const old=links.spaceBlockKey(machine,[q('owner'),first,second],JSON.stringify([[first,captured.binding],[second,captured.binding]]));
 storage.set('custom.spaces.parents.folded',JSON.stringify([old]));assert.deepEqual(ids(view().visibleRows(false)),[q('owner')],'Legacy full-membership folds restore matching coordinator scope');
 state['custom.spaces.preferences'].connectFleetToCoordinator=false;
 const cold=view();cold.connectedFolds();state['custom.spaces.preferences'].connectFleetToCoordinator=true;
 assert.deepEqual(ids(cold.visibleRows(false)),[q('owner')],'Legacy migration also works when the provider appears after cold fold restoration');
 status.home='/fixture/replaced-home';await verify(status);assert.deepEqual(ids(v.visibleRows(false)),[q('owner'),first],'A different home must not inherit the previous fold');
 v.toggleConnected(parent(),cx);list[0].address=q('replacement');all[0].terminal=q('replacement');status.owner.terminal='replacement';await verify(status);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner'),first],'A replacement owner must not inherit the previous fold');
 // A verification dispatched before a new enrollment cannot acknowledge its
 // absence after that enrollment arrives. Its old reply must be discarded.
 let release;const oldStatus=JSON.stringify(status);
 f.refreshFleets(cx,()=>new Promise(resolve=>release=resolve),true);
 for(let tick=0;!release && tick<10;tick++)await Promise.resolve();assert.ok(release);
 v.toggleConnected(parent(),cx);groups[0].active=true;v.due=()=>new Set();v.checkNew(cx);
 const third=add('three');v.shown.add(third);render(v);release(oldStatus);await Promise.all(jobs.splice(0));
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'An obsolete pre-enrollment read cannot release the pending child');
 // Pre-verification selection must not queue a reveal when attachment completes.
 groups[0].active=false;groups.at(-1).active=true;v.checkNew(cx);render(v);
 await verify(status);v.checkNew(cx);
 assert.ok(v.ordered().find(row=>row.w.id===third).linked);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Delayed attachment preserves the fold');
 v.toggleConnected(parent(),cx);
 assert.equal(find(render(v),`space-${third}`).attrs.bg[0],t.selected,'Expansion reveals the selected child');
 v.toggleConnected(parent(),cx);v.checkNew(cx);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Explicit folding of the selected child is not immediately undone');
 for(let i=0;i<4;i++){v.toggleConnected(parent(),cx);render(v);}
 const complete=groups;groups=groups.filter(s=>s.id!==q('owner'));render(v);
 groups=complete.filter(s=>s.id!==first);render(v);groups=complete;render(v);
 v.toggleConnected(parent(),cx);groups=[...complete,complete[1]];render(v);groups=complete;
}
console.log(`PASS local/pc2 split child arrival, delayed/failed/negative verification, disclosure continuity, reload/migration, truthful badges and exact reorder membership; ${renders} full renders`);
