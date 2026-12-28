// Serial, windowless fake-host replay. An optional checkout path selects the
// comparison source. --check gates work counts, never workstation timings.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance, PerformanceObserver} from 'node:perf_hooks';
const args=process.argv.slice(2),check=args.includes('--check');
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)),args.find(arg=>arg!=='--check')??'.');
const load=async file=>import(pathToFileURL(path.join(root,file)).href);
const {loadMod}=await load('tools/plugin-harness.mjs');
const {element,svg,nodes,Popover}=await load('tests/support/choice-menu.mjs');
let steps=null;
const hit=(k,n=1)=>{if(steps)steps[k]=(steps[k]??0)+n;};
const phase=(key,fn)=>{const at=performance.now();try{return fn();}finally{hit(key,performance.now()-at);}};
const time=fn=>{const at=performance.now();const result=fn();return [performance.now()-at,result];};
const timer=()=>({cancel(){}}),color={accent:'#55aaff',background:'#191d28',foreground:'#eeeeee',muted:'#999999',dim:'#666666',raised:'#222222',hover:'#333333',selected:'#555555',border:'#444444',ansi1:'red',ansi2:'green',ansi3:'yellow',ansi5:'purple'};
const url=n=>`https://github.com/fixture/${n===1?'a':'b'}/pull/${n}`;
function makeFixture(large){
 const history=large==='history';
 const groups=[],all=[],list=[],agents=[],hosts=[{name:null,layout:'ready'},{name:'peer',layout:'ready'}],statuses=new Map();
 function add(s,n,options={}){
  const tab=`${n}-tab`,pane=`${n}-pane`,cwd=`/fixture/${n.split('/').at(-1)}`;
  s.tabs.push({id:tab,active:s.tabs.length===0,name:'1'});all.push({tab,pane,terminal:n,cwd,app:'codex'});list.push({address:n,cwd,state:'live',labels:options.labels??{}});
  if(options.agent)agents.push({address:n,space:s.id,tab,pane,app:'codex'});
 }
 for(const machine of [null,'peer']){
  const q=n=>machine?`${machine}/${n}`:n;
  const owner={id:q('coordinator'),machine,active:!machine,tabs:[]},child={id:q('fm-crew-home'),machine,tabs:[]},other={id:q('misc'),machine,tabs:[]};groups.push(owner,child,other);
  add(owner,q('owner'),{labels:{'custom.crew.home':'1'},agent:true});
  const tasks=[];
  for(let i=0;i<(machine?5:8);i++){
   const n=`worker${i}`;add(child,q(n),{labels:{'crew.task':n,'crew.home':'home','herdr.space':'fm-crew-home'},agent:true});tasks.push({id:n,terminal:n,state:'working',pr:i<3&&!machine?url(i+1):null});
  }
  for(let i=0;i<15;i++)add(other,q(`shell${i}`));
  if(history){for(let i=0;i<200;i++)tasks.push({id:`archive${i}`,state:'closed',terminal:null,pr:`https://github.com/fixture/archive${i%16}/pull/${i+4}`});}
  statuses.set(machine,{home:`C:/fixture/${machine??'local'}`,owner:{terminal:'owner',live:true},tasks});
 }
 return {groups,all,list,agents,hosts,statuses};
}
async function probe(large){
 const {groups,all,list,agents,hosts,statuses}=makeFixture(large);
 const state={'custom.plugins':{crew:{enabled:true},git:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
 const native=(name,value)=>()=>phase('topologyMs',()=>{hit(name);hit('nativeRecords',value.length);return structuredClone(value);});
 const host={props:()=>null,theme:()=>color,settings:()=>({zoom:1.3}),spaces:native('spaces',groups),panes:native('panes',all),terminals:native('terminals',list),agents:native('agents',agents),machines:native('machines',hosts),focused:()=>null,
  openOverlay(){},closeOverlay(){},home:()=>'/home/fixture',layout:()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]}), shared:k=>{hit('sharedReads');return state[k];},setShared:(k,v)=>{hit('sharedWrites');state[k]=v;}, checking:()=>false,
  exec:()=>{hit('exec');return new Promise(()=>{});},hc:()=>{throw Error('No live IO');}};
 const json={parse:JSON.parse,stringify(...a){return phase('jsonMs',()=>{const s=JSON.stringify(...a);hit('jsonCalls');hit('jsonChars',s?.length??0);return s;});}};
 const t0=performance.now();
 const {Main,facts,AgentLinks,fleet}=await loadMod({root,mod:'custom-changes',host,globals:{JSON:json},modules:{
  ...Object.fromEntries(['context','providers','validation','providers/a1','providers/claude-code'].map(n=>[`integration/agent-context/${n}.js`,`src/integration/agent-context/${n}.js`])), 'terminal-labels.js':'src/integration/herdr/terminal-labels.js','space-color-state.js':'src/shared/space-color-state.js','main.js':'src/plugins/git/mod/main.js','gpui-kit':{View:class{},div:element,svg,Scrollbar:{vertical:id=>element().scrollbar_for(id)}},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},'panel-state.js':{changePanel(){},panelSource:()=>null,registerPanelSource(){}},'panel-pin.js':{panelPin:element},'sidebar-title.js':{sidebarTitle:element},'settings-dialog.js':{openSettings(){}},
  'notices.js':{GitNotices:class{sync(){hit('noticeCalls');return null;}presentation(){return null;}stop(){}}}},
  entry:'export {default as Main} from "./main.js"; export * as facts from "./pulls.js"; export {AgentLinks} from "./agent-links.js";export * as fleet from "./plugins/crew/fleet.js";'});
 const loadMs=performance.now()-t0;
 const jobs=[];
 const cx={spawn(fn){const handle={done:false,is_done(){return this.done;},cancel(){this.done=true;}};jobs.push(Promise.resolve().then(()=>fn(cx)).finally(()=>handle.done=true));return handle;},notify(){},timer:{after:timer,every:timer}};
 fleet.refreshFleets(cx,machine=>Promise.resolve(JSON.stringify(statuses.get(machine))));
 while(jobs.length)await Promise.all(jobs.splice(0));
 assert.equal(fleet.fleetPullContext('coordinator').links.length,large==='history'?203:3);
 for(const entry of Object.values(state[fleet.FLEET_KEY].entries))for(const task of entry.status.tasks){const value=task.state;Object.defineProperty(task,'state',{get(){hit('crewTaskStateReads');return value;}});}
 const view={...cx,spawn:()=>({is_done:()=>false,cancel(){}})};
 const p=new Main();p.view='open';p.resetRepository();p.agentLinks=new AgentLinks(frame=>p.shown(frame),frame=>frame?.epoch??p.readEpoch());
 p.foldedRepositories=new Set();p.sectionEntry=true;
 for(const name of ['captureInput','syncAggregate','renderAggregate','repositorySections','syncChecksFallback','taskSections']){
  const method=p[name];if(method)p[name]=function(...args){return phase(`${name}Ms`,()=>method.apply(this,args));};
 }
 // Settle existing data without starting fake transport; retain real reconciliation and view builders.
 const paint=()=>p.render(view);
 steps={};const [firstMs]=time(paint);const firstWork=steps;steps=null;
 assert.equal(p.aggregate.entries.size,large==='history'?203:3);
 p.aggregate.clearPending();p.aggregate.loadingWake=null;
 for(const e of p.aggregate.entries.values()){
  e.dirty=false;
  if(e.link.number<=3)e.pr={...facts.pullRow({number:e.link.number,title:`PR ${e.link.number}`,state:'OPEN'},'fixture'),key:e.link.key,repo:e.link.repo};
  else {e.pr={...facts.pullRow({number:e.link.number,title:'Old',state:'CLOSED'},'fixture'),key:e.link.key,repo:e.link.repo};e.completedAt=Date.now();}
 }
 p.aggregate.rememberCounts();
 let tree=paint();const countRows=tree=>nodes(tree).filter(n=>/^pr-(?:fixture\/[ab]#)?[123]$/.test(n.attrs?.id?.[0]??'')).length;
 assert.equal(countRows(tree),3);
 for(let i=0;i<12;i++)paint();
 let out=[];
 for(let i=0;i<70;i++){
  steps=Object.create(null);
  const [ms,tree]=time(paint);const s=steps;steps=null;
  assert.equal(countRows(tree),3);
  out.push({ms,...s,elements:nodes(tree).length});
 }
 const summarize=out=>Object.fromEntries(Object.keys(out[0]).map(k=>{const a=out.map(x=>x[k]).sort((a,b)=>a-b);return [k,[a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)],a.at(-1)].map(n=>Number(n.toFixed(3)))];}));
 const [awayMs]=time(()=>{groups[0].active=false;groups[1].active=true;return paint();});
 const [backMs,back]=time(()=>{groups[1].active=false;groups[0].active=true;return paint();});
 assert.equal(countRows(back),3,'The first warm return paints all three rows');
 return {size:large,agents:agents.length,terminals:list.length,storedTasks:[...statuses.values()].reduce((acc,s)=>acc+s.tasks.length,0),loadMs,firstMs,firstWork,awayMs,backMs,backRows:countRows(back),warm:summarize(out)};
}
const gc=[];const observer=new PerformanceObserver(list=>gc.push(...list.getEntries().map(e=>e.duration)));observer.observe({entryTypes:['gc']});
const lean=await probe('lean'),fleet=await probe('history');
if(check){
 for(const field of ['spaces','panes','terminals','agents','machines','nativeRecords','crewTaskStateReads','jsonCalls','noticeCalls','elements']) {
  assert.deepEqual(fleet.warm[field],lean.warm[field],`Warm ${field} does not grow with closed task history`);
 }
 assert.ok(fleet.warm.jsonChars[2]<=lean.warm.jsonChars[2]*1.1,'The frame serializes compact revisions, not all links');
 assert.ok(fleet.firstWork.noticeCalls<=2,'Cold hidden history does not start one notice check per repository');
 assert.equal(fleet.firstWork.crewTaskStateReads,lean.firstWork.crewTaskStateReads);
}
console.log(JSON.stringify({lean,fleet},null,2));
await new Promise(r=>setImmediate(()=>setImmediate(r)));observer.disconnect();console.log(JSON.stringify({gcEvents:gc.length,maxGcMs:Math.max(0,...gc)}));
