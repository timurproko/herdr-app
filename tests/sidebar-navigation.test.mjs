// Real Spaces and Agents views share a synthetic native selection snapshot.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element, svg, Popover, find} from './support/choice-menu.mjs';
import {t} from './support/git-row.mjs';

const spaces = ['coordinator', 'project', 'other'].map(id => ({
  id, name:id, named:true, machine:null, tabs:[{id:`tab-${id}`, active:true}], active:id==='other',
}));
const links = [{parent:'coordinator', child:'project', binding:'fixture'}];
const storage = new Map(), localStorage = {
  getItem:key=>storage.get(key) ?? null, setItem:(key,value)=>storage.set(key,value), removeItem:key=>storage.delete(key),
};
const cx = {focus_handle:()=>({focus(){}}), timer:{every(){}, after:(_ms,fn)=>fn()}, notify(){}, stop_propagation(){}};
const active = () => spaces.find(s=>s.active);
function select(id) { for (const space of spaces) space.active = space.id === id; }
const machineCommands = [];
const host = {
  hc:async args => { machineCommands.push(args[1]); return {code:0}; },
  spaces:()=>spaces, machines:()=>[{name:null,layout:'ready'},{name:'remote',layout:'ready'}],
  agents:()=>spaces.map(({id,active},seq)=>({address:id,space:id,space_name:id,pane:`pane-${id}`,title:id,status:'idle',focused:active,seq})),
  focused:()=>({space:active()?.id}), terminals:()=>[], panes:()=>[], props:()=>({}), theme:()=>t,
  window:()=>({active:true}), layout:()=>({id:'sidebar',size:{px:268}}), settings:()=>({zoom:1}),
  shared:key=>key==='agents.sort'?'grouped':null, setShared(){}, setAgentOrder(){}, openOverlay:assert.fail, watchFolder:assert.fail,
  run(command,args) {
    if (command==='space.select') select(args.id ?? spaces[args.index-1].id);
    else if (command==='tab.select') select(spaces.find(s=>s.tabs.some(tab=>tab.id===args.id)).id);
    else if (command==='pane.focus') select(host.agents().find(a=>args.pane ? a.pane===args.pane : a.address===args.terminal).space);
    else assert.fail(command);
  },
};
const modules = {
  'gpui-kit':{View:class{},div:element,svg,image:element},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{},InputState:{},ScrollHandle:{new:()=>({})}},
  'plugins.js':{pluginWorkspaceLinks:()=>links,pluginSpaceTags:()=>[],pluginMenuItems:()=>[],pluginEvent(){}},
  'program-icon.js':{programIcon:element},'directory.js':{paneDirectory:()=>({}),displaySpace:s=>s,spaceDirectory:()=>({})},
  'sidebar-scroll.js':{sidebarScroll:(_v,_id,_t,rows)=>element().children(rows)},
  'tab-arrival.js':{startTabArrivals(){},tabArrivalMotion:(_v,e)=>e},
};
const load = async mod => (await loadMod({mod,host,modules,globals:{localStorage},entry:'export {default as Main} from "./main.js";'})).Main;
const Spaces = await load('custom-spaces'), Agents = await load('custom-agents');
function start() {
  const view = new Spaces();
  view.refreshMachines = () => { view.machines = [{name:'remote',state:'connected'}]; };
  view.due = () => new Set(); // No Git probes.
  view.init({},cx);
  return view;
}
let view = start();
const agents = new Agents();agents.init({},cx);
const render = (compact=false) => { view.checkNew(cx); return element().children(view.grouped(t,compact)); };
const click = node => node.attrs.on_click[0]({},cx);
function selectCoordinator() {
  const row = find(render(),'space-coordinator');
  row.mouse.left({},cx);
  row.attrs.on_mouse_up[1]({},cx);
  assert.equal(active().id,'coordinator');
  assert.equal(find(render(),'space-coordinator').attrs.bg[0],t.selected);
}
click(find(render(),'space-fold-coordinator'));
const saved = storage.get('custom.spaces.parents.folded');
function assertHidden(route) {
  const tree = render();
  assert.equal(active().id,'project',route);
  assert.ok(!find(tree,'space-project'),route);
  assert.notEqual(find(tree,'space-coordinator').attrs.bg?.[0],t.selected,route);
  assert.equal(storage.get('custom.spaces.parents.folded'),saved,route);
}
selectCoordinator();
click(find(agents.render(cx),'ag-project'));
assertHidden('Agents pane.focus');
// Other routes converge at the native snapshot. Core can publish a gap before focus settles.
for (const [route, navigate] of [
  ['tab or Jump picker', () => host.run('tab.select',{id:'tab-project'})],
  ['Alt+2', () => host.run('space.select',{index:2})],
  ['palette', () => host.run('space.select',{id:'project'})],
  ['notification', () => host.run('pane.focus',{terminal:'project'})],
  ['Core focus', () => { select(null);render();select('project'); }],
]) {
  selectCoordinator();
  assert.ok(!find(render(),'space-project'));
  navigate();
  assertHidden(route);
}
view = start();
assertHidden('Restored with active project');
const compact = element().children(view.grouped(t,true));
assert.equal(find(compact,'space-project').attrs.bg[0],t.selected);
assert.equal(find(compact,'space-badge-project').kids[0],'2');
assertHidden('Return from compact rail');

