// Separate packaged mods must earn their own proof for cross-space colour writes.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';

const element=()=>{const n={kids:[],attrs:{}};let p;return p=new Proxy(n,{get:(o,k)=>k in o?o[k]:k==='then'?undefined:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{o.kids.push(c);return p;}:k==='children'?cs=>{o.kids.push(...cs);return p;}:(...args)=>{o.attrs[k]=args;return p;}});};
const find=(n,id)=>n?.attrs?.id?.[0]===id?n:(n?.kids??[]).map(c=>find(c,id)).find(Boolean);
const modules={
 'main.js':'src/features/menu/main.js','space-colors.js':'src/features/menu/space-colors.js',
 'space-color-state.js':'src/shared/space-color-state.js','ui.js':'src/ui/ui.js',
 'gpui-kit':{View:class{},div:element,svg:asset=>element().asset(asset)},
 'gpui-base':{v_flex:element,h_flex:element,Popover:{new:element},Input:{new:element}},
 'space-actions.js':{requestSpaceStart(){}},'directory.js':{displaySpace:s=>s,spaceDirectory:()=>({cwd:null})},'settings-dialog.js':{openSettings(){assert.fail('Unexpected Settings action');}},
 'tab-moves.js':{inspectTabMove(){assert.fail('Unexpected tab move');},tabMoveDestinations:()=>[],requestTabMove:()=>false},
 'sidebar-footer.js':{footerItems:()=>[]},'customization-updates.js':{customizationUpdateAvailable:()=>false},
 'modal-layout.js':{divider:element,dividerHeight:()=>0},'tab-rename.js':{requestInlineTabRename:()=>false},
 'space-rename.js':{requestInlineSpaceRename:()=>false},'close-space.js':{closeWithConfirmation(){assert.fail('Unexpected close');}},
};
const paletteKeys=['custom.space-colors','space.colors','custom.space-color-auto'];
const tick=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
const phases=['live','closed-live-terminal','finished','no-tasks'];
async function fixture(machine=null,phase='live',restart=false,childCount=1) {
 const id=value=>machine?`${machine}/${value}`:value,parent=id('coordinator'),child=id('fm-crew-home');
 const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true},
  'custom.space-colors':{[parent]:'ansi2',[child]:'ansi1'},'space.colors':{[parent]:'ansi2',[child]:'ansi1'},'custom.space-color-auto':{[child]:true}};
 const groups=[{id:parent,machine,tabs:[{id:id('c')}]},{id:child,machine,tabs:[{id:id('w')}]}];
 const panes=[{pane:id('cp'),tab:id('c'),terminal:id('t1')},{pane:id('wp'),tab:id('w'),terminal:id('t2')}];
 const terminals=[{address:id('t1'),state:'live',labels:{'custom.crew.home':'1'}},
  {address:id('t2'),state:'live',labels:{'crew.task':'task','crew.home':'home','herdr.space':'fm-crew-home'}}];
 const status={home:'C:/fixture/.crew',owner:{terminal:'t1',live:true},tasks:[{id:'task',terminal:'t2',state:'working',pr:null}]};
 const addProjectChild=i=>{
  const project=`child-${i}`,space=`fm-crew-home-project-${project}`,tab=id(`w${i+1}`),terminal=`t${i+2}`,task=`task${i+1}`;
  groups.push({id:id(space),machine,tabs:[{id:tab}]});panes.push({pane:id(`wp${i+1}`),tab,terminal:id(terminal)});
  terminals.push({address:id(terminal),state:'live',labels:{'crew.task':task,'crew.home':'home','herdr.space':space,'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':project,'crew.space.name':project}});
  status.tasks.push({id:task,terminal,project,state:'working',pr:null});
  state['custom.space-colors'][id(space)]='ansi1';state['space.colors'][id(space)]='ansi1';state['custom.space-color-auto'][id(space)]=true;
 };
 for(let i=1;i<childCount;i++)addProjectChild(i);
 let props={tab:'space',target:{id:child},overlay:'colour-menu'},requests=0,insideInit=false,hold=false,fail=false,now=100000,nativeLayout='ready';
 const jobs=[],waiting=[],warnings=[],closed=[];let sidebar,menu;
 const cx={focus_handle:()=>({focus(){}}),notify(){assert.equal(insideInit,false,'No synchronous notification in menu init');},stop_propagation(){},
  spawn(fn){jobs.push(Promise.resolve(fn(cx)));}}; // Native spawn may begin inline.
 const drain=async()=>{await Promise.resolve();if(state['custom.fleet.request'])sidebar.registry.pluginEvent('spaces.refresh',{cx});while(jobs.length)await Promise.all(jobs.splice(0));};
 const host={shared:k=>state[k],setShared:(k,v)=>{assert.equal(insideInit,false,'Lifecycle must yield before shared writes');state[k]=v;if(k==='custom.fleet.reads'&&menu)menu.registry.pluginWorkspaceLinks({presentation:true});},
  spaces:()=>groups,panes:()=>panes,terminals:()=>terminals,machines:()=>[{name:machine,layout:nativeLayout}],checking:()=>false,
  props:()=>props,agents:()=>[],keys:()=>[],updates:()=>({app:{ready:null}}),theme:()=>({foreground:'#eeeeee',muted:'#aaaaaa',dim:'#888888',hover:'#333333',border:'#444444',popover:'#222222'}),
  closeOverlay:o=>closed.push(o),openOverlay(){assert.fail('Unexpected overlay');},notify:n=>warnings.push(n),run(){assert.fail('No native command');},
  hc:async args=>{assert.equal(insideInit,false,'Status IO must yield out of menu init');assert.match(args.at(-1),/status '--all' '--json'/);requests++;
   if(hold)await new Promise(resolve=>waiting.push(resolve));if(fail)throw Error('Crew unavailable');
   return {code:0,stdout:JSON.stringify({code:0,stdout:Buffer.from(JSON.stringify(status)).toString('base64'),stderr:'',timed_out:false})};}};
 const load=mod=>loadMod({host,modules,mod,globals:{Date:class extends Date{static now(){return now;}}},
  entry:`export * as registry from './plugins.js';${mod==='custom-menu'?"export {default as Menu} from './main.js';":''}`});
 sidebar=await load('custom-spaces');
 sidebar.registry.pluginEvent('spaces.refresh',{cx});await drain();
 assert.equal(sidebar.registry.pluginWorkspaceLinks().length,childCount,'Sidebar freshly verifies its own packaged provider');
 if(phase!=='live') {
  status.tasks.forEach(task=>task.state='closed');
  if(phase!=='closed-live-terminal') {terminals.splice(1);panes.splice(1);groups.slice(1).forEach(group=>group.tabs=[]);}
  if(phase==='no-tasks')status.tasks=[];
  sidebar.registry.pluginEvent('spaces.refresh',{cx,force:true});await drain();
  assert.equal(sidebar.registry.pluginWorkspaceLinks().length,0,'Retained finished/empty fleets do not gain live move/worker authority');
 }
 assert.equal(sidebar.registry.pluginWorkspaceLinks({presentation:true}).length,childCount,'Every enumerated state is displayed attached');
 if(restart) {
  if(restart==='display-only') {delete state['custom.fleet.links'];delete state['custom.fleet.reads'];}
  sidebar=await load('custom-spaces');
  assert.equal(sidebar.registry.pluginWorkspaceLinks().length,0,'Restart cannot trust persisted success tokens');
 }
 menu=await load('custom-menu');
 assert.equal(menu.registry.pluginWorkspaceLinks({presentation:true}).length,childCount,'Shared identity restores the menu presentation');
 assert.equal(menu.registry.pluginWorkspaceLinks().length,0,'Sidebar verification does not authorize a separate menu instance');
 const setMenuSource=source=>{props={...props,target:{id:source}};};
 const open=(source=child)=>{setMenuSource(source);const view=new menu.Menu();insideInit=true;try{view.init({},cx);}finally{insideInit=false;}return view;};
 const palette=()=>JSON.stringify(paletteKeys.map(k=>state[k]));
 return {state,parent,child,status,groups,panes,terminals,id,sidebar,menu,cx,open,setMenuSource,drain,palette,warnings,closed,waiting,addProjectChild,
  get requests(){return requests;},set hold(v){hold=v;},set fail(v){fail=v;},set layout(v){nativeLayout=v;},advance(ms){now+=ms;}};
}

