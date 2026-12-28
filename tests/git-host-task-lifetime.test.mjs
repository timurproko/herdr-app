// Count adopted script tasks, scheduler timers and held IO independently.
// This models the 0.1.21 scheduler; it does not attach to an installed view.
import assert from 'node:assert/strict';
import {rowHarness,nodes,find,words} from './support/git-row.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {servicePanelTasks} from '../src/plugins/git/mod/task-turns.js';
import {createExecAdmission} from '../src/integration/herdr/exec-admission.js';

const spin=async()=>{for(let i=0;i<180;i++)await Promise.resolve();};
let h;
const modules={'location.js':{location:()=>h.place,namedPullNumber:()=>null},'agent-links.js':'src/plugins/git/mod/agent-links.js','directory.js':'src/ui/directory.js',
  'terminal-labels.js':'src/integration/herdr/terminal-labels.js','plugins/git/ci-footer.js':'src/plugins/git/ci-footer.js',
  ...Object.fromEntries(['context','providers','validation','providers/a1','providers/claude-code'].map(name=>[`integration/agent-context/${name}.js`,`src/integration/agent-context/${name}.js`])),
  'plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>null,pluginEvent(){}},
  'webhooks.js':{GitWebhooks:class{sync(){}stop(){}retryNow(){}}},
  'notices.js':{GitNotices:class{sync(){return null;}presentation(){return null;}stop(){}retryNow(){}}}};

let now=Date.now(),epoch=0,folder='/selected',visible=true,dirty=false,building=false,external=0,checked=false,title='Initial synthetic PR';
let peak=0,banner=null,painted,held=[],listReads=0,stateReads=0,pressureRefusals=0;
const active=new Set(),timers=new Set(),failures=[],ledger=new Map();
const date=class extends Date{static now(){return now;}};
const admit=createExecAdmission({read:k=>ledger.get(k),write:(k,v)=>ledger.set(k,v),now:()=>now,sleep:async()=>{throw Error('Healthy foreground must not wait behind discovery');}});
const agencies=()=>Array.from({length:48},(_,i)=>({address:`w${i}`,space:'workers',tab:`t${i}`,app:'claude-code'}));
const cwd=i=>`/synthetic/${epoch}/${i}`;
const exec=(command,args,options)=>admit(async()=>{
  assert.equal(building,false,'No transport starts inside the render');
  if(command==='git'){
    if(args[0]==='config')return new Promise(resolve=>held.push(resolve));
    return {code:0,stdout:args[0]==='rev-parse'?options.cwd:'main'};
  }
  if(args[0]==='repo')return {code:0,stdout:JSON.stringify({nameWithOwner:'example/sample'})};
  const query=args.find(arg=>arg.startsWith('query='))??'',pr=raw(7,'example/sample');pr.title=title;
  pr.commits={nodes:[{commit:{oid:pr.headRefOid,statusCheckRollup:{state:checked?'SUCCESS':'PENDING',contexts:{nodes:[{name:'CI',status:checked?'COMPLETED':'IN_PROGRESS',conclusion:checked?'SUCCESS':null}],pageInfo:{hasNextPage:false}}}}}]};
  const repository={open:{totalCount:1},closed:{totalCount:0}};
  if(query.includes('pullRequests(first:')){listReads++;repository.pullRequests={nodes:query.includes('states:[OPEN]')?[pr]:[],totalCount:query.includes('states:[OPEN]')?1:0,pageInfo:{endCursor:null,hasNextPage:false}};}
  else {stateReads++;repository.pr7=pr;}
  return {code:0,stdout:JSON.stringify({data:{repository}})};
},[command,args],options);
h=await rowHarness({scope:'all',globals:{Date:date},modules,host:{exec,hc:async()=>{throw Error('No external footer IO');},
  spaces:()=>[{id:'workers',tabs:agencies().map(agent=>({id:agent.tab,name:'1'}))}],agents:agencies,
  panes:()=>agencies().map((a,i)=>({terminal:a.address,pane:`p${i}`,tab:a.tab,cwd:cwd(i),branch:'topic'})),
  terminals:()=>agencies().map((a,i)=>({address:a.address,state:'live',cwd:cwd(i)})),machines:()=>[],focused:()=>null,home:()=>'/home/synthetic',
  shared:k=>k==='custom.git.presentation-generation'?epoch:0,setShared(){}}});
