// Linked hover between Git pull request rows and Agents rows: the shared record,
// AgentLinks.linkedAgents matching, Agents tinting/publishing and Git
// tinting/publishing. Made-up agents and pull requests only.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,svg,Popover,find} from './support/choice-menu.mjs';
import {rowHarness,t} from './support/git-row.mjs';

const KEY='custom.link.hover';
// Values built inside the mod's VM context compare by content.
const plain=value=>value==null?value:JSON.parse(JSON.stringify(value));
const store=new Map();let gitOn=true,gitHidden=false,width=268;const writes=[];
const tree=()=>({id:'root',children:[{id:'sidebar',size:{px:width}},{id:'panel',hidden:gitHidden,children:[{id:'panel-body',active:'changes'}]}]});
const sharedHost={shared:key=>store.get(key),setShared:(key,value)=>{writes.push([key,value]);store.set(key,value);},layout:tree};

// 1. The shared record.
const L=await loadMod({mod:'custom-agents',host:sharedHost,modules:{'plugins.js':{sidebarPanelEnabled:id=>id==='changes'&&gitOn}},entry:'export * from "./link-hover.js";'});
{
  const now=1_000_000;
  assert.equal(L.writeLinkHover('git:a',{source:'git',addresses:['b','a','a']},now),true);
  assert.deepEqual(plain(store.get(KEY)),{version:1,source:'git',token:'git:a',addresses:['a','b'],at:now});
  assert.equal(L.writeLinkHover('git:a',{source:'git',addresses:['a','b']},now+1000),false,'An unchanged record is not rewritten');
  assert.equal(L.writeLinkHover('git:a',{source:'git',addresses:['a','b']},now+L.LINK_HOVER_REFRESH),true,'A long still hover refreshes its age');
  assert.equal(L.readLinkHover('git',{now}),null,'A reader never sees its own source');
  assert.deepEqual(plain(L.readLinkHover('agents',{now:now+L.LINK_HOVER_REFRESH}).addresses),['a','b']);
  assert.equal(L.readLinkHover('agents',{now:now+L.LINK_HOVER_REFRESH+L.LINK_HOVER_MAX_AGE+1}),null,'Past the backstop age the record is ignored');
  gitOn=false;assert.equal(L.readLinkHover('agents',{now:now+L.LINK_HOVER_REFRESH}),null,'Git plugin disabled: ignored');gitOn=true;
  gitHidden=true;assert.equal(L.readLinkHover('agents',{now:now+L.LINK_HOVER_REFRESH}),null,'Git panel hidden: ignored');gitHidden=false;
  assert.equal(L.clearLinkHover({token:'agents:x'}),false,'Another writer cannot clear it');
  assert.equal(L.clearLinkHover({source:'agents'}),false);
  assert.equal(L.clearLinkHover({token:'git:a'}),true);assert.equal(store.get(KEY),null);
  store.set(KEY,'not a record');assert.equal(L.clearLinkHover({source:'git'}),false,'A malformed value is ignored, not cleared');
  assert.equal(L.readLinkHover('agents'),null);
  L.writeLinkHover('agents:z',{source:'agents',address:'pc2/t9'});assert.equal(L.readLinkHover('git').address,'pc2/t9');
  assert.equal(L.clearLinkHover({source:'agents'}),true,'A fresh mod copy clears its own source');
  store.clear();writes.length=0;
}

