import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi,kitModule} from './support/panel-kit.mjs';
import {projectLinkedRows} from '../src/shared/workspace-links.js';

function element() {
  const node = { attrs: {}, kids: [] }; let proxy;
  proxy = new Proxy(node, { get(target, key) {
    if (key in target) return target[key];
    if (key === 'then') return undefined;
    if (key === 'when') return (yes, fn) => yes ? fn(proxy) : proxy;
    if (key === 'child') return child => { node.kids.push(child); return proxy; };
    if (key === 'trigger' || key === 'content') return child => { node.attrs[key]=[child];node.kids.push(child);return proxy; };
    if (key === 'children') return children => { node.kids.push(...children); return proxy; };
    return (...args) => { node.attrs[key] = args; return proxy; };
  } });
  return proxy;
}
function nodes(node, out = []) {
  if (node && typeof node === 'object') { out.push(node); for (const child of node.kids ?? []) nodes(child, out); }
  return out;
}
const list = [
  { address: 't0', space: 's0', space_name: 'Pinned', pinned: true, status: 'idle' },
  { address: 't1', space: 's1', space_name: 'a1', status: 'idle' },
  { address: 't2', space: 's2', space_name: 'Other', status: 'working' },
  { address: 'pc2/t3', space: 'pc2/s1', space_name: 'remote-folder', status: 'blocked' },
  { address: 't4', space: 's3', space_name: 'a1', status: 'idle' },
  { address: 't5', space: 's4', space_name: 'A1', status: 'idle' },
  { address: 't6', space: 's5', space_name: 'Pinned', status: 'idle' },
].map((agent, seq) => ({ ...agent, pane: `p-${agent.address}`, title: `Task ${seq}`, seq }));
let sort = 'grouped', width = 268, order;
let paneList = [], terminalList = [], selection = null;
let spaceList = list.map(a=>({id:a.space,name:a.address.includes('/')?'a1':a.space_name,machine:a.address.includes('/')?'pc2':null}));
let links=[],linkQueries=0;
const calls = [], overlays = [], storage = new Map();
const host = {
  agents: () => list, terminals: () => terminalList, panes: () => paneList, focused: () => selection,
  spaces: () => spaceList, home: () => 'C:/Users/me', settings:()=>({zoom:1}),
  run: (...args) => calls.push(args), theme: () => ({}), shared: () => sort,
  setShared() {}, setAgentOrder: value => { order = Array.from(value); },
  openOverlay: value => overlays.push(value), closeOverlay() {}, props: () => ({}),
  window: () => ({ platform: 'windows' }), layout: () => ({ id: 'sidebar', size: { px: width } }),
};
const context = vm.createContext({ localStorage: {
  getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key),
} });
const dependencies = {
  'gpui-kit': { View: class {}, div: element, image: element, svg: element },
  'gpui-base': { v_flex: element, h_flex: element },
  './ui.js': { ...realUi(element), U: {}, emptyState: element, slot: element, itemHover() {}, statusBulb: element, menuSurface: (_t, el) => el, chevron: element, menuHeading: element },
  './program-icon.js': { programIcon: element },
  './workspace-links.js': {projectLinkedRows},
  './plugins.js': { pluginWorkspaceLinks:context=>{assert.equal(context.presentation,true);linkQueries++;return links;}, pluginMenuItems:(name) => {
    assert.equal(name, 'agents.context');
    return [{id:'other',run(){throw Error('Agent clicks must not run plugin menu actions');}}];
  } },
  './sidebar-scroll.js': { sidebarScroll: (_view, _id, _t, rows) => element().children(rows) },
  './link-hover.js': { readLinkHover:()=>null, writeLinkHover(){}, clearLinkHover(){}, linkHoverToken:()=>'agents:fixture', gitPanelShown:()=>false },
  './host.js': host,
};
const mod = new vm.SourceTextModule(fs.readFileSync(new URL('../src/features/agents/main.js', import.meta.url), 'utf8'), { context });
const native = new vm.SyntheticModule(Object.keys(host), function() {
  for (const [key, value] of Object.entries(host)) this.setExport(key, value);
}, { context });
const terminalLabels = new vm.SourceTextModule(fs.readFileSync(new URL('../src/integration/herdr/terminal-labels.js', import.meta.url), 'utf8'), { context });
await terminalLabels.link(() => { throw Error('Unexpected terminal-label dependency'); });
const directory = new vm.SourceTextModule(fs.readFileSync(new URL('../src/ui/directory.js', import.meta.url), 'utf8'), { context });
const providerModules = new Map();
function providerModule(url) { const key=String(url);if(!providerModules.has(key))providerModules.set(key,new vm.SourceTextModule(fs.readFileSync(url,'utf8'),{context,identifier:key}));return providerModules.get(key); }
const provider = providerModule(new URL('../src/integration/agent-context/context.js',import.meta.url));
await provider.link((name,ref)=>providerModule(new URL(name,ref.identifier)));
await directory.link(name => name === './host.js' ? native : name === './terminal-labels.js' ? terminalLabels : provider);
const groupDisclosure=new vm.SourceTextModule(fs.readFileSync(new URL('../src/shared/group-disclosure.js',import.meta.url),'utf8'),{context});
await mod.link(name => name === './group-disclosure.js' ? groupDisclosure : name === './panel-kit.js' ? kitModule(context) : name === './directory.js' ? directory : name === './host.js' ? native : new vm.SyntheticModule(Object.keys(dependencies[name]), function() {
  for (const [key, value] of Object.entries(dependencies[name])) this.setExport(key, value);
}, { context }));
await mod.evaluate();
const agents = new mod.namespace.default();
const cx = { focus_handle:()=>({focus(){}}), timer: { every() {}, after:(_ms,fn)=>fn() }, notify() {}, stop_propagation() {} };
agents.init({}, cx);
function render() {
  const all = nodes(agents.render(cx));
  return {
    all, byId: id => all.find(node => node.attrs.id?.[0] === id),
    rows: all.map(node => node.attrs.id?.[0]).filter(id => id?.startsWith('ag-') && !['ag-sort', 'ag-header'].includes(id)),
  };
}
const expected = ['t0', 't1', 'pc2/t3', 't4', 't2', 't5', 't6'];
let view = render();
assert.deepEqual(view.all.filter(node => node.attrs.id?.[0]?.startsWith('sp-')).map(node => node.kids[0].kids[0]), ['a1', 'Other', 'A1', 'Pinned'], 'Same displayed name merges across machines; case still separates');
assert.deepEqual(order, expected);
assert.deepEqual(view.rows, expected.map(address => `ag-${address}`));
assert.equal(view.byId('agent-count-sp-a1').kids[0].kids[0], '3', 'Merged count totals every machine');
assert.ok(!nodes(view.byId('ag-t1')).some(node => node.kids.includes('pc2')), 'Local rows keep no machine label');
agents.groupFolds.setAll(false); agents.groupFolds.add('sp-a1').add('sp-A1');
assert.ok(render().byId('agent-group-status-sp-a1'), 'A folded merged group shows its remote blocked member\'s status');
assert.ok(render().byId('agent-group-status-sp-A1'), 'An idle-only folded group shows its Idle dot');
agents.groupFolds.setAll(false);
// One summary, independent of member order: Needs you > Working > Done > Idle.
{
  const saved=list.map(a=>({...a})),changed=structuredClone(agents.changed),held=agents.held,statusSlot=agents.statusSlot;
  agents.statusSlot=function(t,a,compact){return statusSlot.call(this,t,a,compact).fixture_status(a.status);};
  const indicator=(id,v=render())=>v.byId(`agent-group-status-${id}`)?.attrs.fixture_status?.[0];
  const statuses=['blocked','working','done','idle','unknown'];
  for(const states of statuses.flatMap(a=>statuses.flatMap(b=>statuses.map(c=>[a,b,c])))) {
    for(const [i,address] of ['t1','pc2/t3','t4'].entries())list.find(a=>a.address===address).status=states[i];
    agents.groupFolds.add('sp-a1');
    const expected=['blocked','working','done','idle'].find(s=>states.includes(s));
    assert.equal(indicator('sp-a1'),expected);
    assert.equal(render().byId('agent-count-sp-a1').kids[0].kids[0],'3');
    agents.groupFolds.delete('sp-a1');assert.equal(indicator('sp-a1'),undefined,'Expanded header remains unchanged');
  }
  list.find(a=>a.address==='t1').status='idle';list.find(a=>a.address==='pc2/t3').status='done';list.find(a=>a.address==='t4').status='idle';
  terminalList.push({address:'pc2/kid',parent:'pc2/t3',state:'live',status:'working'},
    {address:'pc2/grandkid',parent:'pc2/kid',state:'live',status:'error'},
    {address:'finished',parent:'t1',state:'live',status:'done'},
    {address:'gone',parent:'t1',state:'exited',status:'blocked'});
  agents.folded.add('pc2/t3');agents.groupFolds.add('sp-a1');
  assert.equal(indicator('sp-a1'),'blocked','Nested Error keeps attention precedence under parent folds');
  terminalList.find(t=>t.address==='pc2/grandkid').status='done';
  assert.equal(indicator('sp-a1'),'working','Nested Working beats Done; child Done normalizes to Idle');
  for(const address of ['t1','pc2/t3','t4'])list.find(a=>a.address===address).status='unknown';
  terminalList.find(t=>t.address==='pc2/kid').status='done';
  assert.equal(indicator('sp-a1'),'idle','Normalized live child Done supplies Idle even under a folded remote parent');
  terminalList.splice(-4);agents.folded.delete('pc2/t3');
  assert.equal(indicator('sp-a1'),undefined,'Unknown-only members invent no status after live descendants disappear');
  list.find(a=>a.address==='t1').status='idle';list.find(a=>a.address==='pc2/t3').status='done';list.find(a=>a.address==='t4').status='idle';
  for(const address of ['t1','pc2/t3','t4'])list.find(a=>a.address===address).pinned=true;
  agents.groupFolds.add('pinned');
  assert.equal(indicator('pinned'),'done','Pinned Done+Idle remains green');
  list.find(a=>a.address==='t1').status='working';
  assert.equal(indicator('pinned'),'working','Pinned Working beats Done');
  for(const a of list.filter(a=>a.pinned))a.status='idle';
  assert.equal(indicator('pinned'),'idle','Pinned idle-only membership shows the same fallback');
  sort='priority';agents.groupFolds.setAll(true);
  assert.equal(render().all.filter(n=>String(n.attrs.id?.[0]).startsWith('agent-group-status-')).length,0,'Priority keeps no header indicators, including Pinned');
  sort='grouped';list.splice(0,list.length);
  assert.equal(render().all.filter(n=>String(n.attrs.id?.[0]).startsWith('agent-group-status-')).length,0,'An empty agent list has no summary indicators');
  assert.equal(render().byId('pinned'),undefined,'No empty Pinned group is fabricated');
  assert.equal(render().byId('sp-a1'),undefined,'No empty Space group is fabricated');
  agents.groupFolds.setAll(false);list.splice(0,list.length,...saved);agents.changed=changed;agents.held=held;agents.statusSlot=statusSlot;
}
assert.ok(nodes(view.byId('ag-pc2/t3')).some(node => node.kids.includes('pc2')));
view.byId('ag-pc2/t3').attrs.on_click[0]();
assert.deepEqual(structuredClone(calls.at(-1)), ['pane.focus', { pane: 'p-pc2/t3' }]);
assert.ok(view.byId('pinned')); assert.ok(view.byId('sp-Pinned'));
// Every click count keeps ordinary navigation, never an editor or plugin action.
const overlayCount = overlays.length;
assert.equal(agents.renameFromClick, undefined, 'Retired inline editor has no entrypoint');
for (const mode of ['grouped', 'priority']) for (const size of [268, 44]) {
  sort = mode; width = size;
  for (const address of ['t0', 't1', 'pc2/t3']) for (const count of [1, 2, 3]) {
    const row = render().byId(`ag-${address}`), before = calls.length;
    row.attrs.on_click[0]({click_count:count}, cx);
    assert.equal(calls.length, before + 1);
    assert.deepEqual(structuredClone(calls.at(-1)), ['pane.focus', {pane:`p-${address}`}]);
    assert.ok(!render().all.some(node => node.attrs.id?.[0]?.startsWith('agent-rename-')));
  }
}
sort = 'grouped'; width = 268;
terminalList.push({address:'tchild',parent:'t1',state:'live',status:'idle',name:'Child'});
for (const count of [1, 2, 3]) {
  const subrow = render().byId('sub-tchild'), before = calls.length;
  subrow.attrs.on_click[0]({click_count:count}, cx);
  assert.equal(calls.length, before + 1);
  assert.deepEqual(structuredClone(calls.at(-1)), ['terminal.peek', {terminal:'tchild'}]);
}
terminalList.pop();
assert.equal(overlays.length, overlayCount, 'Agent clicks never open a rename modal or context menu');
view = render();
view.byId('sp-a1').attrs.on_click[0]({}, cx);
view = render();
assert.deepEqual(view.rows, ['ag-t0', 'ag-t2', 'ag-t5', 'ag-t6'], 'One fold hides every machine\'s members');
assert.deepEqual(order, expected, 'Folding does not change agent navigation membership');
view.byId('sp-a1').attrs.on_click[0]({}, cx);
assert.deepEqual(render().rows, expected.map(address => `ag-${address}`));
let notified=0;const foldCx={stop_propagation(){},notify(){notified++;}};
const beforeFoldActions=calls.length;
// Bubble a click from the actual label/count/glyph leaf through its ancestors.
// A nested disclosure would produce two actions, even if it stopped propagation.
// GPUI dispatches a button-role activation click after its key handler, even
// when that handler stops propagation. Model both paths to catch double toggles.
function keyOn(header,key) {
  header.attrs.on_key_down?.[0]({key},foldCx);
  if(['enter','space',' '].includes(key)&&header.attrs.role?.[0]==='button'&&header.attrs.tab_index?.[0]===0)
    header.attrs.on_click[0]({click_count:1},foldCx);
}
function clickFrom(root,target) {
  const path=[];
  function locate(node) {
    if(!node || typeof node!=='object')return false;
    path.push(node);if(node===target)return true;
    for(const child of node.kids??[])if(locate(child))return true;
    path.pop();return false;
  }
  assert.ok(locate(root));let actions=0,halted=false;
  for(const node of path.reverse())if(node.attrs.on_click){actions++;node.attrs.on_click[0]({}, {...foldCx,stop_propagation(){halted=true;}});if(halted)break;}
  assert.equal(actions,1,'Every header area reaches exactly one row action');
}
for(const mode of ['grouped','priority']) {
  sort=mode;agents.groupFolds.setAll(false);
  const ids=render().all.filter(node=>node.attrs.id?.[0]==='pinned'||/^(sp-|sec-)/.test(node.attrs.id?.[0]??'')).map(node=>node.attrs.id[0]);
  for(const id of ids) {
    for(const folded of [false,true])for(const area of ['label','count','chevron']) {
      folded?agents.groupFolds.add(id):agents.groupFolds.delete(id);
      const header=render().byId(id),label=header.kids[0].kids[0],all=nodes(header);
      assert.equal(header.attrs.role[0],'button');assert.equal(header.attrs.tab_index[0],0);
      assert.equal(header.attrs.accessibility_label[0],`${folded?'Expand':'Collapse'} ${label}, ${folded?'collapsed':'expanded'}`);
      assert.deepEqual(all.filter(node=>node.attrs.on_click),[header],'The row owns the only click handler');
      assert.deepEqual(all.filter(node=>node.attrs.tab_index),[header],'The row owns the only focus stop');
      assert.equal(header.attrs.on_key_down,undefined,'Native button activation must not be duplicated by a key handler');
      for(const child of all.slice(1))for(const attr of ['hover','active','pressed','focus','cursor_pointer','on_key_down','on_mouse_down','role','accessibility_label'])
        assert.equal(child.attrs[attr],undefined,`Passive header child has no ${attr}`);
      const count=all.find(node=>node.attrs.id?.[0]===`agent-count-${id}`),chevron=all.find(node=>node.attrs.id?.[0]===`agent-group-fold-${id}`);
      const leaf=node=>node.kids.find(child=>child&&typeof child==='object')?leaf(node.kids.find(child=>child&&typeof child==='object')):node;
      const before=notified;
      clickFrom(header,leaf(area==='label'?header.kids[0]:area==='count'?count:chevron));
      assert.equal(notified,before+1);assert.equal(agents.groupFolds.has(id),!folded);
    }
    for(const key of ['enter','space',' '])for(const folded of [false,true]) {
      folded?agents.groupFolds.add(id):agents.groupFolds.delete(id);
      const before=notified;
      keyOn(render().byId(id),key);
      assert.equal(notified,before+1,'One native button keyboard activation toggles exactly once');
      assert.equal(agents.groupFolds.has(id),!folded);
      assert.match(render().byId(id).attrs.accessibility_label[0],new RegExp(`${folded?'expanded':'collapsed'}$`),'Accessible state follows keyboard disclosure');
    }
    const before=notified;keyOn(render().byId(id),'escape');assert.equal(notified,before);
  }
}
assert.equal(calls.length,beforeFoldActions,'Header disclosure never navigates');
sort='grouped';agents.groupFolds.setAll(false);render();assert.deepEqual(order,expected);
width = 44; view = render();
assert.deepEqual(view.rows, expected.map(address => `ag-${address}`));
assert.deepEqual(order, expected); assert.equal(view.byId('sp-a1'), undefined);
for (const mode of ['priority', 'grouped']) {
  sort = mode; width = 268; view = render();
  const button = view.byId('ag-sort');
  assert.equal(button.attrs.tooltip, undefined);
  assert.equal(button.attrs.accessibility_label[0], 'Agents options');
  view.byId('agents-options-popup').attrs.on_open_change[0](true,cx);
  assert.ok(render().byId('agents-options-menu'));
  view.byId('agents-options-popup').attrs.on_open_change[0](false,cx);
  if (mode === 'priority') {
    assert.deepEqual(order, ['t0', 'pc2/t3', 't2', 't6', 't5', 't4', 't1']);
    assert.deepEqual(view.all.map(node => node.attrs.id?.[0]).filter(id => id === 'pinned' || id?.startsWith('sec-')), ['pinned', 'sec-4', 'sec-2', 'sec-1']);
  }
}
// Real directory resolver: two tabs in ONE native space must not inherit its
// selected folder. Launch folders are deliberately stale, as in remote shells.
list.splice(0, list.length, ...['firstmate', 'Git', 'again', 'duplicate', 'remote'].map((name, seq) => ({
  address: name === 'remote' ? 'pc2/t5' : `t${seq + 1}`, space: name === 'remote' ? 'pc2/s' : 's',
  pane: `p${seq + 1}`, tab: `tab${seq + 1}`, title: name, status: 'idle', seq,
  space_name: 'Changing native name',
})));
spaceList = [{ id: 's', name: 'firstmate', named: false, machine: null }, { id: 'pc2/s', name: '~', machine: 'pc2' }];
paneList = list.map(a => ({ pane: a.pane, terminal: a.address, tab: a.tab, cwd: 'C:/Users/me' }));
terminalList = list.map((a, i) => ({ address: a.address, labels: {
  'custom.cwd': ['D:/Git/firstmate', 'D:/Git', 'd:\\git\\FIRSTMATE\\', 'D:/Other/firstmate', 'D:/Git/firstmate'][i],
  'custom.home': 'C:/Users/me',
} }));
sort = 'grouped';
const headings = view => view.all.filter(node => node.attrs.id?.[0]?.startsWith('sp-'));
const headingText = view => headings(view).map(node => node.kids[0].kids[0]);
selection = { space: 's', tab: 'tab1', pane: 'p1', terminal: 't1', cwd: 'D:/Git/firstmate' };
view = render();
assert.deepEqual(headingText(view), ['firstmate', 'Git']);
assert.deepEqual(order, ['t1', 't3', 't4', 'pc2/t5', 't2'], 'Equal displayed names combine across spaces, folders and machines');
assert.ok(nodes(view.byId('ag-pc2/t5')).some(node => node.kids.includes('pc2')), 'Merged remote rows keep their machine label');
const groupIds = headings(view).map(node => node.attrs.id[0]);
selection = { space: 's', tab: 'tab2', pane: 'p2', terminal: 't2', cwd: 'D:/Git' };
spaceList[0].name = 'Git';
view = render();
assert.deepEqual(headingText(view), ['firstmate', 'Git']);
assert.deepEqual(headings(view).map(node => node.attrs.id[0]), groupIds, 'Selection and native space naming never change folder group identities');
headings(view)[0].attrs.on_click[0]({}, cx);
assert.deepEqual(render().rows, ['ag-t2'], 'Folding a merged group hides the same name on every machine');
headings(render())[0].attrs.on_click[0]({}, cx);
terminalList[1].labels['custom.cwd'] = 'D:/Git/firstmate';
view = render();
assert.deepEqual(headingText(view), ['firstmate'], 'Cwd changes join the merged group');
assert.deepEqual(order, ['t1', 't2', 't3', 't4', 'pc2/t5']);
list[1].pinned = true;
view = render();
assert.ok(view.byId('pinned'));
assert.deepEqual(order, ['t2', 't1', 't3', 't4', 'pc2/t5'], 'Pinned agents remain independent of folder groups');
list[1].pinned = false;
terminalList[1].labels['custom.cwd'] = 'D:/Git';
spaceList[0].name = 'Custom title'; spaceList[0].named = true;
view = render();
assert.deepEqual(headingText(view), ['Custom title', 'firstmate'], 'A manually named space keeps all its tabs in one group under its name');
assert.deepEqual(order, ['t1', 't2', 't3', 't4', 'pc2/t5']);
selection = { space: 's', tab: 'tab1', pane: 'p1', terminal: 't1', cwd: 'D:/Git/firstmate' };
assert.deepEqual(headingText(render()), ['Custom title', 'firstmate'], 'Switching tabs never splits a named space');
// Deliberately interleave native machines and agent rows. Spaces displays local
// first, then alphabetic remote machines, with connected children at their parent.
spaceList=[
 {id:'pc2/child2',machine:'pc2',name:'core'},
 {id:'local-x',machine:null,name:'xrbuild'},
 {id:'pc2/parent',machine:'pc2',name:'coordinator'},
 {id:'local-c',machine:null,name:'coordinator'},
 {id:'pc2/gap',machine:'pc2',name:'other'},
 {id:'aa/x',machine:'aa',name:'xrbuild'},
 {id:'pc2/child1',machine:'pc2',name:'herdr-app'},
].map(s=>({...s,named:true}));
const records=[['pc2/t-gap','pc2/gap','idle'],['t-coord','local-c','working'],['pc2/t-one','pc2/child1','done'],['aa/t-x','aa/x','idle'],['t-x','local-x','idle'],['pc2/t-parent','pc2/parent','blocked'],['pc2/t-two','pc2/child2','working'],['t-x2','local-x','idle']];
list.splice(0,list.length,...records.map(([address,space,status],seq)=>({address,space,status,seq,pane:`p-${address}`,space_name:spaceList.find(s=>s.id===space).name,title:`Task ${seq}`})));
paneList=[];selection=null;agents.groupFolds.setAll(false);agents.groupFolds.add('sp-coordinator');width=268;sort='grouped';
terminalList=list.map(a=>({address:a.address,state:'live',labels:a.address==='t-coord'||a.address==='pc2/t-parent'?{'custom.crew.home':'1'}:{}}));
links=['pc2/child2','pc2/child1'].map(child=>({parent:'pc2/parent',child,binding:'verified'}));
view=render();assert.deepEqual(headingText(view),['xrbuild','coordinator','core','herdr-app','other'],'Same-named groups merge across machines at their earliest member');
const ordered=['aa/t-x','t-x','t-x2','t-coord','pc2/t-parent','pc2/t-two','pc2/t-one','pc2/t-gap'];
assert.deepEqual(order,ordered,'Group order follows Spaces machine blocks via each group earliest member; members keep list order');
assert.equal(view.byId('agent-count-sp-xrbuild').kids[0].kids[0],'3');
assert.ok(!view.byId('ag-t-coord')&&!view.byId('ag-pc2/t-parent'),'One fold hides the merged group on every machine');
const parent=list.splice(list.findIndex(a=>a.address==='pc2/t-parent'),1)[0];
assert.equal(render().byId('agent-count-sp-coordinator').kids[0].kids[0],'1');assert.ok(agents.groupFolds.has('sp-coordinator'),'Fold survives a remote member leaving');
list.push(parent);view=render();assert.equal(view.byId('agent-count-sp-coordinator').kids[0].kids[0],'2');assert.ok(!view.byId('ag-pc2/t-parent'),'Fold survives a remote member arriving');
list.splice(list.length-1,1);list.splice(5,0,parent);agents.groupFolds.setAll(false);view=render();
const remoteOnly=list.splice(list.findIndex(a=>a.address==='t-coord'),1)[0];
assert.deepEqual(headingText(render()),['xrbuild','coordinator','core','herdr-app','other'],'A remote-only name sits in its own machine block');
assert.deepEqual(order.slice(0,4),['aa/t-x','t-x','t-x2','pc2/t-parent']);
list.splice(1,0,remoteOnly);agents.groupFolds.add('sp-coordinator');view=render();
const keys=headings(view).map(n=>n.attrs.id[0]),actions=calls.length;
view.byId('ag-pc2/t-one').attrs.on_click[0]({},cx);assert.equal(calls.length,actions+1);assert.deepEqual(structuredClone(calls.at(-1)),['pane.focus',{pane:'p-pc2/t-one'}]);
// Priority is its exact original urgency/time/sequence order, without querying
// presentation links, even after native space reorder or coordinator-label edits.
const priority=['pc2/t-parent','pc2/t-one','pc2/t-two','t-coord','t-x2','t-x','aa/t-x','pc2/t-gap'];
sort='priority';const queried=linkQueries;view=render();assert.deepEqual(order,priority);assert.equal(linkQueries,queried);
assert.deepEqual(view.all.map(n=>n.attrs.id?.[0]).filter(id=>id?.startsWith('sec-')),['sec-4','sec-3','sec-2','sec-1']);
// Reorder local rows and reverse connected siblings through the native snapshot.
[spaceList[1],spaceList[3]]=[spaceList[3],spaceList[1]];
[spaceList[0],spaceList[6]]=[spaceList[6],spaceList[0]];
terminalList.forEach(t=>t.labels={});view=render();assert.deepEqual(order,priority);assert.equal(linkQueries,queried,'Priority starts no attachment contribution query');
sort='grouped';view=render();assert.deepEqual(headingText(view),['coordinator','xrbuild','herdr-app','core','other']);
assert.deepEqual([...headings(view).map(n=>n.attrs.id[0])].sort(),[...keys].sort(),'Order changes preserve group identities/folds');
assert.deepEqual(order,['t-coord','pc2/t-parent','aa/t-x','t-x','t-x2','pc2/t-one','pc2/t-two','pc2/t-gap']);
// Detachment follows native sibling placement, while pinned rows remain the
// separate leading section and missing spaces stay visible at their machine tail.
links=[];list[4].pinned=true;view=render();assert.equal(order[0],'t-x');assert.equal(view.all.find(n=>n.attrs.id?.[0]==='pinned').kids[0].kids[0],'Pinned');
assert.deepEqual(headingText(view),['coordinator','xrbuild','herdr-app','other','core']);list[4].pinned=false;
list.push({address:'pc2/missing',pane:'p-missing',space:'pc2/unavailable',space_name:'Missing',status:'idle',seq:8,title:'Still running'});
view=render();assert.equal(headingText(view).at(-1),'Missing');assert.equal(order.at(-1),'pc2/missing');
assert.equal(calls.length,actions+1,'Ordering starts no native action');
console.log('PASS Spaces-projected Agents ordering machine by machine, linked-child/live reorder, merged equal names across machines with one fold, pins/missing spaces and exact unchanged Priority');
console.log('PASS named-space, folder and cross-machine name grouping, focus stability, counts, fold-once controls and navigation');
// Enrollment safety only: distinct labels intentionally do not prescribe how
// same-named groups across machines merge (covered above).
for(const machine of [null,'pc2']) {
 const q=id=>machine?`${machine}/${id}`:id,suffix=machine??'local';
 const owner={id:q('arrival-owner'),name:`Owner ${suffix}`,named:true,machine};
 const one={id:q('arrival-one'),name:`One ${suffix}`,named:true,machine};
 const gap={id:q('arrival-gap'),name:`Gap ${suffix}`,named:true,machine};
 const two={id:q('arrival-two'),name:`Two ${suffix}`,named:true,machine};
 const agent=(space,id,seq)=>({address:q(id),space:space.id,space_name:space.name,title:id,pane:q('pane-'+id),status:'idle',seq});
 spaceList=[owner,gap,one];list.splice(0,list.length,agent(owner,'arrival-c',0),agent(one,'arrival-a',1),agent(gap,'arrival-g',2));
 paneList=[];terminalList=[];selection=null;agents.groupFolds.setAll(false);sort='grouped';width=268;
 links=[{parent:owner.id,child:one.id,binding:'arrival'}];
 const safeRender=()=>{
  let frame;assert.doesNotThrow(()=>frame=render(),'Agents renders every split enrollment snapshot');
  const ids=frame.all.map(n=>n.attrs.id?.[0]).filter(Boolean);assert.equal(ids.length,new Set(ids).size,'Agents mounts unique element identities');
  return frame;
 };
 let frame=safeRender();const header=headings(frame).find(n=>n.kids[0].kids[0]===owner.name);
 header.attrs.on_click[0]({},cx);const savedFolds=[...agents.groupFolds];
 spaceList.push(two);safeRender();
 paneList.push({pane:q('pane-arrival-b'),terminal:q('arrival-b')});safeRender();
 terminalList.push({address:q('arrival-b'),state:'live',labels:{'crew.home':'home'}});safeRender();
 list.push(agent(two,'arrival-b',3));safeRender();
 links.push({parent:owner.id,child:two.id,pending:true});safeRender();
 links[1]={parent:owner.id,child:two.id,binding:'arrival-new'};frame=safeRender();
 assert.deepEqual(order,['arrival-c','arrival-a','arrival-b','arrival-g'].map(q),'Full structural order survives Spaces folding and late relationships');
 assert.deepEqual([...agents.groupFolds],savedFolds,'Enrollment never changes Agents own fold choices');
 assert.ok(frame.byId(`ag-${q('arrival-b')}`),'Spaces parent folds do not hide Agents worker rows');
 const settled=spaceList;spaceList=settled.filter(s=>s.id!==owner.id);safeRender();spaceList=settled.filter(s=>s.id!==one.id);safeRender();spaceList=[...settled,one];safeRender();spaceList=settled;
 list[1].pinned=true;safeRender();assert.equal(order[0],q('arrival-a'));list[1].pinned=false;
 sort='priority';const beforeQueries=linkQueries;safeRender();assert.equal(linkQueries,beforeQueries,'Priority remains independent of attachment');
}
console.log('PASS local/pc2 Agents split-enrollment render safety, full structural order, independent folds/counts, pins and Priority; no grouping policy change');
