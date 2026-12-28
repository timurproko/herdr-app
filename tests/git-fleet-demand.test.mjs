// Exercise the real panel and Crew provider. Count shared requests after
// draining paint work, not just calls made synchronously in render.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,nodes,svg,Popover} from './support/choice-menu.mjs';
import {githubInvocation} from './support/github-read.mjs';
import {t} from './support/git-row.mjs';

for(const mode of ['current','all','folder']){
  const folder=mode==='folder',parent='coordinator',child='fm-crew-home',repo='fixture/repo',url=`https://github.com/${repo}/pull/46`;
  let now=100000,writes=0,verifications=0,selected=folder?child:parent;
  const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true}};
  const storage=new Map(mode==='all'?[['custom.git.coordinator.scope','{"version":1,"revision":1,"scope":"all"}']]:[]);
  const spaces=()=>[{id:parent,active:selected===parent,tabs:[{id:'owner-tab',active:true}]},{id:child,active:selected===child,tabs:[{id:'worker-tab',active:true}]}];
  const panes=[{tab:'owner-tab',pane:'owner-pane',terminal:'owner',cwd:'/crew'},{tab:'worker-tab',pane:'worker-pane',terminal:'worker',cwd:'/work',branch:'fixture',app:'a1'}];
  const terminals=[{address:'owner',state:'live',labels:{'custom.crew.home':'1'}},{address:'worker',state:'live',labels:{'crew.task':'task','crew.home':'home','herdr.space':child,'crew.kind':'ship','crew.pr':url}}];
  const status={home:'/fixture/.crew',owner:{terminal:'owner',live:true},tasks:[{id:'task',terminal:'worker',state:'working',pr:url}]};
  const row={number:46,url,title:'Fixture pull',state:'OPEN',isDraft:false,headRefName:'fixture',createdAt:'2026-01-01T00:00:00Z',commits:{nodes:[]}};
  const yes=stdout=>({code:0,stdout,stderr:''});
  const host={shared:key=>state[key],setShared(key,value){if(key==='custom.fleet.request'&&JSON.stringify(state[key])!==JSON.stringify(value))writes++;state[key]=value;},
    spaces,panes:()=>panes,terminals:()=>terminals,machines:()=>[{name:null,layout:'ready'}],
    agents:()=>[{address:'worker',space:child,tab:'worker-tab',pane:'worker-pane',app:'a1'}],focused:()=>({...(selected===child?panes[1]:panes[0]),space:selected}),
    checking:()=>false,home:()=>'/fixture',appHome:()=>'/fixture/app',props:()=>null,theme:()=>t,settings:()=>({zoom:1,reduced_motion:false}),window:()=>({platform:'linux'}),
    layout:()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]}),notify(){},closeOverlay(){},openOverlay(){assert.fail('No overlay in read fixture');},readTextFile:async()=>null,writeTextFile:async()=>{},run(){assert.fail('No action in read fixture');},
    hc:async args=>{if(args[0]==='read')return yes('{}');assert.equal(args[0],'exec');verifications++;return yes(JSON.stringify({code:0,stdout:Buffer.from(JSON.stringify(status)).toString('base64'),stderr:''}));},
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
  const {Git,pluginEvent,pluginPullContext}=await loadMod({mod:'custom-changes',host,globals:{
    Date:class extends Date{static now(){return now;}},localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},sessionStorage:new Map(),
  },modules:{'gpui-kit':{View:class{},div:element,svg},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{},Toggle:{new:element},InputState:{},set_theme(){}},
    'terminal-labels.js':'src/integration/herdr/terminal-labels.js','identity.js':'src/integration/herdr/identity.js',
    ...Object.fromEntries(['context','providers','validation','providers/a1','providers/claude-code'].map(name=>[`integration/agent-context/${name}.js`,`src/integration/agent-context/${name}.js`]))},
  entry:'export {default as Git} from "./main.js"; export {pluginEvent,pluginPullContext} from "./plugins.js";'});
  pluginEvent('spaces.refresh',{cx});await drain();
  const view=new Git();view.init(null,cx);
  const paint=async()=>{
    const tree=view.render(cx);
    for(const node of nodes(tree))if(/^git-work-/.test(node.attrs.id?.[0]??''))node.attrs.on_size_change[0]({width:1,height:1},cx);
    await drain();return tree;
  };
  for(let i=0;i<5;i++)await paint();
  if(folder)assert.equal(view.pulls.open?.[0]?.number,46);
  else assert.deepEqual(Array.from(view.aggregate.presentationRows('open'),pr=>pr.number),[46]);
  assert.ok(pluginPullContext(parent));
  assert.ok(writes>0,'An actual lifecycle transition dispatched provider demand');
  const before=writes,reads=verifications;
  for(let i=0;i<5;i++){now+=1100;await paint();}
  assert.equal(writes,before,`${mode}: five unchanged paints and their queued work do not renew shared fleet demand`);
  assert.equal(verifications,reads);

  now+=31000; // Simulate a suspended event loop: no paint or owner tick serviced the timeout.
  assert.equal(pluginPullContext(parent),null,'Proof really expired before recovery');
  assert.equal(view.contextPulse.ms,10000);
  view.contextPulse.fn(cx);await drain(); // Existing lifecycle wakes without a new render or user input.
  assert.ok(verifications>reads&&writes>before);
  assert.ok(pluginPullContext(parent),'The new lifecycle request re-verifies the owner');

  if(!folder){
    const cached=view.agentLinks.entries.get('worker');assert.equal(cached?.canonicalRepo,repo);
    now+=31000;await paint();
    assert.equal(view.aggregate.context.stale,true);
    assert.equal(view.agentLinks.entries.get('worker'),cached,'A stale paint cannot prune last-good worker routing');
    selected=child;await paint();assert.ok(view.agentLinks.entries.has('worker'));
  }
  view.close();await drain();
}
console.log('PASS unchanged Current/All/folder paints publish no fleet requests; expired proof re-verifies on the lifecycle and stale paint retains worker routing');