// 2. AgentLinks.linkedAgents: only existing link rules, live agents only.
const url='https://github.com/owner/repo/pull/41';
const fixture=[
  ['builder','ship',url,'live'],['reviewer-a','review',url,'live'],['pc2/reviewer-b','review',url,'live'],
  ['reviewer-ended','review',url,'ended'],['pc3/reviewer-away','review',url,'live'],
  ['other-builder','ship','https://github.com/owner/repo/pull/42','live'],['plain','',null,'live'],
];
const snapshot=()=>({
  all:fixture.map(([address])=>({pane:`p-${address}`,tab:`tab-${address}`,terminal:address})),
  list:fixture.map(([address,kind,pr,state])=>({address,state,labels:kind?{'crew.kind':kind,'crew.pr':pr}:{}})),
  groups:[{id:'s1',tabs:fixture.map(([address])=>({id:`tab-${address}`}))}],
  liveAgents:fixture.map(([address])=>({address,space:'s1',tab:`tab-${address}`,app:'codex'})),
  hosts:[{name:'pc2',layout:'ready'},{name:'pc3',layout:'connecting'}],
});
const {AgentLinks}=await loadMod({mod:'custom-changes',host:{agents:()=>[],panes:()=>[],spaces:()=>[],terminals:()=>[],machines:()=>[],focused:()=>null},modules:{'location.js':{location:()=>({}),namedPullNumber:()=>null},'directory.js':{paneDirectory:()=>({cwd:'/fixture'})}},entry:'export {AgentLinks} from "./agent-links.js";'});
{
  const links=new AgentLinks(()=>true);
  assert.deepEqual(plain(links.linkedAgents({number:41,state:'open'},'owner/repo',snapshot())),['builder','pc2/reviewer-b','reviewer-a'],
    'Builder plus two reviewers; ended, disconnected, other-PR and unlinked agents are left out');
  assert.deepEqual(plain(links.linkedAgents({number:41,state:'merged'},'Owner/Repo',snapshot())),['builder','pc2/reviewer-b','reviewer-a'],'A closed row still tints while live agents are tied to it');
  assert.deepEqual(plain(links.linkedAgents({number:43,state:'open'},'owner/repo',snapshot())),[],'No match, no highlight');
  assert.deepEqual(plain(links.linkedAgents({number:41,state:'open'},'owner/repo',snapshot(),address=>address!=='reviewer-a')),['builder','pc2/reviewer-b'],'Coordinator admission filters members');
  assert.deepEqual(plain(new AgentLinks(()=>false).linkedAgents({number:41},'owner/repo',snapshot())),[],'A hidden or disabled panel links nothing');
}