const p=h.panel;p.shown=()=>visible;p.aggregate=null;p.syncAggregate=()=>false;p.syncMotionPreference=()=>{};p.startLinkHover=()=>{};
Object.assign(h.place,{cwd:folder,space:'selected',terminal:'selected',app:'codex'});
function register(kind){
  assert.equal(building,false,'Rendering may describe, not register, host tasks');
  if(active.size+external>=1024){pressureRefusals++;throw new RangeError(`cx.${kind} exceeded the per-runtime outstanding host task limit of 1024`);}
  const task={kind,is_done:()=>!active.has(task),cancel(){active.delete(task);timers.delete(task);}};
  active.add(task);peak=Math.max(peak,active.size);return task;
}
const timer=(delay,fn,repeating)=>{const task=register('timer');Object.assign(task,{due:now+delay,delay,fn,repeating});timers.add(task);return task;};
const cx={notify(){dirty=true;},focus_handle:()=>({focus(){}}),sleep:async()=>{},spawn(fn){
  const task=register('spawn(fn)');Promise.resolve(fn(cx)).then(()=>task.cancel(),error=>{failures.push(error);task.cancel();});return task;
},timer:{after:(ms,fn)=>timer(ms,fn,false),every:(ms,fn)=>timer(ms,fn,true)}};
function paint(){
  building=true;let tree;
  try{tree=p.render(cx);}catch(error){banner=error.message;return;}finally{building=false;}
  banner=null;painted=tree;
  for(const node of nodes(tree))if(/^git-work-/.test(node.attrs?.id?.[0]??''))node.attrs.on_size_change[0]({width:1,height:1},cx);
}
async function advance(ms,{paintFrames=true}={}){
  now+=ms;
  for(const task of [...timers])if(!task.is_done()&&task.due<=now){
    if(task.repeating)task.due=now+task.delay;else task.cancel();
    task.fn(cx);
  }
  for(let turn=0;turn<8;turn++){
    await spin();if(!paintFrames||!dirty||!visible)break;
    dirty=false;paint();
  }
}
const rowText=()=>words(find(painted,'pr-7')).join(' ');
p.init({},cx);paint();await advance(301);assert.match(rowText(),/Initial synthetic PR/);
assert.equal(held.length,2,'A large sweep admits at most two hung discovery transports');
assert.ok(listReads>0);
const statesBefore=stateReads;
assert.equal(p.pulls.open[0].checks?.pending,1);
assert.ok(p.checksFallback?.wakeup,'The loaded pending PR arms a check wake');
const checksDue=p.checksFallback.wakeup.due;
for(let i=0;i<4;i++)await advance(10000);
checked=true;await advance(checksDue-now+1);
assert.ok(stateReads>statesBefore,'The completion-driven checks scheduler reads the selected repository while discovery is still hung');
assert.equal(p.pulls.open[0].checks.label,'1/1');assert.equal(held.length,2);

for(let cycle=1;cycle<=100;cycle++){
  epoch++;folder=`/selected-${cycle%5}`;h.place.cwd=folder;
  title=`Synthetic update ${cycle}`;
  if(cycle%5===0){visible=false;await advance(101);visible=true;}
  if(cycle%4===0)p.setView('closed',cx);else p.setView('open',cx);
  dirty=true;await advance(1001);
  p.requestRefresh(cx);await advance(101);
  assert.equal(held.length,2,'Generation or visibility changes must not recycle a hung native slot');
  assert.ok(active.size<=12,`cycle ${cycle}: live scheduler tasks=${active.size}`);
  if(cycle%4!==0)assert.match(rowText(),new RegExp(`Synthetic update ${cycle}\\b`),'Healthy navigation and manual refresh did not wait for discovery');
}
assert.ok(peak<=18,`Combined live spawn/timer peak was ${peak}`);
assert.equal(pressureRefusals,0);

// Model a last-good native frame under *external* task pressure. The existing
// heartbeat must service denied registration and invalidate that frame after
// capacity returns; no hand-fired layout callback or panel reopen is allowed.
p.setView('open',cx);await advance(101);
const beforePressure=listReads;external=1024-active.size;
try {cx.spawn(()=>{});}catch(error){banner=error.message;}
title='Automatically recovered PR';p.requestRefresh(cx);
await advance(301,{paintFrames:false});assert.match(banner,/outstanding host task limit/);assert.equal(listReads,beforePressure);
assert.ok(pressureRefusals>=2,'The counted runtime refused the refresh registration too');
external=0;await advance(101);assert.equal(banner,null);assert.ok(listReads>beforePressure);
assert.match(rowText(),/Automatically recovered PR/);assert.equal(held.length,2,'Recovery did not require discovery to finish');
assert.deepEqual(failures,[]);
p.close();for(const release of held)release({code:0,stdout:''});await spin();
assert.equal(active.size,0,'Closing cancels the pulse and remaining owned handles');
console.log(`PASS Git host pressure: ${peak} live tasks/timers, ${held.length} held discovery transports, ${listReads} list reads, ${stateReads} state/detail reads`);

for(const scope of ['tasks','all']) {
 const f=await fixture({queryFaithful:true});
 if(scope==='all')f.folds.storage.setItem('custom.git.coordinator.scope',JSON.stringify({version:1,scope}));
 f.data.clear();f.data.set(1,raw(1,'example/a'));f.data.set(2,raw(2,'example/b'));f.links();
 f.render();await f.drain();f.render();await f.drain();
 const gates=[];let peakTimers=0,peakTasks=0;
 const sample=()=>{peakTasks=Math.max(peakTasks,f.tasks.filter(task=>!task.is_done()).length);peakTimers=Math.max(peakTimers,f.timers.filter(timer=>!timer.cancelled).length);};
 for(let cycle=1;cycle<=180;cycle++){
  const gate=f.hold(call=>call.repo==='example/a');f.p.requestRefresh(f.cx);sample();await spin();if(gate.release)gates.push(gate);
  await f.advance(60001,{settle:false});await spin();
  if(cycle%10===0){f.setShown(false);f.render();f.context.scope=`scope-${cycle}`;f.setShown(true);f.render();await spin();if(gate.release&&!gates.includes(gate))gates.push(gate);}
  sample();
 }
 assert.equal(gates.length,2,'The same unresolved repository cannot fill the native budget across retries');
 assert.ok(peakTasks<=4,`${scope} adopted tasks: ${peakTasks}`);assert.ok(peakTimers<=4,`${scope} timers: ${peakTimers}`);
 assert.ok(f.p.aggregate.entries.get('example/b#2')?.pr,'A healthy sibling loads even while a fresh coordinator scope waits for complete publication');
 // The latest unstarted gate has no native work. Keep it from withholding the recovery request.
 f.hold(()=>false);
 for(const gate of gates)gate.release();await f.drain();
 await f.advance(60001);f.render();await f.drain();
 assert.equal(f.p.aggregate.presentationRows('open').length,2,'The owned retry restores rows automatically');
 console.log(`PASS ${scope} coordinator: 180 deadline/refresh cycles, ≤${peakTasks} adopted tasks, ≤${peakTimers} timers, ${gates.length} held transports`);
}
