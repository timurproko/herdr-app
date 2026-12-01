import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,svg,find,t} from './support/git-row.mjs';
const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
let groups=[],all=[],list=[],status;
const host={shared:k=>state[k],setShared:(k,v)=>state[k]=v,spaces:()=>groups,panes:()=>all,terminals:()=>list,machines:()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}],checking:()=>false};
const {f,r,links}=await loadMod({host,entry:'import * as f from "./plugins/crew/fleet.js";import * as r from "./plugins.js";import * as links from "./workspace-links.js";export {f,r,links};',modules:{'workspace-links.js':'src/shared/workspace-links.js','space-color-state.js':'src/shared/space-color-state.js'}});
const storage=new Map(),drag={view:null,active:false,item:e=>e,sourceLayer:e=>e,guard:fn=>fn,control:e=>e};
const {Main}=await loadMod({mod:'custom-spaces',host:{...host,openOverlay(){},watchFolder(){throw Error('No IO');},props:()=>null,settings:()=>({zoom:1}),theme:()=>t,window:()=>({active:false}),layout:()=>({id:'sidebar',size:{px:268}})},
 globals:{localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}},modules:{
  'main.js':'src/features/spaces/main.js','space-title.js':'src/ui/space-title.js','workspace-links.js':'src/shared/workspace-links.js','ui.js':'src/ui/ui.js',
  'gpui-kit':{View:class{},div:element,svg},'gpui-base':{h_flex:element,v_flex:element,Input:{},Popover:{},ScrollHandle:{}},
  'plugins.js':{pluginWorkspaceLinks:r.pluginWorkspaceLinks,pluginSpaceTags:r.pluginSpaceTags,pluginMenuItems:r.pluginMenuItems,pluginEvent(){}},'reorder.js':{reorder:()=>drag},
  'space-rename.js':{beginSpaceRename(){},cancelSpaceRename(){},saveSpaceRename(){},syncSpaceRename(){}},'sidebar-scroll.js':{sidebarScroll(){}},
  'directory.js':{displaySpace:s=>s,spaceDirectory:()=>({cwd:'/fixture'})},'space-color-state.js':{reconcileSpaceColors(){}},'tab-arrival.js':{startTabArrivals(){},tabArrivalMotion:(_v,e)=>e},
 },entry:'export {default as Main} from "./main.js";'});
const jobs=[],cx={spawn(fn){const job=Promise.resolve().then(()=>fn(cx));jobs.push(job);return {is_done:()=>false};},notify(){},stop_propagation(){}};
const verify=async value=>{f.refreshFleets(cx,async()=>JSON.stringify(value),true);await Promise.all(jobs.splice(0));};
const view=()=>{const v=new Main();v.shown=new Set(groups.map(s=>s.id));v.born={};v.git={};v.rebuilt=()=>false;return v;};
const ids=rows=>Array.from(rows,row=>row.w.id);
for(const machine of [null,'pc2']) {
 const q=id=>machine?`${machine}/${id}`:id;
 storage.clear();delete state[f.DISPLAY_KEY];delete state[f.FLEET_KEY];f.invalidateFleet();
 groups=[{id:q('owner'),name:'coordinator',named:true,machine,tabs:[{id:q('owner-tab')}]}];
 all=[{tab:q('owner-tab'),pane:q('owner-pane'),terminal:q('t0')}];list=[{address:q('t0'),state:'live',labels:{'custom.crew.home':'1'}}];
 status={home:'/fixture/home',owner:{terminal:'t0',live:true},tasks:[]};
 const add=project=>{
  const id=`fm-crew-home-project-${project}`,tab=q(project+'-tab'),terminal=q(project+'-terminal');
  groups.push({id:q(id),name:project,named:false,machine,tabs:[{id:tab}]});all.push({tab,pane:q(project+'-pane'),terminal});
  list.push({address:terminal,state:'live',labels:{'crew.home':'home','crew.task':project,'herdr.space':id,'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':project,'crew.space.name':project}});
  status.tasks.push({id:project,terminal:project+'-terminal',project,state:'working'});return q(id);
 };
 const first=add('one');await verify(status);const v=view();
 const parent=()=>v.ordered().find(row=>row.w.id===q('owner'));
 v.toggleConnected(parent(),cx);assert.deepEqual(ids(v.visibleRows(false)),[q('owner')]);
 const captured=links.captureSpaceBlock(groups,r.pluginWorkspaceLinks({presentation:true}),q('owner'));
 const second=add('two');v.shown.add(second);await verify(status);
 assert.deepEqual(ids(v.visibleRows(false)),[q('owner')],'Adding a verified child must not unfold its coordinator');
 assert.notEqual(JSON.stringify(links.captureSpaceBlock(groups,r.pluginWorkspaceLinks({presentation:true}),q('owner'))),JSON.stringify(captured),'Fold continuity must not weaken captured reorder membership');
 assert.equal(find(v.row(parent(),t),`space-count-${q('owner')}`).kids[0].kids[0],'2');
 const reloaded=view();assert.deepEqual(ids(reloaded.visibleRows(false)),[q('owner')],'Saved disclosure survives child arrival and reload');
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
}
console.log('PASS local/pc2 child arrival, disclosure continuity, reload, legacy folds, native indices and exact reorder membership');