// 3. Agents panel: tints linked agents, publishes the hovered agent.
let list=[['t1','Project',false],['pc2/t2','Remote',false],['t3','Project',false]].map(([address,space_name,pinned],seq)=>({address,space_name,space:space_name,pane:address,status:'idle',pinned,seq,title:address,focused:address==='t3'}));
let terminalStates={};
const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
const cx={focus_handle:()=>({focus(){}}),timer:{every(){},after:(_ms,fn)=>fn()},notify(){},stop_propagation(){}};
const {Main:Agents,itemHover}=await loadMod({mod:'custom-agents',globals:{localStorage:storage,window:{viewport_size:()=>({height:300})}},host:{...sharedHost,agents:()=>list,
  terminals:()=>list.map(a=>({address:a.address,state:terminalStates[a.address]??'live',status:'idle'})),panes:()=>[],focused:()=>null,
  spaces:()=>[...new Set(list.map(a=>a.space))].map(id=>({id,name:id,named:true})),theme:()=>t,settings:()=>({zoom:1}),
  setAgentOrder(){},props:()=>({}),run(){},openOverlay(){},window:()=>({platform:'windows'})},modules:{
  'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},
  'plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[],sidebarPanelEnabled:id=>id==='changes'&&gitOn},'program-icon.js':{programIcon:element},'directory.js':{paneDirectory:()=>({})},
  'sidebar-scroll.js':{sidebarScroll:(_v,_id,_t,rows)=>element().children(rows)}},entry:'export {default as Main} from "./main.js";export {itemHover} from "./ui.js";'});
{
  store.set(KEY,{version:1,source:'agents',token:'agents:old',address:'t1',at:Date.now()});
  store.set('agents.sort','grouped');
  const panel=new Agents();panel.init({},cx);
  assert.equal(store.get(KEY),null,'A fresh Agents copy clears a record a closed copy left');
  const render=()=>panel.render(cx),bg=(tree,id)=>find(tree,id)?.attrs.bg?.[0];
  let view=render();
  for(const id of ['ag-t1','ag-pc2/t2'])assert.equal(bg(view,id),undefined,'Without a Git record rows render as before');
  assert.equal(bg(view,'ag-t3'),t.selected);
  const git=addresses=>store.set(KEY,{version:1,source:'git',token:'git:fixture',addresses,at:Date.now()});
  git(['t1','t3']);view=render();
  assert.equal(bg(view,'ag-t1'),t.hover,'Linked agent uses the row hover background');
  assert.equal(bg(view,'ag-t3'),itemHover(t,true),'Selected and linked uses the selected-hover blend');
  assert.notEqual(itemHover(t,true),t.selected);
  assert.equal(bg(view,'ag-pc2/t2'),undefined,'Unlinked agent stays plain');
  terminalStates={t1:'ended'};view=render();assert.equal(bg(view,'ag-t1'),undefined,'An ended agent loses the highlight at once');terminalStates={};
  gitOn=false;view=render();assert.equal(bg(view,'ag-t1'),undefined,'Git disabled: Agents look exactly as before');gitOn=true;
  gitHidden=true;view=render();assert.equal(bg(view,'ag-t1'),undefined,'Git panel closed: no highlight');gitHidden=false;
  store.set(KEY,{...store.get(KEY),at:Date.now()-121000});view=render();assert.equal(bg(view,'ag-t1'),undefined,'A stale record is ignored');
  git(['t1']);
  const group=panel.groupIds.find(id=>id.includes('Project'));panel.groupFolds.toggle(group);view=render();
  assert.equal(bg(view,group),t.hover,'A collapsed group holding a linked agent tints its header');
  assert.ok(!find(view,'ag-t1'),'The group stays collapsed');assert.equal(panel.groupFolds.has(group),true);
  panel.groupFolds.toggle(group);
  width=100;view=render();assert.equal(bg(view,'ag-t1'),t.hover,'The rail tints the compact item');width=268;
  store.delete(KEY);writes.length=0;view=render();assert.equal(writes.length,0,'Renders write nothing without a hover');

  // Hovering an agent publishes it for Git, only while Git shows its panel.
  find(view,'ag-pc2/t2').attrs.on_hover[0](true,cx);
  assert.deepEqual(plain({...store.get(KEY),at:0,token:0}),{version:1,source:'agents',address:'pc2/t2',at:0,token:0});
  const count=writes.length;render();render();assert.equal(writes.length,count,'Re-rendering a still hover writes nothing');
  find(view,'ag-pc2/t2').attrs.on_hover[0](false,cx);assert.equal(store.get(KEY),null,'Leaving clears it');
  find(view,'ag-t1').attrs.on_hover[0](true,cx);list=list.filter(a=>a.address!=='t1');render();
  assert.equal(store.get(KEY),null,'An agent that ends while hovered clears the record at once');
  gitHidden=true;writes.length=0;find(view,'ag-t3').attrs.on_hover[0](true,cx);assert.equal(writes.length,0,'Git closed: hovering an agent writes nothing');
  find(view,'ag-t3').attrs.on_hover[0](false,cx);gitHidden=false;
  git(['t3']);find(view,'ag-t3').attrs.on_hover[0](false,cx);assert.equal(store.get(KEY).source,'git','Leaving an agent never clears the Git record');
  store.clear();
}

