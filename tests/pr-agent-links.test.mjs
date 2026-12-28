import assert from 'node:assert/strict';
import {agentAction} from './support/git-agent-action.mjs';
import {scrollModule,Background} from './support/git-scroll-modules.mjs';
import {withKitUi} from './support/panel-kit.mjs';
import {gitWorkReceipt} from './support/git-paint-receipts.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const folder = path.join(root,'src/plugins/git/mod');
function element(asset) {
  const node = {asset,attrs:{},kids:[]}; let proxy;
  proxy = new Proxy(node,{get(target,key) {
    if (key in target) return target[key];
    if (key === 'when') return (yes,fn) => yes ? fn(proxy) : proxy;
    if (key === 'child') return child => {node.kids.push(child);return proxy;};
    if (key === 'children') return children => {node.kids.push(...children);return proxy;};
    return (...args) => {node.attrs[key]=args;return proxy;};
  }});
  return proxy;
}
function find(node,id) {
  if (node?.attrs?.id?.[0] === id) return node;
  return node?.kids?.map(child=>find(child,id)).find(Boolean);
}
function descendants(node) {return [node,...(node?.kids??[]).flatMap(descendants)];}
function pathTo(node,target) {
  if(node===target)return [node];
  for(const child of node?.kids??[]) {const rest=pathTo(child,target);if(rest)return [node,...rest];}
  return null;
}
let allAgents=[], allPanes=[], allSpaces=[], allTerminals=[], shown=true, connected=true,taskContext=null,currentZoom=1;
const calls=[], actions=[], tasks=[], remotes=new Map(), screens=new Map(),configs=new Map();
const place={cwd:'/repo',on:null,terminal:'shell',tab:'shell-tab'};
let heldRemote=null;
const nativeReads={},readNative=(key,value)=>{nativeReads[key]=(nativeReads[key]??0)+1;return value;};
const host={
  agents:()=>readNative('agents',allAgents),panes:()=>readNative('panes',allPanes),spaces:()=>readNative('spaces',allSpaces),terminals:()=>readNative('terminals',allTerminals),machines:()=>readNative('machines',[{name:'pc2',layout:connected?'ready':'disconnected'}]),
  focused:()=>null,home:()=>'/home/test',shared:()=>null,setShared(){},
  settings:()=>readNative('settings',{zoom:currentZoom}),theme:()=>colors,window:()=>({platform:'linux'}),openOverlay(){},
  props:()=>null,closeOverlay(){},notify(){},nextCommand(){},
  layout:()=>({id:'panel',hidden:!shown,children:[{id:'panel-body',active:'changes'}]}),
  run:(...args)=>actions.push(args),
  exec:async(cmd,args,options)=>{
    calls.push({cmd,args,options});
    if(cmd==='git') {
      if(args[0]==='rev-parse')return {code:0,stdout:options.cwd};
      if(args[0]==='symbolic-ref')return {code:0,stdout:allPanes.find(p=>p.cwd===options.cwd)?.branch??'main'};
      const key=JSON.stringify([options.on,options.cwd]),config=configs.get(key);
      // Apply the real --get-regexp filter so omitting gh-resolved really does
      // hide a marker-only change, rather than letting the mock mask the bug.
      return {code:0,stdout:config==null?remotes.get(key)??'':config.split('\n').filter(line=>new RegExp(args.at(-1)).test(line.split(' ')[0])).join('\n')};
    }
    assert.equal(cmd,'gh'); assert.deepEqual(Array.from(args),['repo','view','--json','nameWithOwner,owner,url']);
    if (heldRemote) {const result=heldRemote;heldRemote=null;return result;}
    return {code:0,stdout:remotes.get(JSON.stringify([options.on,options.cwd]))??''};
  },
  hc:async args=>{calls.push({cmd:'hc',args});return screens.get(args[1])??{code:0,stdout:'{}'};},
};
const colors={foreground:'white',ansi1:'red',ansi2:'green',ansi3:'yellow',ansi5:'purple',dim:'dim',hover:'usual-hover'};
// The full click -> pinned/list exchange below needs the repository-wide agent list (All scopes).
const context=vm.createContext({localStorage:{getItem:key=>key==='custom.git.coordinator.scope'?JSON.stringify({version:1,revision:1,scope:'all'}):null,setItem(){}}});
const cache=new Map();
const modules={
  './enrollment-picker.js':{EnrollmentPicker:class{}},
  './ci-fix.js':{CIFix:class {sync(){}stop(){}}},
  './notices.js':{GitNotices:class {sync(){return null;}stop(){}retryNow(){}}},
  './webhooks.js':{GitWebhooks:class {sync(){} stop(){}}},
  './plugins.js':{pluginPullContext:()=>taskContext,pluginEvent(){},sidebarPanelEnabled:()=>true,
    pluginPullPresentations:spaces=>Object.fromEntries(spaces.map(space=>[space,taskContext?{...taskContext,kind:'tasks',displayOnly:true}:null]))},'./sidebar-title.js':{sidebarTitle:element},
  './panel-pin.js':{panelPin:(_t,{id})=>element().id(id)},'./panel-state.js':{changePanel(){}},
  './host.js':host,'gpui-kit':{View:class{},div:element,svg:element,PathBuilder:{},Background},
  'gpui-base':{h_flex:element,v_flex:element},
  './ui.js':{U:{icon:16,insetControl:24,insetRadius:4},panelTitle:element,headerTools:x=>x,reveal:x=>x,subtleActionFill:()=> 'usual-inset-hover',refreshButton:element,emptyState:element,menuSurface:(_t,el)=>el,menuHeading:(_t,text)=>element().child(text),slot:el=>el},
};
function moduleFor(file) {
  if (!cache.has(file)) cache.set(file,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context,identifier:file}));
  return cache.get(file);
}
withKitUi(modules['./ui.js'],element);
const main=moduleFor(path.join(folder,'main.js'));
await main.link((specifier,ref)=>{
  const dependency=scrollModule(context,specifier);if(dependency)return dependency;
  if (specifier === './panel-kit.js') return moduleFor(path.join(root,'src/ui/panel-kit.js'));
  if (specifier === './settings-dialog.js') return moduleFor(path.join(root,'src/ui/settings-dialog.js'));
  if (modules[specifier]) return new vm.SyntheticModule(Object.keys(modules[specifier]),function(){
    for(const [key,value] of Object.entries(modules[specifier])) this.setExport(key,value);
  },{context});
  if (specifier === './location.js') return new vm.SyntheticModule(['location','namedPullNumber'],function(){
    this.setExport('location',()=>place);
    this.setExport('namedPullNumber',tab=>tab?.named ? Number(/^#(\d+)$/.exec(tab.name)?.[1])||null : null);
  },{context});
  if(specifier==='./plugins/git/ci-footer.js')return moduleFor(path.join(root,'src/plugins/git/ci-footer.js'));
  if(specifier==='./integration/agent-context/context.js')return moduleFor(path.join(root,'src/integration/agent-context/context.js'));
  const shared=specifier === './directory.js' || specifier === './terminal-labels.js';
  return moduleFor(shared ? path.join(root,specifier === './directory.js'?'src/ui/directory.js':'src/integration/herdr/terminal-labels.js') : path.resolve(path.dirname(ref.identifier),specifier));
});
await main.evaluate();
const {AgentLinks,repositoryName}=cache.get(path.join(folder,'agent-links.js')).namespace;
const cx={notify(){},stop_propagation(){},spawn:fn=>tasks.push(fn(cx))};
const tick=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`/repo (feature) • #${number}\n13.1%/500k (auto)`})});
function add(address,{repo='owner/repo',cwd='/repo',branch='feature',app='a1',name='1',named=false}={}) {
  const on=address.includes('/')?address.split('/')[0]:null,space=`${on??'local'}-space`,tab=`${address}-tab`;
  allAgents.push({address,space,tab,app});
  allPanes.push({terminal:address,pane:`${address}-pane`,tab,cwd,branch});
  let group=allSpaces.find(s=>s.id===space);
  if (!group) {group={id:space,machine:on,tabs:[]};allSpaces.push(group);}
  group.tabs.push({id:tab,name,named});
  allTerminals.push({address,cwd});
  // gh canonicalizes the user's SSH host alias (git@github-timurproko:...)
  // just as it does for the panel, rather than requiring a literal github.com.
  remotes.set(JSON.stringify([on,cwd]),JSON.stringify({nameWithOwner:repo,url:`https://github.com/${repo}`}));
}
assert.equal(repositoryName(JSON.stringify({nameWithOwner:'Owner/Repo'})),'owner/repo');
for (const value of ['not JSON','{}','null','{"nameWithOwner":"owner/repo/extra"}','{"nameWithOwner":""}']) assert.equal(repositoryName(value),null);
add('pc2/t1');add('pc2/t2');add('t3',{cwd:'/other',repo:'other/repo'});
screens.set('pc2/t1',footer(922));screens.set('pc2/t2',footer(923));screens.set('t3',footer(922));
const links=new AgentLinks();links.refresh(cx);links.refresh(cx);await tick();
assert.equal(calls.filter(c=>c.cmd==='gh').length,2,'One canonical repository request per machine/folder and single-flight');
assert.equal(calls.filter(c=>c.cmd==='hc').length,3);
assert.deepEqual(Array.from(calls.find(c=>c.cmd==='hc').args),['read','pc2/t1','--json','--lines','0']);
let pr={number:922,headRefName:'feature',state:'open',url:'https://github.com/owner/repo/pull/922'};
assert.equal(links.related(pr,'owner/repo').address,'pc2/t1','A background remote agent links without selecting its tab');
assert.equal(links.related(pr,'other/repo').address,'t3','The same number in another repository is separate');
assert.equal(links.related({...pr,number:924},'owner/repo'),null,'An explicit footer blocks stale branch matching');
const before=calls.length;links.refresh(cx);await tick();assert.equal(calls.length,before,'Unchanged live data respects TTL');
add('t4',{app:'claude-code',cwd:'/branch',branch:'branch-pr'});
links.refresh(cx);await tick();
assert.equal(links.related({...pr,headRefName:'branch-pr',number:925},'OWNER/REPO').address,'t4');
assert.equal(calls.filter(c=>c.cmd==='hc').length,4,'Claude reads its footer too; a missing footer retains branch fallback');
add('t5',{app:'claude-code',cwd:'/named',branch:'branch-pr',name:'#926',named:true});
links.refresh(cx);await tick();
assert.equal(links.related({...pr,number:926},'owner/repo').address,'t5');
assert.equal(links.related({...pr,number:925,headRefName:'branch-pr'},'owner/repo').address,'t4','Explicit tab overrides its unrelated branch');
add('pc2/t6');screens.set('pc2/t6',footer(922));links.refresh(cx);await tick();
assert.equal(links.related(pr,'owner/repo','pc2/t6').address,'pc2/t6','Selected exact match wins ties');
assert.equal(links.related(pr,'owner/repo').address,'pc2/t1','Otherwise stable model order');
// Recheck after TTL without a parallel retry burst.
for(const entry of links.entries.values())entry.at=0;
const beforeTTL=calls.filter(c=>c.cmd==='gh').length;
screens.set('pc2/t1',footer(930));links.refresh(cx);links.refresh(cx);await tick();
assert.equal(calls.filter(c=>c.cmd==='gh').length,beforeTTL,'Unchanged folder fingerprints need no GitHub reread at the footer TTL');
assert.equal(links.related({...pr,number:930},'owner/repo').address,'pc2/t1');