// Use the rendered handlers, including callbacks captured before the native snapshot changes.
function colorChoice(f,view,index,input) {
 const tree=view.render(f.cx);
 if(input==='mouse') {
  const click=find(tree,`space-color-${index}`).attrs.on_click[0];
  return ()=>click({},f.cx);
 }
 const key=key=>tree.attrs.on_key_down[0]({key},f.cx);
 key('right');
 for(let i=0;i<8 && view.colorAt!==index;i++)key('left');
 assert.equal(view.colorAt,index);
 return ()=>key('enter');
}
function refused(f,choose,reason) {
 const before=f.palette(),warnings=f.warnings.length,closed=f.closed.length;
 choose();
 assert.equal(f.palette(),before,reason);
 assert.equal(f.closed.length,closed,'Refusal keeps the menu open');
 assert.equal(f.warnings.length,warnings+1);
 assert.equal(f.warnings.at(-1).title,'Space colour unavailable');
 assert.equal(f.warnings.at(-1).body,'The linked spaces changed or could not be verified. Reopen this menu.');
}
const otherColors=(f,id)=>Object.fromEntries(paletteKeys.map(k=>[k,Object.fromEntries(Object.entries(f.state[k]).filter(([key])=>key!==id))]));

// Direct colour works cold; child-to-coordinator writes require witnessed verification.
// Both paths keep the palette target and child preferences across retained and restarted states.
for(const machine of [null,'pc2'])for(const phase of phases)for(const restart of [false,'persisted','display-only'])for(const origin of ['parent','child'])for(const automatic of [false,true]) {
 const f=await fixture(machine,phase,restart),requests=f.requests,view=f.open(f[origin]),retarget=origin==='child';
 const others=otherColors(f,f.parent);
 assert.equal(f.requests,requests,'Opening never starts synchronous IO');
 assert.equal(find(view.render(f.cx),'space-color-2').attrs.border_color[0],'#eeeeee','Palette still reflects the captured coordinator');
 if(retarget) {
  refused(f,colorChoice(f,view,5,'mouse'),'A cold child menu cannot borrow sidebar proof');
  await f.drain();
  assert.equal(f.requests,requests+1,'A cold retargeted menu requests bounded verification from Spaces');
  assert.equal(f.menu.registry.pluginWorkspaceLinks().length,phase==='live'?1:0,'Colour permission must not broaden live move/worker links');
 }
 assert.equal(view.colorReady(),true,`${machine}/${phase}/restart=${restart}/${origin}`);
 colorChoice(f,view,automatic?0:5,automatic?'keyboard':'mouse')();
 assert.equal(f.state['custom.space-colors'][f.parent],automatic?undefined:'ansi5');
 if(automatic)assert.equal(f.state['custom.space-color-auto'][f.parent],true);
 assert.deepEqual(otherColors(f,f.parent),others,'No child colour or Automatic preference changes');
 assert.deepEqual(f.closed,['colour-menu']);
 const reopened=f.open(f[origin]);await f.drain();assert.equal(reopened.colorReady(),true);
 assert.equal(f.requests,requests+Number(retarget),'Direct palettes do not request verification; child palettes reuse witnessed proof while fresh');
}