// 4. Git panel: publishes the hovered row's agents and tints rows tied to a hovered agent.
{
  const h=await rowHarness({host:sharedHost}),p=h.panel;
  const reads=[];
  p.agentLinks={linkedAgents:(pr,repo,_snapshot,admit=()=>true)=>{reads.push([pr.number,repo]);return pr.number===41?['builder','reviewer-a'].filter(admit):[];},
    presentationSnapshot:()=>({}),related:()=>null,liveTarget:address=>address==='worker'?{address}:null};
  const pr=h.facts.pullRow({number:41,state:'OPEN',title:'Fixture builder and reviewer',url},'owner',Date.now());
  const lone=h.facts.pullRow({number:43,state:'OPEN',title:'Fixture with no agent',url:url.replace('41','43')},'owner',Date.now());
  p.pulls.open=[pr,lone];
  let row=p.pullRow(t,pr);assert.equal(row.attrs.bg,undefined,'No agent hovered: rows render as before');
  writes.length=0;row.attrs.on_hover[0](true,h.cx);
  assert.deepEqual(plain(store.get(KEY).addresses),['builder','reviewer-a']);assert.equal(store.get(KEY).source,'git');assert.equal(writes.length,1);
  assert.ok(reads.every(([,repo])=>repo==='owner/repo'),'Matching uses the cached links of the shown repository');
  row.attrs.on_hover[0](false,h.cx);assert.equal(store.get(KEY),null,'Leaving the row clears the record');
  p.pullRow(t,lone).attrs.on_hover[0](true,h.cx);assert.deepEqual(plain(store.get(KEY).addresses),[],'No match, no highlight');
  // A hovered row that leaves the list clears the record after the frame.
  p.beginLinkFrame();p.endLinkFrame(h.cx);assert.equal(store.get(KEY),null,'A pull request that left the list leaves no record');
  // The Agents side's record tints the tied row, also when pinned.
  store.set(KEY,{version:1,source:'agents',token:'agents:fixture',address:'reviewer-a',at:Date.now()});
  p.beginLinkFrame();assert.equal(p.linkAgent,'reviewer-a');
  assert.equal(p.pullRow(t,pr).attrs.bg?.[0],t.hover,'The tied row uses the row hover background');
  assert.equal(p.pullRow(t,lone).attrs.bg,undefined,'An untied row stays plain');
  assert.equal(p.pullRow(t,pr,true).attrs.bg,undefined,'Motion ghosts never tint');
  p.foldedRepositories.add('owner/repo');
  assert.equal(p.repositoryLinked('owner/repo',[lone,pr]),true,'A folded repository holding the tied row tints its header');
  assert.equal(p.repositoryLinked('owner/repo',[lone]),false);
  p.foldedRepositories.delete('owner/repo');assert.equal(p.repositoryLinked('owner/repo',[pr]),false,'An open repository tints rows, not its header');
  store.set(KEY,{...store.get(KEY),address:'stranger'});p.beginLinkFrame();assert.equal(p.pullRow(t,pr).attrs.bg,undefined);
  store.set(KEY,{...store.get(KEY),address:'reviewer-a'});gitOn=false;
  const hidden=await rowHarness({host:sharedHost,modules:{'plugins.js':{sidebarPanelEnabled:()=>false}}});hidden.panel.beginLinkFrame();
  assert.equal(hidden.panel.linkAgent,null,'A disabled Git panel reads no hover');gitOn=true;
  // Coordinator rows admit only current task members; their live task terminal counts.
  p.aggregate={...p.aggregate,context:{scope:'home'},frameContext:()=>({scope:'home',tasks:[{terminal:'worker'},{terminal:'reviewer-a'},{terminal:'builder',historical:true}]}),target:()=>({terminal:'worker'})};
  assert.deepEqual(plain(p.linkedAddresses({...pr,key:'owner/repo#41',repo:'owner/repo'},null,{})),['reviewer-a','worker']);
  p.agentLinks.liveTarget=()=>null;
  assert.deepEqual(plain(p.linkedAddresses({...pr,key:'owner/repo#41',repo:'owner/repo'},null,{})),['reviewer-a'],'An ended task terminal drops out');
  p.aggregate.frameContext=()=>({scope:'other',tasks:[]});
  assert.deepEqual(plain(p.linkedAddresses({...pr,key:'owner/repo#41',repo:'owner/repo'},null,{})),[],'A stale coordinator context links nothing');
  // A fresh Git copy clears a Git record a closed copy left, never the Agents one.
  store.set(KEY,{version:1,source:'git',token:'git:old',addresses:['builder'],at:Date.now()});
  p.startLinkHover();assert.equal(store.get(KEY),null);
  store.set(KEY,{version:1,source:'agents',token:'agents:live',address:'builder',at:Date.now()});
  p.startLinkHover();assert.equal(store.get(KEY).source,'agents');
}
console.log('PASS linked hover: write-on-change shared record, stale/hidden/disabled guards, linkedAgents builder plus reviewers, Agents tint/rail/collapsed group/publish, Git tint/publish/clear and coordinator admission');
