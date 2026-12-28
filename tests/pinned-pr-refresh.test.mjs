// Regression: webhook invalidations replaced pinned-only ten-second polling.
import {githubInvocation} from './support/github-read.mjs';
import assert from 'node:assert/strict';
import {scrollModule,Background} from './support/git-scroll-modules.mjs';
import fs from 'node:fs';
import {kitModule,withKitUi} from './support/panel-kit.mjs';
import vm from 'node:vm';
import {Publication,PresentationMemory} from '../src/plugins/git/mod/presentations.js';
import {PinSwap,PIN_SWAP_MS} from '../src/plugins/git/mod/pin-swap.js';
import {nativePaintReceipts} from './support/git-paint-receipts.mjs';
import {rowGeometry} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
const pulls=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:"export * from './pulls.js';"});
function element() {
  const n={attrs:{},kids:[]};let p;
  return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});
}
const find=(n,id)=>n?.attrs?.id?.[0]===id?n:n?.kids?.map(c=>find(c,id)).find(Boolean);
const raw=(n,extra={})=>({number:n,url:`https://github.com/owner/repo/pull/${n}`,title:`PR ${n}`,state:'OPEN',...extra});
const running={statusCheckRollup:[{name:'test',status:'IN_PROGRESS'}]};
const page=(nodes,cursor='cursor',hasMore=false)=>JSON.stringify({data:{repository:{pullRequests:{nodes,pageInfo:{endCursor:cursor,hasNextPage:hasMore},totalCount:nodes.length}}}});
async function harness() {
  let shown=true,enabled=true;
  const place={cwd:'/repo',on:'pc2',terminal:'pc2/t1',app:'a1'},pending=[],tasks=[],timers=[],phases=[],opened=[];
  const context=vm.createContext({window:{paint_path:element},localStorage:{getItem:()=>null,setItem(){}}});
  const host={terminals:()=>[],layout:()=>({id:'panel',hidden:!shown,children:[{id:'panel-body',active:'changes'}]}),
    exec:(cmd,args,options)=>{({command:cmd,args,options}=githubInvocation(cmd,args,options));return new Promise(resolve=>pending.push({cmd,args,options,resolve}));},
    machines:()=>[{name:'pc2',layout:'ready'}],settings:()=>({zoom:1}),theme:()=>({dim:'dim'}),run(){},openOverlay:spec=>opened.push(spec),closeOverlay(){},props(){},notify(){},nextCommand(){},window(){},hc:async()=>({code:1})};
  const modules={
    './enrollment-picker.js':{EnrollmentPicker:class{}},
    './presentations.js':{Publication,PresentationMemory},
    './aggregate.js':{AggregatePulls:class {sync(){return false;}stop(){}}},
    'gpui-kit':{View:class{},div:element,svg:element,PathBuilder:{fill:element},Background},'gpui-base':{h_flex:element,v_flex:element},
    './host.js':host,'./location.js':{location:()=>place},'./pulls.js':pulls,'./pin-swap.js':{PinSwap,PIN_SWAP_MS},
    './ci-fix.js':{CIFix:class {sync(){}stop(){}}},
    './notices.js':{GitNotices:class {sync(){return null;}stop(){}retryNow(){}}},
    './webhooks.js':{GitWebhooks:class {sync(){}stop(){}}},
    './plugins.js':{sidebarPanelEnabled:()=>enabled},'./sidebar-title.js':{sidebarTitle:element},
    './panel-pin.js':{panelPin:(_t,{id})=>element().id(id)},'./panel-state.js':{changePanel(){}},
    './agent-links.js':{AgentLinks:class{}},'./ui.js':{U:{font:13,meta:12,icon:16,gap:8,radius:6},headerTools:x=>x,reveal:x=>x,subtleActionFill(){},refreshButton:element,emptyState:element,menuSurface:(_t,x)=>x,menuHeading:element,slot:x=>x},
  };
  const main=new vm.SourceTextModule(fs.readFileSync(new URL('../src/plugins/git/mod/main.js',import.meta.url),'utf8'),{context});
  const panelKit=kitModule(context);withKitUi(modules['./ui.js'],element);
  await main.link(name=>scrollModule(context,name,{ordinaryOnly:true})??(name==='./settings-dialog.js'?new vm.SourceTextModule(fs.readFileSync(new URL('../src/ui/settings-dialog.js',import.meta.url),'utf8'),{context}):name==='./panel-kit.js'?panelKit:new vm.SyntheticModule(Object.keys(modules[name]),function(){for(const [k,v]of Object.entries(modules[name]))this.setExport(k,v);},{context})));
  await main.evaluate();
  let rendering=false;
  const view=new main.namespace.default(),cx={focus_handle(){assert.equal(rendering,false,'No focus allocation from render');return {};},notify(){assert.equal(rendering,false,'No notify from render');},stop_propagation(){},spawn:fn=>tasks.push(fn(cx)),timer:{every:(ms,fn)=>timers.push({ms,fn}),after:(ms,fn)=>phases.push({ms,fn})}};
  view.resetRepository();view.view='open';view.root='/repo';view.on=place.on;view.context=JSON.stringify([place.cwd,place.on]);
  view.repo={name:'owner/repo',owner:'owner'};view.agentPull=1;view.selection=JSON.stringify(place);view.agentResolved=JSON.stringify(place);
  view.pulls.open=[pulls.pullRow(raw(1)),pulls.pullRow(raw(2,running))];view.pulls.closed=null;
  view.agentLinks={presentationSnapshot:()=>({all:[],list:[],groups:[],hosts:host.machines()}),related:()=>null,refresh(){}};
  view.commitRepository();view.selectionOwner().commit(view.selectionInput());view.publishedEntryIdentity=view.captureInput().entryIdentity;
  const receipts=nativePaintReceipts(tree=>rowGeometry(tree,390,1,600));
  const tick=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
  const event=async(repository='owner/repo')=>{view.queueWebhook({repository,event:'check_run'},cx);await tick();};
  const reply=async(stdout,code=0)=>{const c=pending.shift();assert.ok(c,'Expected read');
    if(stdout && c.args[1]==='graphql') {const value=JSON.parse(stdout);if(value.number)stdout=JSON.stringify({data:{repository:{[`pr${value.number}`]:value}}});}
    c.resolve({code,stdout,stderr:code?'network failed':''});await tick();
    // Rows removed from an authoritative Open snapshot now use a narrow
    // transition batch instead of rereading the hidden Closed tab.
    while(pending[0]?.args.some(a=>/pr\d+:pullRequest/.test(a)) && !pending[0].args.some(a=>a.includes('pr99:pullRequest'))) {
      const next=pending.shift(),query=next.args.find(a=>a.startsWith('query='));
      const repository=Object.fromEntries([...query.matchAll(/pr(\d+):pullRequest/g)].map(([,n])=>[`pr${n}`,raw(+n,{state:'CLOSED',statusCheckRollup:[]})]));
      next.resolve({code:0,stdout:JSON.stringify({data:{repository}})});await tick();
    }
    return c;};
  // Rendering chrome should not start unrelated agent/repository reads in these tests.
  view.syncAgent=()=>{};view.loadRelatedPull=()=>{};view.syncChecksFallback=()=>{};
  return {view,cx,place,pending,tasks,timers,phases,opened,tick,event,reply,render:()=>{view.commitRepository();view.selectionOwner().commit(view.selectionInput());view.panelNotice=view.notices?.sync(cx,{enabled:shown,repository:view.repo?.name});rendering=true;let tree;try{tree=view.render(cx);}finally{rendering=false;}receipts(tree,cx);return tree;},hide:()=>{shown=false;},disable:()=>{enabled=false;}};
}
{
  const h=await harness(),v=h.view;
  for(let i=0;i<10;i++)h.render();assert.equal(h.pending.length,0,'Renders and elapsed TTL cannot poll GitHub');
  await h.event('other/repo');assert.equal(h.pending.length,0,'Other repository events are ignored');
  v.agentPull=null;v.branch=null;v.agentResolved=null; // No pin, unresolved agent: CI still updates.
  await h.event();assert.equal(h.pending.length,1);
  assert.equal(h.pending[0].options.on,'pc2');assert.equal(h.pending[0].options.cwd,'/repo');
  assert.ok(h.pending[0].args.some(a=>a.includes('pullRequests(first:10')));
  let tree=h.render();const track=find(tree,'git-loading-track');
  assert.ok(track,'Unpinned CI animates below the Git header');
  assert.ok(find(find(tree,'git-panel-body'),'git-loading-track'));
  assert.equal(find(find(tree,'active-pull'),'git-ci-line'),undefined);
  assert.equal(track.attrs.top[0],0);assert.equal(track.attrs.h[0],1);
  const line=find(track,'git-ci-line');assert.equal(line.attrs.loop[0],'opacity');
  assert.equal(line.attrs.loop[1].period,2400);assert.equal(line.attrs.transition,undefined);
  assert.equal(track.attrs.on_size_change,undefined,'Stationary full-width line has no width/position scheduling');
  assert.equal(track.attrs.opacity[0],0,'First frame is transparent, without a native default-opacity flash');
  assert.equal(track.attrs.transition,undefined,'Initial hiding must not transition from native default opacity');
  assert.deepEqual(h.phases.map(p=>p.ms),[16],'Only the finite entrance arming callback is queued');
  for(let i=0;i<10;i++)h.render();assert.equal(h.phases.length,1,'Rerenders do not duplicate arming');
  h.phases.shift().fn(h.cx);tree=h.render();
  assert.equal(find(tree,'git-loading-track').attrs.opacity[0],0,'Transition arms while still transparent');
  assert.equal(find(tree,'git-loading-track').attrs.transition[0],'opacity');
  assert.deepEqual(h.phases.map(p=>p.ms),[16]);
  h.phases.shift().fn(h.cx);tree=h.render();
  assert.equal(find(tree,'git-loading-track').attrs.opacity[0],1,'Native envelope reveals only after arming');
  assert.equal(find(tree,'git-ci-line').attrs.loop[1].from,0.65);
  assert.equal(find(tree,'git-ci-line').attrs.loop[1].to,0,'Native pulse starts at its transparent endpoint');
  for(let i=0;i<20;i++)h.render();
  assert.equal(h.phases.length,0,'Sustained breathing has no JavaScript phase/frame timers');
  assert.equal(h.pending.length,1,'Animation never starts additional GitHub reads');
  await h.reply(page([raw(1),raw(2,{title:'Unpinned CI completed'})]));
  await h.reply(JSON.stringify({data:{repository:{open:{totalCount:2},closed:{totalCount:0}}}}));
  assert.equal(v.pulls.open[1].title,'Unpinned CI completed');
  tree=h.render();const exiting=find(tree,'git-loading-track');
  assert.ok(find(exiting,'git-ci-line'),'Completed work retains only the native exit presentation');
  assert.equal(exiting.attrs.opacity[0],0);assert.equal(exiting.attrs.role,undefined,'Exit does not assert active work');
  assert.equal(exiting.attrs.transition[1].duration,140);
  assert.deepEqual(h.phases.map(p=>p.ms),[140],'Completion starts one bounded exit, not a fixed busy timeout');
  for(let i=0;i<10;i++)h.render();assert.equal(h.phases.length,1,'Rerenders do not duplicate exit cleanup');
  h.phases.shift().fn(h.cx);
  assert.equal(find(h.render(),'git-ci-line'),undefined,'Line retires after the native exit fade');
  assert.equal(h.phases.length,0,'Exit cleanup does not restart an animation scheduler');
  assert.equal(h.pending.length,0);assert.equal(h.timers.length,0,'No periodic GitHub or animation timers');
}
{
  const h=await harness(),v=h.view;
  v.agentPull=null;v.pulls.open=Array.from({length:20},(_,i)=>pulls.pullRow(raw(i+1)));
  v.pages.open={cursor:'old-page2',hasMore:true,expanded:true};
  await h.event();await h.event();await h.event();assert.equal(h.pending.length,1,'Burst is single-flight');
  await h.reply(page(Array.from({length:10},(_,i)=>raw(i+1)),'fresh-page1',true));
  assert.ok(h.pending[0].args.includes('after=fresh-page1'));
  await h.reply(page(Array.from({length:10},(_,i)=>raw(i+11)),'fresh-page2',true));
  await h.reply('{}');
  assert.equal(v.pulls.open.length,20);assert.equal(v.pages.open.expanded,true);assert.equal(v.pages.open.cursor,'fresh-page2');
  assert.equal(h.pending.length,1,'Burst coalesces into one trailing catch-up');
  await h.reply(page([raw(1)],'end',false));await h.reply('{}');assert.equal(h.pending.length,0);
}
for(const change of ['folder','machine','hidden','disabled','reset']) {
  const h=await harness(),v=h.view;await h.event();
  if(change==='folder')h.place.cwd='/elsewhere';
  if(change==='machine')h.place.on='pc3';
  if(change==='hidden')h.hide();
  if(change==='disabled')h.disable();
  if(change==='reset')v.resetRepository();
  await h.reply(page([raw(1,{title:'STALE'})]));
  assert.notEqual(v.pulls.open?.[0]?.title,'STALE',change);assert.equal(h.pending.length,0,'No stale follow-up reads');
}
{
  const h=await harness(),v=h.view;v.agentPull=99;v.relatedPull=pulls.pullRow(raw(99,running));
  await h.event();await h.reply(page([raw(1),raw(2)]));
  assert.ok(h.pending[0].args.some(arg=>arg.includes('pr99:pullRequest(number:99)')));
  await h.reply(JSON.stringify(raw(99,{state:'MERGED'})));await h.reply('{}');
  assert.equal(v.relatedPull.state,'merged');assert.equal(v.pulls.open.length,2,'Beyond-page pin lookup does not append pages');
}
{
  const h=await harness(),v=h.view,before=v.pulls.open;
  await h.event();await h.reply('',1);assert.equal(v.pulls.open,before,'Failures preserve good facts');
  for(let i=0;i<20;i++)h.render();assert.equal(h.pending.length,0,'No render-driven failure retries');
  h.hide();assert.equal(find(h.render(),'git-loading-track'),undefined);assert.equal(h.pending.length,0);
}
{
  const h=await harness(),calls=[];
  h.view.refresh=()=>calls.push('local');h.view.init({},h.cx);calls.length=0;
  assert.equal(h.timers.length,2,'One scheduler heartbeat and one local context timer');
  h.timers.find(timer=>timer.ms===100).fn(h.cx);assert.deepEqual(calls,[],'An idle scheduler pulse does not request refresh');
  h.timers.find(timer=>timer.ms===10000).fn(h.cx);assert.deepEqual(calls,['local'],'Existing context timer only tracks shell/agent context');
}
{
  const h=await harness(),t={ansi1:'red',ansi2:'green',ansi5:'purple',dim:'muted'};
  assert.ok(pulls.PR_FIELDS.includes('mergeable'));
  assert.ok(pulls.pullListArgs('open','owner/repo').some(a=>a.includes('headRefName headRefOid mergeable')));
  for(const mergeable of ['CONFLICTING','MERGEABLE','UNKNOWN',undefined,'BLOCKED']) {
    const pr=pulls.pullRow(raw(1,{mergeable}));
    assert.equal(pr.mergeConflict,mergeable==='CONFLICTING');
    const icon=h.view.pullIcon(t,pr);
    if(pr.mergeConflict){assert.equal(icon.attrs.tooltip[0],'Merge conflicts');assert.equal(icon.attrs.bg,undefined,'The outlined icon has no background-colored overlay');assert.equal(icon.kids[0].attrs.text_color[0],'red');assert.equal(icon.kids[0].attrs.size[0],16);}
    else {assert.equal(icon.attrs.tooltip[0],'Open pull request','Current open state adds information beyond the relative opened time');assert.equal(icon.attrs.text_color[0],'green');}
  }
  for(const state of ['MERGED','CLOSED']) {
    const pr=pulls.pullRow(raw(1,{state,mergeable:'CONFLICTING'}));
    assert.equal(pr.mergeConflict,false);assert.equal(h.view.pullIcon(t,pr).attrs.tooltip,undefined,'Closed/merged keep their normal icon');
  }
  const draft=pulls.pullRow(raw(1,{isDraft:true,mergeable:'CONFLICTING'}));assert.equal(draft.mergeConflict,true);
  const asset=fs.readFileSync(new URL('../src/plugins/git/mod/merge-conflict.svg',import.meta.url),'utf8');
  const prAsset=fs.readFileSync(new URL('../src/plugins/git/mod/git-pull-request.svg',import.meta.url),'utf8');
  for(const attr of ['fill','stroke','stroke-width','stroke-linecap','stroke-linejoin'])assert.equal(asset.match(new RegExp(`\\b${attr}="([^"]+)"`))?.[1],prAsset.match(new RegExp(`\\b${attr}="([^"]+)"`))?.[1],`Conflict ${attr} matches PR outline style`);
  assert.match(asset,/fill="none"/);assert.match(asset,/<circle cx="12" cy="12" r="10"\s*\/>/);assert.match(asset,/<path d="m9 9 6 6m0-6-6 6"\s*\/>/);
  assert.doesNotMatch(asset,/fill-rule|#fff|white|<rect|fill="currentColor"/i,'Circle interior and space around the stroked X stay transparent on normal/hover backgrounds');
}
{
  const h=await harness(),v=h.view;
  v.notices={kind:'setup',sync(){return this.kind;},presentation(){return {choices:['owner/repo'],key:this.kind};}};
  v.webhooks={status:'Live CI: configure webhooks in Settings › Plugins › Git',sync(){},stop(){}};
  const tree=h.render(),body=find(tree,'git-panel-body'),footer=find(tree,'git-live-ci-footer');
  assert.ok(footer);assert.ok(footer.attrs.flex_none);assert.equal(find(body,'git-pulls-region').kids.at(-1),footer,'The info notice is fixed below the scrolling PR area, not above it');
  assert.equal(find(find(body,'pulls-body'),'git-live-ci-footer'),undefined,'Configuration notice is outside the PR scrolling/motion region');
  assert.equal(footer.attrs.border_t[0],1);assert.ok(find(footer,'git-live-ci-icon'));assert.ok(find(footer,'git-live-ci-info').attrs.rounded);
  assert.deepEqual(find(footer,'git-live-ci-title').kids.flatMap(n=>n.kids),['Set up Git in','Settings']);
  assert.equal(find(footer,'git-live-ci-icon').attrs.size[0],16);assert.equal(find(footer,'git-live-ci-title').attrs.text_size[0],12,'Configuration notice matches the normal empty-state text size');assert.equal(find(footer,'git-live-ci-title').attrs.text_color[0],'dim');assert.ok(find(footer,'git-live-ci-title').attrs.font_normal,'Configuration notice uses regular text, including its Settings link');assert.equal(find(footer,'git-live-ci-title').attrs.font_semibold,undefined);
  const info=find(footer,'git-live-ci-info');assert.equal(info.attrs.px[0],8);assert.equal(info.attrs.py[0],6);assert.equal(info.attrs.gap[0],8);
  assert.equal(find(footer,'git-live-ci-message'),undefined,'The banner contains only the requested Set up Git in Settings phrase');
  const link=find(footer,'git-live-ci-settings');assert.deepEqual(link.kids,['Settings']);assert.ok(link.attrs.underline);
  link.attrs.on_click[0]({},h.cx);assert.equal(h.opened.at(-1).mod,'custom-settings');assert.equal(h.opened.at(-1).props.section,'plugins');assert.equal(h.opened.at(-1).props.plugin,'git');
  for(const state of ['disconnected','connecting']){v.webhooks.state=state;assert.deepEqual(find(h.render(),'git-live-ci-title').kids.flatMap(n=>n.kids),['Set up Git in','Settings']);}
  v.webhooks.status='';assert.ok(find(h.render(),'git-live-ci-footer'),'Socket connection cannot hide missing prerequisites');
  assert.equal(h.opened.at(-1).props.pluginSection,undefined,'Setup keeps Requirements expanded and search empty');
  v.notices.kind='repository';const repositoryTree=h.render(),repositoryLink=find(repositoryTree,'git-live-ci-title');
  assert.equal(find(repositoryTree,'git-live-ci-settings'),undefined,'The whole row replaces the nested Settings link');assert.equal(repositoryLink.kids.at(-1).kids[0],'Add this repo');
  repositoryLink.attrs.on_click[0]({},h.cx);
  assert.equal(h.opened.at(-1).props.pluginSection,'repository');assert.equal(h.opened.at(-1).props.pluginSearch,'owner/repo');
  v.repo={name:'owner/other',owner:'owner'};repositoryLink.attrs.on_click[0]({},h.cx);assert.equal(h.opened.length,2,'A stale source cannot navigate after another repository is selected');
  v.notices.kind=null;assert.equal(find(h.render(),'git-live-ci-footer'),undefined,'Configured/enrolled or non-Git context has no notice');
  h.disable();link.attrs.on_click[0]({},h.cx);assert.equal(h.opened.length,2,'A disabled/stale link cannot open Settings');
}
console.log('PASS: webhook-driven all-PR updates, no GitHub polling, header sweep, coalescing, pagination, stale/disabled guards, beyond-page pins and merge-conflict icons/tooltips');