// A menu can witness the sidebar's shared in-flight read without launching a duplicate.
for(const machine of [null,'pc2'])for(const phase of phases) {
 const f=await fixture(machine,phase),requests=f.requests;f.hold=true;
 f.sidebar.registry.pluginEvent('spaces.refresh',{cx:f.cx,force:true});await tick();assert.equal(f.requests,requests+1);
 const view=f.open();await tick();assert.equal(f.requests,requests+1,'The shared lease coalesces menu/sidebar verification');
 const before=f.palette();view.chooseColor('ansi5',f.cx);assert.equal(f.palette(),before,'An unfinished read is not authority');
 f.waiting.shift()();f.hold=false;await f.drain();
 assert.equal(view.colorReady(),true,'The menu witnesses completion of the joined read for the exact displayed pair');
 view.chooseColor('ansi5',f.cx);assert.equal(f.state['custom.space-colors'][f.parent],'ansi5');
}

// Fresh action permission never bypasses the captured pair or stale/missing/disabled guards.
for(const machine of [null,'pc2'])for(const phase of phases)for(const change of ['home','disable','plugin','missing','missing-parent','failure','expired','adoption','owner','cross-machine','layout']) {
 const f=await fixture(machine,phase,true),view=f.open();
 if(change==='failure')f.fail=true;
 await f.drain();const before=f.palette();
 if(change==='home') {
  f.status.home='C:/replacement/.crew';f.menu.registry.pluginEvent('workspace.context.refresh',{cx:f.cx,force:true});await f.drain();
  assert.equal(view.colorReady(),false,'Replacement cannot authorize the previously captured binding');
 }
 if(change==='disable')f.state['custom.spaces.preferences'].connectFleetToCoordinator=false;
 if(change==='plugin')f.state['custom.plugins'].crew.enabled=false;
 if(change==='missing')f.groups.pop();
 if(change==='missing-parent')f.groups.shift();
 if(change==='expired')f.advance(30001);
 if(change==='adoption') {
  f.groups[1].tabs.push({id:f.id('intruder-tab')});
  f.panes.push({pane:f.id('intruder-pane'),tab:f.id('intruder-tab'),terminal:f.id('intruder')});
  f.terminals.push({address:f.id('intruder'),state:'live',labels:{'crew.task':'intruder','crew.home':'different','herdr.space':'fm-crew-home'}});
 }
 if(change==='owner')f.terminals[0].state='finished';
 if(change==='cross-machine')f.groups[1].machine=machine===null?'elsewhere':null;
 if(change==='layout')f.layout='loading';
 view.chooseColor('ansi5',f.cx);assert.equal(f.palette(),before,`${change}: no stale colour write or fleet fallback`);
 assert.equal(f.warnings.at(-1).title,'Space colour unavailable');assert.equal(f.closed.length,0);
 if(change==='failure') {const retry=f.open();await f.drain();assert.equal(retry.colorReady(),false,'Failed menu verification cannot borrow persisted success');}
}
// Fresh owner proof alone cannot authorize an unattested retained display relationship.
for(const machine of [null,'pc2'])for(const field of ['displayIdentity','displaySignature']) {
 const f=await fixture(machine,'finished'),view=f.open();await f.drain();
 delete f.state['custom.fleet.links'].entries[machine??'local'][field];
 const before=f.palette();view.chooseColor('ansi5',f.cx);assert.equal(f.palette(),before,'The exact retained pair needs its own successful-read proof');
 f.menu.registry.pluginEvent('workspace.context.refresh',{cx:f.cx,force:true});await f.drain();
 view.chooseColor('ansi5',f.cx);assert.equal(f.state['custom.space-colors'][f.parent],'ansi5','Fresh unchanged-pair verification restores colour permission');
}

