// Exercise the real panel and Crew provider. Count shared requests after
// draining paint work, not just calls made synchronously in render.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {retryFrame} from '../src/plugins/git/mod/frame-recovery.js';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,nodes,svg,Popover} from './support/choice-menu.mjs';
import {githubInvocation} from './support/github-read.mjs';
import {t} from './support/git-row.mjs';

async function fixture(mode,{slow=false,visible=true}={}){
  const folder=mode==='folder',parent='coordinator',child='fm-crew-home',repo='fixture/repo',url=`https://github.com/${repo}/pull/46`;
  let now=100000,writes=0,verifications=0,discoveries=0,selected=folder?child:parent,pending=null,failRecorded=false;
  const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
  const storage=new Map(mode==='all'?[['custom.git.coordinator.scope','{"version":1,"revision":1,"scope":"all"}']]:[]);
  const spaces=()=>[{id:parent,active:selected===parent,tabs:[{id:'owner-tab',active:true}]},{id:child,active:selected===child,tabs:[{id:'worker-tab',active:true}]}];
  const panes=[{tab:'owner-tab',pane:'owner-pane',terminal:'owner',cwd:'/crew'},{tab:'worker-tab',pane:'worker-pane',terminal:'worker',cwd:'/work',branch:'fixture',app:'a1'}];
  const terminals=[{address:'owner',state:'live',labels:{'custom.crew.home':'1'}},{address:'worker',state:'live',labels:{'crew.task':'task','crew.home':'home','herdr.space':child,'crew.kind':'ship','crew.pr':url}}];
  const status={home:'/fixture/.crew',owner:{terminal:'owner',live:true},tasks:[{id:'task',terminal:'worker',state:'working',pr:slow?null:url}]};
  if(slow)delete terminals[1].labels['crew.pr'];
  const row={number:46,url,title:'Fixture pull',state:'OPEN',isDraft:false,headRefName:'fixture',createdAt:'2026-01-01T00:00:00Z',commits:{nodes:[]}};
  const yes=stdout=>({code:0,stdout,stderr:''});
  const host={shared:key=>state[key],setShared(key,value){if(key==='custom.fleet.request'&&JSON.stringify(state[key])!==JSON.stringify(value))writes++;state[key]=value;},
    spaces,panes:()=>panes,terminals:()=>terminals,machines:()=>[{name:null,layout:'ready'}],
    agents:()=>[{address:'worker',space:child,tab:'worker-tab',pane:'worker-pane',app:'a1'}],focused:()=>({...(selected===child?panes[1]:panes[0]),space:selected}),
    checking:()=>false,home:()=>'/fixture',appHome:()=>'/fixture/app',props:()=>null,theme:()=>t,settings:()=>({zoom:1,reduced_motion:false}),window:()=>({platform:'linux'}),
    layout:()=>({id:'panel',hidden:!visible,children:[{id:'panel-body',active:'changes'}]}),notify(){},closeOverlay(){},openOverlay(){assert.fail('No overlay in read fixture');},readTextFile:async()=>null,writeTextFile:async()=>{},run(){assert.fail('No action in read fixture');},
    hc:async args=>{
      if(args[0]==='read')return yes('{}');assert.equal(args[0],'exec');
      const discover=args.at(-1).includes("'--discover-prs'");assert.equal(pending,null,'One fleet transport at a time');
      if(discover)discoveries++;else verifications++;
      if(slow&&!discover)await new Promise(resolve=>pending={resolve,at:now+1500});
      const failure=!discover&&failRecorded;if(failure)failRecorded=false;
      const payload=discover&&slow?{...status,prDiscovery:{version:1},tasks:[{...status.tasks[0],prDiscovery:{status:'known',url,source:'github',reason:null}}]}:status;
      return yes(JSON.stringify({code:failure?1:0,stdout:Buffer.from(JSON.stringify(payload)).toString('base64'),stderr:''}));
    },
    exec:async(command,args,options)=>{
      const call=githubInvocation(command,args,options),a=call.args,query=a.find(val=>val.startsWith('query='))??'';
      if(command==='git')return yes({config:`remote.origin.url https://github.com/${repo}`,'rev-parse':'/work','symbolic-ref':'fixture'}[a[0]]);
      if(a[0]==='repo')return yes(JSON.stringify({nameWithOwner:repo}));
      const repository={nameWithOwner:repo,pr46:row,open:{totalCount:1},closed:{totalCount:0}};
      if(query.includes('pullRequests(first:'))repository.pullRequests={nodes:[row],totalCount:1,pageInfo:{hasNextPage:false}};
      return yes(JSON.stringify({data:{repository}}));
    }};
  const jobs=[],timers=[];
  const cx={notify(){},focus_handle:()=>({focus(){}}),spawn(fn){
    const task={done:false,is_done(){return this.done;},cancel(){this.done=true;}};
    jobs.push(Promise.resolve(fn(cx)).finally(()=>task.done=true));return task;
  },timer:{after(ms,fn){const timer={ms,fn,is_done:()=>false,cancel(){this.cancelled=true;}};timers.push(timer);return timer;},
    every(ms,fn){return this.after(ms,fn);}}};
  const drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
  const load=(mod,entry)=>loadMod({mod,host,globals:{
    Date:class extends Date{static now(){return now;}},localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},sessionStorage:new Map(),
  },modules:{'gpui-kit':{View:class{},div:element,svg},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{},Toggle:{new:element},InputState:{},set_theme(){}},
    'terminal-labels.js':'src/integration/herdr/terminal-labels.js','identity.js':'src/integration/herdr/identity.js',
    ...Object.fromEntries(['context','providers','validation','providers/a1','providers/claude-code'].map(name=>[`integration/agent-context/${name}.js`,`src/integration/agent-context/${name}.js`]))},
  entry});
  const git=await load('custom-changes','export {default as Git} from "./main.js"; export {pluginEvent,pluginPullContext} from "./plugins.js";');
  const owner=slow?await load('custom-spaces','export {pluginEvent} from "./plugins.js";'):git;
  const service=()=>owner.pluginEvent('spaces.refresh',{cx});
  if(!slow){service();await drain();}
  const view=new git.Git();view.init(null,cx);
  const draw=()=>{
    const tree=view.render(cx);
    for(const node of nodes(tree))if(/^git-work-/.test(node.attrs.id?.[0]??''))node.attrs.on_size_change[0]({width:1,height:1},cx);
    return tree;
  };
  const paint=async()=>{const tree=draw();await drain();return tree;};
  const step=async({refresh=false,pulse=false,paint=true}={})=>{
    now+=250;
    if(pending?.at<=now){const finished=pending;pending=null;finished.resolve();}
    service();if(visible&&paint)draw();
    if(pulse)view.contextPulse.fn(cx);
    if(refresh)view.requestRefresh(cx);
    for(let i=0;i<100;i++)await Promise.resolve();
  };
  return {view,paint,step,drain,pluginPullContext:git.pluginPullContext,service,parent,child,repo,
    servicePulse:notify=>view.taskPulse.fn({...cx,notify}),abort:()=>vm.runInNewContext('view.render(cx)',{view,cx},{timeout:25}),
    get writes(){return writes;},get verifications(){return verifications;},get discoveries(){return discoveries;},
    advance:ms=>now+=ms,time:()=>now,changeHome:async home=>{status.home=home;owner.pluginEvent('spaces.refresh',{cx,force:true});await drain();},setVisible:shown=>visible=shown,select:space=>selected=space,failOnce:()=>failRecorded=true,
    close:async()=>{if(pending){const finished=pending;pending=null;finished.resolve();}await drain();view.close();await drain();}};
}