// Like Agents, GPUI sends one native click for Enter/Space on a tabbable button.
// A second key handler, or bubbling into a machine header, would toggle twice.
function keyboardDisclosure(id, compact=false) {
  const target = active().id;
  for (const key of ['enter','space',' ']) for (const opening of [true,false]) {
    const tree = render(compact), button = find(tree,id);
    assert.equal(button.attrs.role[0],'button');
    assert.equal(button.attrs.tab_index?.[0],0,`${id} must be reachable by Tab`);
    assert.equal(typeof button.attrs.focus?.[0],'function');
    assert.equal(button.attrs.on_key_down,undefined,'Do not duplicate native button activation');
    assert.ok(button.attrs.accessibility_label[0].startsWith(opening?'Expand':'Collapse'));
    if (!compact && id.startsWith('machine-fold-'))
      assert.equal(find(tree,id.replace('-fold-','-')).attrs.tab_index,undefined,'Only the chevron owns the focus stop');
    let notifications=0, stopped=false;
    const eventCx = {...cx, notify(){notifications++;}, stop_propagation(){stopped=true;}};
    button.attrs.on_click[0]({key,click_count:1},eventCx);
    assert.equal(notifications,1,`${id}: ${key} toggles once`);
    if (!compact) assert.ok(stopped,'Disclosure click cannot reach the surrounding row');
    assert.equal(active().id,target,'Disclosure never selects the parent');
    const row = find(render(compact),`space-${target}`);
    assert.equal(Boolean(row),opening);
    if (opening) assert.equal(row.attrs.bg[0],t.selected);
  }
}
keyboardDisclosure('space-fold-coordinator');
assertHidden('Keyboard collapse restores the fold');
click(find(render(),'space-fold-coordinator'));
assert.equal(find(render(),'space-project').attrs.bg[0],t.selected);
assert.equal(active().id,'project');

// Machine folds are independent of project folds and survive changing inventory.
click(find(render(),'machine-fold-local'));
keyboardDisclosure('machine-fold-local');
keyboardDisclosure('machine-local',true);
view.machines = [];
select('other');
assert.ok(!find(render(),'space-other'),'Losing the last remote must not expose local spaces');
click(find(render(),'machine-fold-local'));
assert.equal(find(render(),'space-other').attrs.bg[0],t.selected);
spaces.push({id:'remote/work',name:'Work',machine:'remote',tabs:[]});
view = start();
for (const name of ['local','remote']) click(find(render(),`machine-fold-${name}`));
const machineFolds = storage.get('machines.folded');
select('remote/work');
assert.ok(!find(render(),'space-remote/work'));
let reconnect;
view.reconnect({name:'remote',target:'fixture'}, {...cx,spawn:fn=>{reconnect=fn(cx);}});
await reconnect;
assert.deepEqual(machineCommands,['rm','add']);
assert.equal(storage.get('machines.folded'),machineFolds);
view = start();
assert.ok(!find(render(),'space-remote/work'));
assert.ok(!find(render(),'space-project'));
keyboardDisclosure('machine-fold-remote');
keyboardDisclosure('machine-remote',true);
click(find(render(),'machine-fold-remote'));
assert.equal(find(render(),'space-remote/work').attrs.bg[0],t.selected);
assert.ok(!find(render(),'space-project'),'Opening one machine leaves the other folded');