// Message actions revalidate the same robot mapping instead of trusting its TTL cache.
const actionPr={...pr,number:930},actionTarget=links.related(actionPr,'owner/repo');
assert.equal(await links.confirm(actionTarget,actionPr,'owner/repo'),true);
screens.set('pc2/t1',footer(931));assert.equal(await links.confirm(actionTarget,actionPr,'owner/repo'),false,'Changed footer invalidates an action immediately');screens.set('pc2/t1',footer(930));
assert.equal(await links.confirm(actionTarget,actionPr,'other/repo'),false,'Fresh canonical repo must match');
const beforeCancelled=calls.length;assert.equal(await links.confirm(actionTarget,actionPr,'owner/repo',()=>false),false);assert.equal(calls.length,beforeCancelled);
const view=new main.namespace.default();view.resetRepository();view.agentLinks=links;
pr=view.publishPull(pr,view.factOrder.begin(),'owner/repo').value;
// The real panel is measured while Git is still loading. Resolving the root
// resets repository data, but the body keeps its native ID and dimensions:
// GPUI will NOT send another size callback. The original fixture missed this.
view.view='open';
find(view.renderPulls(colors),'pulls-body').attrs.on_size_change[0]({width:300,height:400},cx);
const measuredController=view.pinMotion,measuredBody=view.pinMotion.bodySize;
view.pinMotion.current={phase:'waiting'};
view.resetRepository();
assert.equal(view.pinMotion,measuredController,'Repository resets keep geometry owned by persistent native element IDs');
assert.equal(view.pinMotion.bodySize,measuredBody,'Root resolution must not discard an unchanged body size');
assert.equal(view.pinMotion.current,null,'Repository reset still cancels pending motion');
view.repo={name:'owner/repo'};view.root='/repo';view.context=JSON.stringify([place.cwd,place.on]);
view.view='open';view.pulls={open:[],closed:[]};view.pullsAt={open:Date.now(),closed:Date.now()};
place.terminal='pc2/t6';
for(const [state,color] of [['open','green'],['draft','dim'],['closed','red'],['merged','purple']]) {
  const row=view.pullRow(colors,{...pr,state}),button=agentAction(view,{...pr,state});
  assert.equal(find(row,'pr-agent-922'),undefined,'No robot in any PR state');
  if(['closed','merged'].includes(state)) {
    assert.equal(button,undefined,'Completed PR omits the live-agent robot');assert.equal(find(row,'pr-agent-slot-922'),undefined);
    const icon=descendants(row).find(n=>n?.asset?.startsWith('mods/custom-changes/git-'));assert.equal(icon.attrs.text_color[0],color);continue;
  }
  assert.ok(button,'Open/Draft retains the real captured menu callback');
  assert.equal(find(row,'pr-agent-slot-922'),undefined,'No former icon reservation');
  assert.equal(descendants(row).some(node=>node?.asset==='icons/agent.svg'),false);
  const original=descendants(row).find(n=>n?.asset?.startsWith('mods/custom-changes/git-'));
  assert.ok(original,'Original PR state icon is unchanged');assert.equal(original.attrs.text_color[0],color);
  let stopped=0;const eventCx={stop_propagation(){stopped++;}};
  button.attrs.on_mouse_down[1]({},eventCx);button.attrs.on_click[0]({},eventCx);
  assert.equal(stopped,2);assert.equal(actions.at(-1)[0],'agent.focus');assert.equal(actions.at(-1)[1].terminal,'pc2/t6');
}
// Full click -> pinned/list exchange, with real controller and deferred layout.
place.terminal='pc2/t2';place.app='a1';
view.agentPull=923;view.pulls.open=[pr,{...pr,number:923}];
const laidOut=view.renderPulls(colors),bodyBounds={x:0,y:100,width:300,height:400};
// No repeated body size event here: this click must work after the root reset.
// The newly mounted content activation supplies its actual post-layout receipt.
find(laidOut,'pulls-list-open').kids[0].attrs.on_size_change[0]({width:300,height:68},cx);
for(const number of [922,923])find(laidOut,`pr-${number}`).attrs.on_size_change[0]({width:292,height:60});
const position={x:280,y:183};
find(laidOut,'pr-922').attrs.on_mouse_move[0]({position,bounds:{x:4,y:173,width:292,height:60}});
find(laidOut,'pulls-body').attrs.on_mouse_move[0]({position,bounds:bodyBounds});
const swapTimers=[],swapCx={notify(){},stop_propagation(){},timer:{after:(ms,fn)=>{const timer={ms,fn,cancel(){this.cancelled=true;}};swapTimers.push(timer);return timer;}}};
const beforeSwapNavigation=actions.length;
const click=agentAction(view,pr);click.attrs.on_mouse_down[1]({position,bounds:{x:268,y:177,width:24,height:24}},swapCx);click.attrs.on_click[0]({},swapCx);
assert.equal(actions.length,beforeSwapNavigation+1,'Agent navigation is immediate, never delayed for animation');
assert.equal(view.agentPull,923,'Clicking must not optimistically change the selected PR');
const swap=view.pinMotion.current;assert.ok(swap);assert.equal(swap.phase,'waiting');
assert.ok(find(find(view.renderPulls(colors),'active-pull'),'pr-923'));
let releaseFooter;screens.set('pc2/t6',new Promise(resolve=>{releaseFooter=resolve;}));
place.terminal='pc2/t6';view.syncAgent(cx);await tick();
let waiting=view.renderPulls(colors);
assert.ok(find(find(waiting,'active-pull'),'pr-923'),'Old pin retains its original slot while the new tab footer is pending');
assert.equal(find(waiting,`pin-swap-${swap.id}`),undefined,'No motion before the destination resolves');
view.pulls.open=view.pulls.open.map(row=>({...row,title:`Refreshed PR ${row.number}`}));
waiting=view.renderPulls(colors);
assert.equal(view.pullPresentation.rows[0],pr,'A repository refresh cannot replace the retained presentation during navigation');
releaseFooter(footer(922));await tick();assert.equal(view.agentPull,922);
let swapping=view.renderPulls(colors),overlay=find(swapping,`pin-swap-${swap.id}`);
assert.ok(find(find(swapping,'active-pull'),'pr-923'),'Even after resolution, actual rows retain their old parents until motion settles');
assert.equal(find(swapping,'pr-922').attrs.invisible.length,0);assert.equal(find(swapping,'pr-923').attrs.invisible.length,0);
const ghost=find(overlay,'swap-pr-922');assert.equal(ghost.attrs.on_click,undefined,'Traveling cards cannot open GitHub');
assert.equal(find(ghost,'swap-pr-agent-922'),undefined,'Traveling cards have no robot control');
assert.equal(find(overlay,`pin-swap-${swap.id}-922`).attrs.top[0],73);
assert.equal(find(overlay,`pin-swap-${swap.id}-923`).attrs.top[0],4);
overlay.attrs.on_size_change[0]({},swapCx);assert.equal(swapTimers.length,2);
assert.equal(swapTimers[0].cancelled,true,'Footer resolution cancels the waiting timeout');
swapTimers[1].fn(swapCx);swapping=view.renderPulls(colors);overlay=find(swapping,`pin-swap-${swap.id}`);
assert.equal(find(overlay,`pin-swap-${swap.id}-922`).attrs.top[0],4);
assert.equal(find(overlay,`pin-swap-${swap.id}-923`).attrs.top[0],73);
const ids=descendants(swapping).flatMap(n=>n?.attrs?.id??[]);assert.equal(new Set(ids).size,ids.length,'Ghosts and real rows have distinct native identities');
swapTimers[2].fn(swapCx);assert.equal(view.pinMotion.current,null);
assert.equal(actions.length,beforeSwapNavigation+1,'Settling never navigates a second time');
assert.ok(find(find(view.renderPulls(colors),'active-pull'),'pr-922'),'Final layout commits the resolved PR after motion');
assert.equal(find(view.renderPulls(colors),'pr-title-922').kids[0],'Refreshed PR 922','Commit uses the latest refreshed facts, not stale snapshot data');
assert.equal(actions.at(-1)[1].terminal,'pc2/t6');
assert.equal(find(view.renderPulls(colors),'pr-922').attrs.invisible,undefined,'Real rows become interactive again after settling');
const row=view.pullRow(colors,pr),button=agentAction(view,pr);
let opened=null;view.openPull=p=>{opened=p;};row.attrs.on_click[0]();assert.equal(opened,pr,'The rest of the row keeps opening GitHub');
assert.equal(find(view.pullRow(colors,{...pr,number:999,headRefName:'unknown'}),'pr-agent-999'),undefined);
const count=actions.length;
allAgents=allAgents.filter(a=>a.address!=='pc2/t6');button.attrs.on_click[0]({},{stop_propagation(){}});
assert.equal(actions.length,count,'A stale click never substitutes a different related agent');
assert.equal(links.related(pr,'owner/repo'),null,'Removed agents lose links immediately');
allPanes.find(p=>p.terminal==='pc2/t1').cwd='/moved';
assert.equal(links.related({...pr,number:930},'owner/repo'),null,'Moved agents lose cached links before a new read');
// A late response cannot restore a closed/moved terminal's relationship.
add('late',{cwd:'/late'});let release;heldRemote=new Promise(resolve=>{release=resolve;});
links.refresh(cx);allAgents=allAgents.filter(a=>a.address!=='late');
release({code:0,stdout:JSON.stringify({nameWithOwner:'owner/repo'})});await tick();
assert.equal(links.entries.has('late'),false);
// Claude's live footer overrides both its PR-named tab and parent-shell branch.
add('pc2/claude',{app:'claude-code',branch:'develop',name:'#926',named:true});
const claudeFooter=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,
  text:`  Fable 5.2 · 166.0k/200.0k 83% · $4.6684\n  ⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
screens.set('pc2/claude',claudeFooter(933));links.refresh(cx);await tick();
const claudePr={...pr,number:933,headRefName:'fix/contain-overwide-rows'};
assert.equal(links.related(claudePr,'owner/repo').address,'pc2/claude','Background remote Claude links through its footer');
assert.equal(links.related({...pr,number:926},'owner/repo')?.address,'t5','Claude footer supersedes its named tab');
assert.equal(links.related({...pr,number:999,headRefName:'develop'},'owner/repo'),null,'Claude cannot also link through its stale shell branch');
assert.equal(links.related(claudePr,'other/repo'),null,'Claude links stay repository-scoped');
place.terminal='pc2/claude';place.app='claude-code';view.pulls.open=[claudePr];
view.syncAgent(cx);await tick();
assert.equal(view.agentPull,933,'Selected Claude resolves its own PR');
let claudeRow=find(view.renderPulls(colors),'active-pull');
assert.ok(find(claudeRow,'pr-933'),'Claude PR is pinned/highlighted');
assert.equal(find(claudeRow,'pr-agent-933'),undefined,'Claude PR has no robot');assert.ok(agentAction(view,claudePr),'Claude retains its guarded menu jump');
// Same-terminal refresh picks up changed footers; late reads cannot follow focus.
screens.set('pc2/claude',claudeFooter(934));view.syncAgent(cx,true);await tick();assert.equal(view.agentPull,934);
let releaseClaude;screens.set('pc2/claude',new Promise(resolve=>{releaseClaude=resolve;}));
view.syncAgent(cx,true);place.terminal='shell';place.app=null;view.syncAgent(cx);
releaseClaude(claudeFooter(935));await tick();assert.equal(view.agentPull,null,'Late Claude footer cannot pin the next selection');
const beforeUnsupported=calls.filter(c=>c.cmd==='hc').length;
add('codex',{app:'codex',cwd:'/codex'});links.refresh(cx);await tick();
assert.equal(calls.filter(c=>c.cmd==='hc').length,beforeUnsupported,'Unsupported agents do not read terminal output');
const codexTarget=links.related(pr,'owner/repo','codex');assert.equal(codexTarget.address,'codex');
assert.equal(await links.confirm(codexTarget,pr,'owner/repo'),true,'Other agents use their verified repo and tab/branch mapping');
assert.equal(calls.filter(c=>c.cmd==='hc').length,beforeUnsupported,'Generic confirmation never guesses an unsupported footer format');
add('default-route',{app:'codex',cwd:'/default-route'});
const routingKey=JSON.stringify([null,'/default-route']);
const remoteURLs='remote.origin.url git@github-alias:fork/repo.git\nremote.upstream.url git@github-alias:owner/repo.git\n';
configs.set(routingKey,remoteURLs+'remote.upstream.gh-resolved base');
links.refresh(cx);await tick();assert.equal(links.entries.get('default-route').repo,'owner/repo');
const routedReads=()=>calls.filter(call=>call.cmd==='gh' && call.options.cwd==='/default-route').length;
const beforeRouting=routedReads();
configs.set(routingKey,remoteURLs+'remote.origin.gh-resolved base');
remotes.set(routingKey,JSON.stringify({nameWithOwner:'fork/repo'}));
links.entries.get('default-route').at=0;links.refresh(cx);await tick();
assert.equal(routedReads(),beforeRouting+1,'Changing only gh-resolved rechecks the effective canonical repository at the footer TTL');
assert.equal(links.entries.get('default-route').repo,'fork/repo');
assert.equal(links.related(pr,'owner/repo','default-route')?.address==='default-route',false,'The old default repository immediately loses this robot');
assert.equal(links.related(pr,'fork/repo','default-route').address,'default-route');
links.entries.get('default-route').at=0;links.refresh(cx);await tick();assert.equal(routedReads(),beforeRouting+1,'Unchanged effective routing still avoids repeated GitHub lookups');
const named=allAgents.find(agent=>agent.address==='codex'),nameCalls=calls.length;named.title='Build worker';
assert.equal(links.related(pr,'owner/repo','codex').displayName,'Build worker');
assert.equal(links.related(pr,'owner/repo','codex').key,codexTarget.key,'Display name is not action identity');
assert.equal(links.displayName('codex'),'Build worker');assert.equal(calls.length,nameCalls,'Naming a tooltip adds no transport read');
// Managed stages select terminal roles without borrowing a reviewer's base branch.
const stagePr={...pr,number:1200,headRefName:'stage-head',repo:'owner/repo',key:'owner/repo#1200'};
function roleAgent(address,kind,prURL=stagePr.url.replace('922','1200'),extra={}) {
  add(address,{app:'codex',cwd:`/${address.replace('/','-')}`,branch:kind==='review'?'main':'stage-head'});
  const terminal=allTerminals.at(-1);terminal.state='live';terminal.labels={'crew.kind':kind,...(prURL===null?{}:{'crew.pr':prURL}),...extra};return terminal;
}
const ship=roleAgent('builder','ship',null),fix=roleAgent('fixer','fix'),reviewer=roleAgent('pc2/reviewer','review',undefined,{'crew.round':'1','crew.finding':'first defect\nsecond line','crew.approved':'a'.repeat(40)});
links.refresh(cx);await tick();
assert.equal(links.related(stagePr,'owner/repo',null,'build').address,'fixer','Explicit fix PR beats worker branch');
assert.equal(links.related(stagePr,'owner/repo','builder','build').address,'fixer');
fix.labels['crew.pr']='https://github.com/other/repo/pull/1200';
assert.equal(links.related(stagePr,'owner/repo',null,'build').address,'builder');
assert.equal(links.related(stagePr,'owner/repo',null,'review').address,'pc2/reviewer','Base-branch reviewer uses crew.pr only');
const roleTarget=links.related(stagePr,'owner/repo',null,'review');
assert.equal(roleTarget.availability,'live');assert.deepEqual({...roleTarget.crew},{kind:'review',pr:'https://github.com/owner/repo/pull/1200'},'Only role and PR link are read from Crew metadata');
assert.equal(links.related(stagePr,'other/repo',null,'review'),null);
reviewer.labels['crew.pr']='https://github.com/owner/repo/pull/1201';assert.equal(links.related(stagePr,'owner/repo',null,'review'),null);
delete reviewer.labels['crew.pr'];allPanes.find(p=>p.terminal==='pc2/reviewer').branch='stage-head';
assert.equal(links.related(stagePr,'owner/repo',null,'review'),null,'Reviewer branch never substitutes for missing crew.pr');
reviewer.labels['crew.pr']='https://github.com/owner/repo/pull/1200';
reviewer.state='finished';assert.equal(links.related(stagePr,'owner/repo',null,'review').availability,'ended');
connected=false;assert.equal(links.related(stagePr,'owner/repo',null,'review').availability,'disconnected');
const remoteReads=()=>calls.filter(c=>c.options?.on==='pc2'||c.cmd==='hc'&&c.args[1]?.startsWith('pc2/')).length;
const offline=remoteReads();links.refresh(cx);await tick();assert.equal(remoteReads(),offline,'Disconnect starts no remote reads; canonical warming for local targets stays independent');
connected=true;reviewer.state='live';assert.equal(links.related(stagePr,'owner/repo',null,'review').availability,'live');
assert.notEqual(links.related(stagePr,'owner/repo',null,'review').key,roleTarget.key,'Moved branch invalidates captured identity');
const {AggregatePulls}=cache.get(path.join(folder,'aggregate.js')).namespace;
const aggregate=new AggregatePulls({shown:()=>shown});
taskContext={scope:'role-home',tasks:[{id:'ship',terminal:'builder'},{id:'review',terminal:'pc2/reviewer'}],links:[{url:stagePr.url.replace('922','1200'),terminal:'builder',task:'ship'}]};
aggregate.context=taskContext;aggregate.entries.set(stagePr.key,{pr:stagePr,link:{targets:[{terminal:'builder'}]}});
let scoped=aggregate.roleTarget(stagePr,'review',links);assert.equal(scoped.terminal,'pc2/reviewer','Verified no-PR review task is eligible without adding a PR');
const beforeScoped=actions.length;aggregate.focus(stagePr,scoped,taskContext.scope,links);assert.equal(actions.at(-1)[1].terminal,'pc2/reviewer');assert.equal(actions.length,beforeScoped+1);
taskContext.tasks.pop();aggregate.focus(stagePr,scoped,taskContext.scope,links);assert.equal(actions.length,beforeScoped+1,'Lost home membership refuses captured stage focus');assert.equal(aggregate.roleTarget(stagePr,'review',links),null);
taskContext.tasks.push({id:'review',terminal:'pc2/reviewer'});taskContext={...taskContext,stale:true};aggregate.focus(stagePr,scoped,'role-home',links);assert.equal(actions.length,beforeScoped+1,'Stale coordinator has no role-focus authority');
taskContext=null;
const noContextFocus=actions.length;aggregate.focus(stagePr,{terminal:'pc2/reviewer',task:'review'},undefined);
assert.equal(actions.length,noContextFocus,'An absent aggregate context cannot authorize a fallback robot focus');
// Rows keep the shared fixtures for menu and motion actions below.
ship.labels['crew.pr']='https://github.com/owner/repo/pull/1200';
const ordinaryStage={...stagePr,key:undefined};
view.repo={name:'owner/repo'};view.context=JSON.stringify([place.cwd,place.on]);
taskContext=null;
// Scope retirement while the repository read is held must not start a footer read.
add('scoped-read',{cwd:'/scoped-read'});let releaseScoped,admitted=true;
heldRemote=new Promise(resolve=>{releaseScoped=resolve;});
const scopedLinks=new AgentLinks();scopedLinks.refresh(cx,address=>admitted&&address==='scoped-read');await tick();
const beforeObsoleteFooter=calls.filter(call=>call.cmd==='hc').length;admitted=false;
releaseScoped({code:0,stdout:JSON.stringify({nameWithOwner:'owner/repo'})});await tick();
assert.equal(calls.filter(call=>call.cmd==='hc').length,beforeObsoleteFooter,'Retired coordinator membership starts no footer follow-up');
assert.equal(scopedLinks.entries.size,0);
taskContext=null;
// Real PinSwap end-to-end for the row menu, source view types, tabs and machines.
// A reviewer's base branch/footer must not prevent the destination crew.pr pin.
Object.assign(modules['./ui.js'].U,{control:28,rowGap:2,gap:8,meta:12,font:13,radius:6});
const savedPlace={...place};let animationCases=0;
for(const mode of ['ordinary','coordinator'])for(const role of ['build','review'])for(const state of ['open','closed'])for(const remote of [false,true])for(const zoom of [1,1.3])for(const control of ['menu'])for(const initiallyPinned of mode==='ordinary'?[true,false]:[false]) {
  currentZoom=zoom;
  const number=4000+animationCases++,other=number+100,url=`https://github.com/owner/repo/pull/${number}`;
  const address=`${remote?'pc2/':''}motion-${number}`,terminal=roleAgent(address,role==='review'?'review':'ship',url);
  const sourceAddress=`source-${number}`;roleAgent(sourceAddress,'ship',`https://github.com/owner/repo/pull/${other}`);
  const agentRecord=allAgents.find(a=>a.address===address),targetPane=allPanes.find(p=>p.terminal===address);
  Object.assign(place,{terminal:sourceAddress,cwd:'/repo',on:null,app:'codex',space:'source-space',tab:'source-tab'});
  const panel=new main.namespace.default();panel.resetRepository();panel.view=state;panel.foldedRepositories=new Set();
  panel.repo={name:'owner/repo'};panel.root='/repo';panel.context=JSON.stringify([place.cwd,place.on]);
  const model=new AgentLinks();panel.agentLinks=model;model.refresh(cx,a=>a===address||a===sourceAddress);await tick();
  const plain={...ordinaryStage,number,state,stage:control==='chip'?role:null,url,headRefName:'stage-head'},old={...plain,number:other,url:`https://github.com/owner/repo/pull/${other}`,stage:control==='chip'?'build':null};
  panel.pulls[state]=[old,plain];panel.agentPull=initiallyPinned?other:null;
  let source,from;
  if(mode==='coordinator') {
    const group=new AggregatePulls({shown:()=>shown});panel.aggregate=group;
    taskContext={scope:`motion-${number}`,tasks:[{id:'target',terminal:address},{id:'source',terminal:sourceAddress}],links:[{url,terminal:address,task:'target'},{url:old.url,terminal:sourceAddress,task:'source'}]};group.context=taskContext;
    for(const [row,target]of [[old,sourceAddress],[plain,address]]){const key=`owner/repo#${row.number}`;group.entries.set(key,{pr:{...row,key,repo:'owner/repo'},link:{repo:'owner/repo',key,targets:[{terminal:target}]}});}
    panel.context=`tasks:${taskContext.scope}`;panel.repo=null;panel.root=null;panel.pulls={open:null,closed:null};panel.agentPull=null;
    panel.notices={sync(){return null;},presentation(){return null;},stop(){}};panel.enrollmentPicker={render(){return null;},stop(){}};panel.syncChecksFallback=()=>{};
    source=panel.renderAggregate(cx,colors);const window=panel.selectedTaskWindow;
    panel.taskMeasure(window,taskContext.scope,'viewport',{width:300*zoom,height:400*zoom},cx);
    panel.taskViewportMotion(window,taskContext.scope,{position:{x:280*zoom,y:230*zoom},bounds:{x:0,y:100*zoom,width:300*zoom,height:400*zoom}},'move',cx);
    from=4-window.offset;for(const item of window.range().items){if(item.row?.number===number)break;from+=item.height+item.gap;}
    assert.equal(find(source,'active-pull'),undefined,'Coordinator has no permanent active pin');
  } else {
    source=panel.renderPulls(colors);find(source,'pulls-body').attrs.on_size_change[0]({width:300*zoom,height:400*zoom},cx);
    from=initiallyPinned?87:80;for(const n of [number,other])find(source,`pr-${n}`).attrs.on_size_change[0]({width:286*zoom,height:74*zoom});
    find(source,`pr-${number}`).attrs.on_mouse_move[0]({position:{x:280*zoom,y:(100+from+10)*zoom},bounds:{x:7*zoom,y:(100+from)*zoom,width:286*zoom,height:74*zoom}});
    find(source,'pulls-body').attrs.on_mouse_move[0]({bounds:{x:0,y:100*zoom,width:300*zoom,height:400*zoom}});
  }
  const timers=[],motionCx={...cx,timer:{after:(ms,fn)=>{const timer={ms,fn,cancel(){this.cancelled=true;}};timers.push(timer);return timer;}}};
  const isChip=control==='chip';
  const sourceId=mode==='coordinator'?`owner/repo#${number}`:number,kind=isChip?'stage':'agent',button=isChip?find(source,`pr-stage-${sourceId}`):agentAction(panel,mode==='coordinator'?panel.aggregate.entries.get(`owner/repo#${number}`).pr:plain,{reviewer:role==='review'}),before=actions.length,offset=isChip?50:4;
  if(state==='closed'&&control==='menu') {
    assert.equal(button,undefined,'Closed PR has no live-agent fallback action');assert.equal(find(source,`pr-agent-slot-${sourceId}`),undefined);
    assert.equal(actions.length,before);assert.equal(panel.pinMotion?.current??null,null,'Absent closed robot cannot arm pin motion');continue;
  }
  button.attrs.on_mouse_down[1]({position:{x:280*zoom,y:(100+from+10)*zoom},bounds:{x:(isChip?213:269)*zoom,y:(100+from+offset)*zoom,width:(isChip?80:24)*zoom,height:(isChip?18:24)*zoom}},motionCx);button.attrs.on_click[0]({},motionCx);
  assert.equal(actions.length,before+1,'Chip focuses immediately, before animation');assert.equal(actions.at(-1)[1].terminal,address);
  const swap=panel.pinMotion.current;assert.ok(swap,`${mode}/${role}/${state}: pin motion armed`);assert.equal(swap.phase,'waiting');assert.equal(swap.target,address);
  assert.equal(Boolean(swap.snapshot.arrival),mode==='coordinator');assert.ok(Math.abs(swap.cards.find(c=>c.pr.number===number).from-from)<1e-6,'Chip starts at the measured row, not the robot glyph offset');
  if(mode==='ordinary'){assert.equal(panel.agentPull,initiallyPinned?other:null,'No optimistic pin selection');assert.equal(swap.snapshot.pinned?.number??null,initiallyPinned?other:null);}
  // Native focus acknowledgement selects another space and worktree. Use the
  // real retained-refresh/root/branch path before resolving the destination pin.
  taskContext=null;Object.assign(place,{terminal:address,space:agentRecord.space,tab:agentRecord.tab,cwd:terminal.cwd,on:remote?'pc2':null,app:'codex'});
  panel.refresh(motionCx);assert.equal(panel.pinMotion.current,swap,'Correct destination retains the pending motion across a context refresh');
  let waiting=panel.renderPulls(colors);assert.equal(find(waiting,`pin-swap-${swap.id}`),undefined);
  if(mode==='coordinator')assert.ok(find(waiting,`pin-origin-owner/repo#${number}`),'Coordinator body is retained as inert presentation');
  await tick();assert.equal(panel.branch,role==='review'?'main':'stage-head');assert.equal(panel.agentPull,number,'crew.pr pins the reviewer even on its base branch without a footer');
  let moving=panel.renderPulls(colors),overlay=find(moving,`pin-swap-${swap.id}`);assert.ok(overlay);
  const ghost=find(overlay,`swap-pr-${kind}-${number}`);if(isChip){assert.ok(ghost);assert.equal(ghost.attrs.on_click,undefined,'Moving chips cannot navigate');}else assert.equal(ghost,undefined,'Moving rows have no robot or menu action');
  assert.ok(Math.abs(find(overlay,`pin-swap-${swap.id}-${number}`).attrs.top[0]-from)<1e-6);
  overlay.attrs.on_size_change[0]({},motionCx);assert.equal(timers.find(t=>t.ms===3000).cancelled,true);
  timers.find(t=>t.ms===16).fn(motionCx);moving=panel.renderPulls(colors);overlay=find(moving,`pin-swap-${swap.id}`);
  assert.equal(find(overlay,`pin-swap-${swap.id}-${number}`).attrs.top[0],4,'The clicked row travels above its repository header');
  timers.find(t=>t.ms===352).fn(motionCx);const settled=panel.renderPulls(colors);
  assert.equal(panel.pinMotion.current,null);assert.ok(find(find(settled,'active-pull'),`pr-${number}`),'The destination commits the clicked pin after motion');assert.equal(actions.length,before+1,'Motion never delays or repeats focus');
  console.log(`PIN_MATRIX ${mode}/${role}/${state}/${remote?'pc2':'local'}/${zoom}/${control}/${initiallyPinned?'pinned':'unpinned'}: immediate focus; ${from}->4; destination pin committed`);
  await tick();
}
Object.keys(place).forEach(key=>delete place[key]);Object.assign(place,savedPlace);taskContext=null;currentZoom=1;
shown=false;const hiddenCalls=calls.length;view.render(cx);await tick();
assert.equal(calls.length,hiddenCalls,'Hidden Git panels start no agent scans');
await Promise.all(tasks);
// Actual row rendering shares native presentation collections for this frame,
// but a click resolves live identity again rather than trusting the snapshot.
{
  shown=true;connected=true;
  const number=4999,url=`https://github.com/owner/repo/pull/${number}`;
  const reviewer=roleAgent('pc2/frame-review','review',url);
  for(let i=0;i<120;i++)roleAgent(`noise-${i}`,'review','https://github.com/other/repo/pull/1');
  const model=new AgentLinks(),panel=new main.namespace.default();panel.resetRepository();panel.agentLinks=model;panel.repo={name:'owner/repo'};panel.view='open';panel.context=JSON.stringify([place.cwd,place.on]);panel.shown=()=>true;
  const rows=Array.from({length:30},(_,i)=>({...ordinaryStage,number:number+i,url:`https://github.com/owner/repo/pull/${number+i}`}));
  let snapshot;const capture=model.presentationSnapshot.bind(model);model.presentationSnapshot=()=>snapshot=capture();
  panel.renderPanel=()=>element().children(rows.map(pr=>panel.pullRow(colors,pr)));
  for(const key of Object.keys(nativeReads))nativeReads[key]=0;
  panel.render(cx);await tick();
  for(const key of ['agents','panes','spaces','terminals','machines'])assert.equal(nativeReads[key],1,`30 rows read native ${key} once per frame`);
  assert.equal(panel.agentPresentation,null,'Successful frames release their presentation snapshot');
  assert.equal(model.related(rows[0],'owner/repo',null,'review',undefined,snapshot).address,'pc2/frame-review');
  reviewer.labels['crew.pr']='https://github.com/owner/repo/pull/5000';
  assert.equal(model.related(rows[0],'owner/repo',null,'review',undefined,snapshot).address,'pc2/frame-review','An old snapshot is presentation only');
  assert.equal(model.related(rows[0],'owner/repo',null,'review'),null,'Action-time identity rejects the now-mismatched reviewer');
  for(const key of ['agents','panes','spaces','terminals'])assert.equal(nativeReads[key],2,`Action re-reads ${key}`);
  reviewer.labels['crew.pr']=url;
  const group=new AggregatePulls({shown:()=>true}),context={scope:'frame',tasks:[{id:'review',terminal:'pc2/frame-review'}],links:[]};group.context=context;
  let contextReads=0,verified=true;group.currentContext=()=>{contextReads++;return verified?context:null;};
  const coordinated=rows.map(pr=>({...pr,key:`owner/repo#${pr.number}`,repo:'owner/repo'}));
  for(const pr of coordinated)group.entries.set(pr.key,{pr,link:{targets:[{terminal:'pc2/frame-review'}]}});
  place.space='coordinator';
  const frame={...model.presentationSnapshot(),pullPresentations:{coordinator:{...context,displayOnly:true}}};
  assert.equal(group.roleTarget(coordinated[0],'review',model,frame)?.terminal,'pc2/frame-review');
  for(const pr of coordinated.slice(1))assert.equal(group.roleTarget(pr,'review',model,frame),null);
  assert.equal(contextReads,0,'The captured display provider facts require no live binds for these rows');
  verified=false;assert.equal(group.roleTarget(coordinated[0],'review',model),null,'Action rechecks provider verification outside the frame snapshot');assert.equal(contextReads,1);
}
// The production coordinator scan used to revalidate Crew once per candidate,
// including every unrelated terminal, before any row could render. Its async
// admission must remain fresh even when enumeration uses a frame snapshot.
{
  shown=true;connected=true;
  const model=new AgentLinks(),panel=new main.namespace.default();panel.resetRepository();panel.agentLinks=model;panel.view='open';panel.shown=()=>true;
  const group=panel.aggregate=new AggregatePulls({shown:()=>true}),member='pc2/frame-review';
  const context={scope:'scan-frame',tasks:[{id:'review',terminal:member}],links:[]};group.context=context;taskContext=context;panel.context='tasks:scan-frame';
  let reads=0,verified=true;group.currentContext=()=>{reads++;return verified?context:null;};
  panel.syncAggregate=()=>true;panel.syncMotionPreference=()=>{};panel.renderAggregate=()=>element();
  const jobs=[],scanCx={...cx,spawn:fn=>{jobs.push(fn);}};
  // A known entry must not trigger another native terminal collection read.
  model.entries.set(member,{...model.liveTarget(member),repo:'owner/repo',at:0});
  let unrelatedDirectories=0;
  const noisyPanes=allPanes.filter(p=>p.terminal!==member).map(p=>({p,descriptor:Object.getOwnPropertyDescriptor(p,'cwd')}));
  for(const {p,descriptor}of noisyPanes)Object.defineProperty(p,'cwd',{configurable:true,get(){unrelatedDirectories++;return descriptor.value;}});
  for(const key of Object.keys(nativeReads))nativeReads[key]=0;
  const tree=panel.render(scanCx);
  assert.equal(jobs.length,0,'The coordinator frame registers no host tasks');
  assert.equal(reads,0,'Candidate enumeration uses only captured display membership');
  for(const key of ['agents','panes','spaces','terminals','machines'])assert.equal(nativeReads[key],1,`Enumeration reuses frame ${key}`);
  assert.deepEqual([...model.pending.keys()],[member],'Only exact same-home live membership is selected');
  assert.equal(panel.agentPresentation,null);
  assert.equal(nativeReads.settings,1,'The entire frame shares one immutable settings/zoom read');
  assert.equal(unrelatedDirectories,0,'Select membership before resolving unrelated agent directories');
  for(const {p,descriptor}of noisyPanes)Object.defineProperty(p,'cwd',descriptor);
  model.entries.clear();
  const before=calls.length;verified=false;gitWorkReceipt(tree,scanCx);
  await Promise.all(jobs.map(fn=>fn(scanCx)));await tick();
  assert.ok(reads>0,'Async continuation resolves fresh provider authority after yielding');
  assert.equal(calls.length,before,'Retired membership starts no canonical repository or footer read');
  assert.equal(model.entries.size,0,'The old frame cannot publish an association after verification retires');
  assert.equal(model.pending.size,0);
}
console.log('PASS: Canonical role labels, isolated actions, metadata-line motion above repository headers, remote/background identity, freshness and bounded frame-local candidate enumeration');