// An empty fleet without verified history is NOT a displayed pair and cannot be guessed.
for(const machine of [null,'pc2']) {
 const f=await fixture(machine,'no-tasks','display-only');
 delete f.state['custom.fleet.display'];delete f.state['custom.fleet.links'];
 f.sidebar.registry.pluginEvent('spaces.refresh',{cx:f.cx,force:true});await f.drain();
 assert.equal(f.sidebar.registry.pluginWorkspaceLinks({presentation:true}).length,0);
 const view=f.open(),parentColor=f.state['custom.space-colors'][f.parent];await f.drain();view.chooseColor('ansi5',f.cx);
 assert.equal(f.state['custom.space-colors'][f.parent],parentColor,'No history means independent spaces, not an inferred coordinator target');
 assert.equal(f.state['custom.space-colors'][f.child],'ansi5');
}
// Any verified child of a multi-child coordinator can still target that coordinator.
for(const machine of [null,'pc2'])for(const childCount of [2,3])for(const phase of phases)for(const origin of ['first','last'])for(const automatic of [false,true]) {
 const f=await fixture(machine,phase,'persisted',childCount),source=origin==='first'?f.child:f.groups.at(-1).id;
 const view=f.open(source);
 refused(f,colorChoice(f,view,5,'mouse'),'Sibling display links cannot borrow sidebar freshness');
 await f.drain();assert.equal(view.colorReady(),true,`${machine}/${childCount}/${phase}/${origin}: verified siblings form one colour target`);
 const provider=f.menu.registry.pluginById('crew'),original=provider.workspaceLinks;provider.workspaceLinks=options=>original(options).slice().reverse();
 const others=otherColors(f,f.parent);
 colorChoice(f,view,automatic?0:5,automatic?'keyboard':'mouse')();
 assert.equal(f.state['custom.space-colors'][f.parent],automatic?undefined:'ansi5');
 if(automatic)assert.equal(f.state['custom.space-color-auto'][f.parent],true);
 assert.deepEqual(otherColors(f,f.parent),others,'Every sibling keeps its own preference');
 assert.deepEqual(f.closed,['colour-menu']);
}
for(const machine of [null,'pc2'])for(const change of ['binding','parent','duplicate']) {
 const f=await fixture(machine,'live',false,2),view=f.open();await f.drain();assert.equal(view.colorReady(),true);
 const provider=f.menu.registry.pluginById('crew'),original=provider.workspaceLinks;
 provider.workspaceLinks=options=>{
  const links=original(options),pair=links.find(l=>l.child===f.child);
  if(change==='duplicate')return [...links,{...pair}];
  return links.map(l=>l===pair?{...l,[change]:change==='binding'?'foreign-binding':'other-coordinator'}:l);
 };
 refused(f,colorChoice(f,view,5,'mouse'),`${change}: a stale child menu cannot write a different space`);
}