for(const mode of ['current','all','folder']){
  const f=await fixture(mode),{view,paint,pluginPullContext,parent,child,repo}=f;
  for(let i=0;i<5;i++)await paint();
  if(mode==='folder')assert.equal(view.pulls.open?.[0]?.number,46);
  else assert.deepEqual(Array.from(view.aggregate.presentationRows('open'),pr=>pr.number),[46]);
  assert.ok(pluginPullContext(parent));
  assert.ok(f.writes>0,'An actual lifecycle transition dispatched provider demand');
  const before=f.writes,reads=f.verifications;
  for(let i=0;i<5;i++){f.advance(1100);await paint();}
  assert.equal(f.writes,before,`${mode}: five unchanged paints and their queued work do not renew shared fleet demand`);
  assert.equal(f.verifications,reads);

  f.advance(31000); // Simulate a suspended event loop: no paint or owner tick serviced the timeout.
  assert.equal(pluginPullContext(parent),null,'Proof really expired before recovery');
  assert.equal(view.contextPulse.ms,10000);
  await f.step({pulse:true,paint:false});await f.drain(); // Existing lifecycle wakes without another paint.
  assert.ok(f.verifications>reads&&f.writes>before);
  assert.ok(pluginPullContext(parent),'The new lifecycle request re-verifies the owner');

  if(mode!=='folder'){
    const cached=view.agentLinks.entries.get('worker');assert.equal(cached?.canonicalRepo,repo);
    f.advance(31000);await paint();
    assert.equal(view.aggregate.context.stale,true);
    assert.equal(view.agentLinks.entries.get('worker'),cached,'A stale paint cannot prune last-good worker routing');
    f.select(child);await paint();assert.ok(view.agentLinks.entries.has('worker'));
  }
  await f.close();
}

