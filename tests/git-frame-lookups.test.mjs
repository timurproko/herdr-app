// Whole ordinary-panel frames with the real location and AgentLinks modules:
// native identity lookups per frame are constant, independent of rows and agents.
import assert from 'node:assert/strict';
import {rowHarness,find} from './support/git-row.mjs';

const tick=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
const real={'location.js':'src/plugins/git/mod/location.js','agent-links.js':'src/plugins/git/mod/agent-links.js',
  'directory.js':'src/ui/directory.js','terminal-labels.js':'src/integration/herdr/terminal-labels.js','plugins/git/ci-footer.js':'src/plugins/git/ci-footer.js',
  'integration/agent-context/context.js':'src/integration/agent-context/context.js','integration/agent-context/providers.js':'src/integration/agent-context/providers.js',
  'integration/agent-context/validation.js':'src/integration/agent-context/validation.js','integration/agent-context/providers/a1.js':'src/integration/agent-context/providers/a1.js',
  'integration/agent-context/providers/claude-code.js':'src/integration/agent-context/providers/claude-code.js'};

async function measure(rows,agentCount,zoom) {
  const reads={},count=(name,value)=>{reads[name]=(reads[name]??0)+1;return value;};
  const spaces=[{id:'local',active:true,machine:null,tabs:[{id:'sel-tab',active:true,name:'1'}]},{id:'pc2-space',machine:'pc2',tabs:[]}];
  const panes=[{terminal:'sel',pane:'sel-pane',tab:'sel-tab',cwd:'/repo',focused:true,branch:'feature',app:'codex'}];
  const agents=[{address:'sel',space:'local',tab:'sel-tab',app:'codex'}];
  const terminals=[{address:'sel',cwd:'/repo',state:'live',labels:{'crew.kind':'ship','crew.pr':'https://github.com/owner/repo/pull/3'}}];
  for(let i=0;i<agentCount;i++) {
    const remote=i%2===1,address=remote?`pc2/w${i}`:`w${i}`,space=remote?'pc2-space':'local',tab=`${address}-tab`;
    agents.push({address,space,tab,app:'claude-code'});panes.push({terminal:address,pane:`${address}-pane`,tab,cwd:`/repo/w${i}`,branch:`b${i}`});
    spaces.find(s=>s.id===space).tabs.push({id:tab,name:'1'});
    terminals.push({address,cwd:`/repo/w${i}`,state:'live',labels:{'crew.kind':'ship','crew.pr':`https://github.com/owner/repo/pull/${i%rows+1}`}});
  }
  let rendering=false,renderReads=0;
  const pending=()=>{if(rendering)renderReads++;return new Promise(()=>{});};
  const h=await rowHarness({scope:'all',host:{spaces:()=>count('spaces',spaces),panes:()=>count('panes',panes),terminals:()=>count('terminals',terminals),
    agents:()=>count('agents',agents),focused:()=>count('focused',null),machines:()=>count('machines',[{name:'pc2',layout:'ready'}]),
    home:()=>count('home','/home/test'),shared:()=>null,setShared(){},exec:pending,hc:pending,
    layout:()=>count('layout',{id:'panel',children:[{id:'panel-body',active:'changes'}]})},
    modules:{...real,'panel-state.js':{changePanel(){},panelSource:()=>count('heldSource',null)},'plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>null,pluginEvent(){}},
      'notices.js':{GitNotices:class{sync(){return null;}stop(){}retryNow(){}}}}});
  const p=h.panel;h.setZoom(zoom);p.sectionEntry=true;
  h.cx.timer={after:()=>({cancel(){}}),every(){}};h.cx.sleep=()=>new Promise(()=>{});
  p.aggregate.sync=()=>false;p.agentLinks=new h.AgentLinks(frame=>p.shown(frame),frame=>frame?.epoch??p.readEpoch());
  p.pulls.open=Array.from({length:rows},(_,i)=>h.facts.pullRow({number:i+1,title:'Known PR '+(i+1),state:'OPEN'}));
  p.pullsAt.open=Date.now();p.counts={open:rows,closed:0};p.commitRepository();
  // Fresh discovery facts for every agent, as a warm panel has them.
  const snapshot=p.agentLinks.presentationSnapshot();
  for(const agent of snapshot.liveAgents)for(const target of p.agentLinks.targetsAt(agent.address,snapshot))p.agentLinks.entries.set(agent.address,{...target,at:Date.now()});
  // Background discovery belongs to the post-render turn, never the frame.
  let renderDemand=0,turnDemand=0;
  const refresh=p.agentLinks.refresh.bind(p.agentLinks);p.agentLinks.refresh=(...args)=>{if(rendering)renderDemand++;else turnDemand++;return refresh(...args);};
  const paint=()=>{rendering=true;try{return h.render(()=>p.render(h.cx));}finally{rendering=false;}};
  paint();await tick();paint();await tick();
  for(const key of Object.keys(reads))delete reads[key];
  const tree=paint(),frameReads={...reads};
  // Steady state: the post-render controller turn starts nothing and does not
  // ask for another frame, so rendering cannot loop on its own read turn.
  let notifies=0;const notify=h.cx.notify;h.cx.notify=()=>{notifies++;};await tick();h.cx.notify=notify;
  return {reads:frameReads,renderReads,tree,notifies,renderDemand,turnDemand};
}

const samples=[];
for(const zoom of [1,1.3]) {
  const small=await measure(9,20,zoom),large=await measure(15,40,zoom);
  for(const [label,sample,rows] of [['9/20',small,9],['15/40',large,15]]) {
    assert.ok(find(sample.tree,'pr-1'),`${label}: the list is drawn`);
    assert.equal([...Array(rows).keys()].filter(i=>find(sample.tree,'pr-'+(i+1))).length,rows);
    for(const name of ['spaces','panes','terminals','agents','focused','machines','layout','heldSource'])
      assert.ok((sample.reads[name]??0)<=1,`${label} @${zoom}: ${name} read ${sample.reads[name]} times in one frame`);
    assert.equal(sample.reads.home??0,0,`${label}: Git resolves paths, not home-relative captions`);
    assert.equal(sample.renderReads,0,`${label}: no exec/hc dispatched synchronously during render`);
    assert.equal(sample.renderDemand,0,`${label}: render dispatches no agent discovery`);
    assert.ok(sample.turnDemand>0,`${label}: the post-render turn runs agent discovery`);
    assert.equal(sample.notifies,0,`${label}: the post-render read turn requests no frame when nothing is due`);
    samples.push({zoom,label,reads:sample.reads});
  }
  assert.deepEqual(large.reads,small.reads,'Per-frame lookups do not grow with rows or agents');
}
console.log(JSON.stringify(samples));
console.log('PASS whole ordinary frames read each native identity collection at most once, independent of rows and agents, at 100/130%');