// Exercise the two churn races through both actions, with a stale child menu as a control.
for(const input of ['mouse','keyboard'])for(const change of ['worker-exit','arrival-pending','arrival-verified']) {
 const f=await fixture(null,'live',false,3),childView=f.open();await f.drain();assert.equal(childView.colorReady(),true);
 const staleChild=colorChoice(f,childView,5,input);
 const view=f.open(f.parent),index=input==='mouse'?5:0,choose=colorChoice(f,view,index,input);
 if(change==='worker-exit') {
  f.terminals.splice(1,1);f.panes.splice(1,1);f.groups[1].tabs=[];
  assert.equal(f.status.tasks[0].state,'working','Core removes the worker before Crew records completion');
  f.sidebar.registry.pluginEvent('spaces.refresh',{cx:f.cx,force:true});await f.drain();
  assert.equal(f.state['custom.fleet.diagnostics'].entries.local.lastFailure.reason,'membership-incomplete');
 } else {
  f.addProjectChild(3);
 }
 assert.equal(f.menu.registry.pluginWorkspaceLinks({presentation:true}).length,3,'Remembered children still display');
 // The fixture uses one props slot, so restore the menu identity before invoking each captured handler.
 f.setMenuSource(f.child);
 refused(f,staleChild,`${change}: child palette still requires fresh block proof`);
 f.setMenuSource(f.parent);
 if(change==='arrival-verified') {
  f.sidebar.registry.pluginEvent('spaces.refresh',{cx:f.cx,force:true});await f.drain();
  assert.equal(f.menu.registry.pluginWorkspaceLinks({presentation:true}).length,4,'The open parent palette now has a different displayed block');
 }
 const others=otherColors(f,f.parent),warnings=f.warnings.length;
 choose();
 assert.equal(f.state['custom.space-colors'][f.parent],index===0?undefined:'ansi5',`${change}: direct choice works during churn`);
 if(index===0)assert.equal(f.state['custom.space-color-auto'][f.parent],true);
 assert.deepEqual(otherColors(f,f.parent),others);
 assert.equal(f.warnings.length,warnings);
 assert.deepEqual(f.closed,['colour-menu']);
}

for(const machine of [null,'pc2'])for(const input of ['mouse','keyboard'])for(const change of ['removed','same-name replacement','different machine']) {
 const f=await fixture(machine);f.groups[0].name='Coordinator';
 const view=f.open(f.parent),choose=colorChoice(f,view,5,input);
 if(change==='removed')f.groups.shift();
 if(change==='same-name replacement')f.groups[0]={...f.groups[0],id:f.id('new-coordinator')};
 if(change==='different machine')f.groups[0].machine=machine===null?'pc2':null;
 refused(f,choose,`${change}: only the captured live ID and machine may be written`);
}
console.log('PASS direct colour during worker exits and arrivals, native source guards, mouse/keyboard and Automatic, inherited preferences and verified child retargeting');