// No recorded PR; replay the real owner/consumer lifecycle for 92 virtual seconds.
{
  const f=await fixture('current',{slow:true});let first;
  for(let turn=0;turn<=368;turn++){
    await f.step({refresh:turn>0&&turn%20===0,pulse:turn>0&&turn%40===0});
    if(!first&&f.view.aggregate?.presentationRows('open').some(pr=>pr.number===46))first=turn+1;
  }
  assert.ok(first&&first<20,'Discovery-only PR appears before the next manual Refresh');
  assert.ok(f.verifications>=18&&f.discoveries>=1,'Slow forced verification does not starve discovery');
  await f.close();
}
for(const order of ['due-during-recorded','first-verification-fails','hide-then-show']){
  const f=await fixture('current',{slow:true,visible:order!=='due-during-recorded'});
  if(order==='first-verification-fails')f.failOnce();
  await f.step();assert.equal(f.verifications,1);assert.equal(f.discoveries,0);
  if(order==='due-during-recorded')f.setVisible(true); // A new demand joins the running verification.
  if(order==='hide-then-show'){
    f.setVisible(false);
    for(let i=0;i<12;i++)await f.step();
    assert.equal(f.discoveries,0,'The still-live lease does not admit discovery while hidden');
    f.setVisible(true);
  }
  for(let i=0;i<35;i++)await f.step({pulse:i===0});
  assert.ok(f.view.aggregate.presentationRows('open').some(pr=>pr.number===46),`${order}: the same bounded demand recovers automatically`);
  assert.equal(f.discoveries,1,`${order}: one successful discovery consumes the due work`);
  if(order==='first-verification-fails')assert.equal(f.verifications,2,'A failed prefix obeys retry timing and does not consume discovery');
  await f.close();
}
// A failed task flush cannot suppress a due render retry. No successful paint
// or size callback can run between the abort and this lifecycle pulse.
{
  const f=await fixture('current'),p=f.view;let wakes=0;
  await f.paint();
  p.renderPanel=vm.runInNewContext('(function () { for (;;) {} })');
  assert.throws(f.abort,{code:'ERR_SCRIPT_EXECUTION_TIMEOUT'});
  assert.ok(p.renderAttempt);
  const flush=p.taskTurns.flush;p.taskTurns.flush=()=>{throw Error('fixture flush failure');};
  f.advance(1000);
  assert.throws(()=>f.servicePulse(()=>wakes++),/fixture flush failure/);
  assert.equal(wakes,1);
  p.taskTurns.flush=flush;
  await f.close();
}

// Native selection is unchanged when Crew verifies a replacement home.
{
  const f=await fixture('current'),p=f.view;
  await f.paint();
  const old=f.pluginPullContext(f.parent).scope,renderPanel=p.renderPanel;
  p.renderPanel=vm.runInNewContext('(function () { for (;;) {} })');
  let wakes=0;
  const abort=()=>assert.throws(f.abort,{code:'ERR_SCRIPT_EXECUTION_TIMEOUT'});
  const pulse=ms=>{f.advance(ms);retryFrame(p,{notify:()=>wakes++},f.time());};
  abort();pulse(1000);abort();pulse(2000);abort();pulse(4000);
  assert.equal(wakes,3);
  await f.changeHome('/fixture/replacement');
  assert.notEqual(f.pluginPullContext(f.parent).scope,old);
  abort();assert.ok(p.renderAttempt.identified);pulse(1000);
  assert.equal(wakes,4,'The verified replacement home gets its own retry budget');
  p.renderPanel=renderPanel;await f.close();
}

// A pulse after a completed force may renew inventory, not force the owner
// again under the new general request ID.
{
  const f=await fixture('current');
  await f.paint();f.advance(9250);
  await f.step({refresh:true});await f.drain();
  await f.step();await f.drain();
  await f.step();await f.drain();
  const reads=[f.verifications,f.discoveries],writes=f.writes;
  await f.step({pulse:true,paint:false});await f.drain();
  await f.step();await f.drain();
  assert.ok(f.writes>writes,'The pulse really renews the recent inventory request');
  assert.deepEqual([f.verifications,f.discoveries],reads,'Renewal cannot replay the consumed manual force');
  await f.close();
}
console.log('PASS no paint-driven fleet demand, slow recorded/force races, failure recovery, hidden admission, one discovery, retained stale routing and no force replay');
