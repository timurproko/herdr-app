// Spaces shows one quiet "No spaces yet" only when that is known: real Spaces
// grouping and shared UI, inert host data.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {Popover} from './support/choice-menu.mjs';
import {element, svg, t, nodes, words} from './support/git-row.mjs';
const state = {spaces: [], machines: [{name: null, layout: 'ready'}]};
const drag = {view: null, active: false, control: e => e, item: e => e, sourceLayer: e => e, surface: e => e, guard: fn => fn, click: fn => fn};
const fail = () => { throw Error('No host actions'); };
const {Main} = await loadMod({mod: 'custom-spaces', host: {spaces: () => state.spaces, panes: () => [], machines: () => state.machines, theme: () => t,
  props: () => null, layout: () => ({id: 'sidebar', size: {px: 300}}), shared: () => undefined, run: fail, setShared: fail, openOverlay: fail, watchFolder: fail, settings: () => ({zoom: 1})},
  modules: {'main.js': 'src/features/spaces/main.js', 'ui.js': 'src/ui/ui.js', 'space-title.js': 'src/ui/space-title.js',
    'sidebar-scroll.js': 'src/ui/sidebar-scroll.js', 'scroll-fade.js': {topFade: element, bottomFade: element},
    'gpui-kit': {View: class {}, div: element, svg},
    'gpui-base': {h_flex: () => element().flex(), v_flex: () => element().flex().flex_col(), Popover, Input: {new: () => element()}, ScrollHandle: {}},
    'tab-arrival.js': {startTabArrivals() {}, tabArrivalMotion: (_o, e) => e}, 'reorder.js': {reorder: () => drag},
    'space-rename.js': {beginSpaceRename: fail, cancelSpaceRename: fail, saveSpaceRename: fail, syncSpaceRename() {}},
    'directory.js': {displaySpace: s => s, spaceDirectory: () => ({cwd: '/fixture'})}, 'space-color-state.js': {reconcileSpaceColors() {}},
    'plugins.js': {pluginMenuItems: () => [], pluginEvent: fail, pluginSpaceTags: () => [], pluginWorkspaceLinks: () => []},
    'workspace-links.js': 'src/shared/workspace-links.js'},
  entry: 'export {default as Main} from "./main.js";'});
function panel({remote = [], known = true, folded = [], reconnecting = {}} = {}) {
  const p = new Main();
  p.machines = remote; p.machinesKnown = known; p.reconnecting = reconnecting; p.folded = new Set(folded);
  p.shown = new Set(state.spaces.map(s => s.id)); p.ordered = () => state.spaces.map((w, i) => ({w, i}));
  return p;
}
const blocks = rows => rows.flatMap(row => nodes(row)).filter(n => n.attrs?.id?.[0] === 'spaces-empty');
const ready = (...names) => [{name: null, layout: 'ready'}, ...names.map(name => ({name, layout: 'ready'}))];
const connected = (...names) => names.map(name => ({name, state: 'connected'}));

{ // This computer only, read, no spaces: one icon-and-title block, no hint.
  state.spaces = []; state.machines = ready();
  const found = blocks(panel().grouped(t, false));
  assert.equal(found.length, 1);
  const [block] = found, icon = nodes(block).find(n => n.attrs.asset);
  assert.equal(icon.attrs.asset[0], 'mods/custom-workspace-chrome/layers.svg', 'The stacked-layers icon');
  assert.deepEqual(words(block), ['No spaces yet'], 'Icon and title only: the content area owns the shortcut hint');
}
for (const folded of [[], [null, 'pc2', 'lab'], ['pc2']]) { // Several machines, expanded or collapsed: still one block, after every header.
  state.machines = ready('pc2', 'lab');
  const rows = panel({remote: connected('pc2', 'lab'), folded}).grouped(t, false);
  assert.equal(blocks(rows).length, 1, `One block for folded=${JSON.stringify(folded)}`);
  assert.equal(rows.at(-1).attrs.id[0], 'spaces-empty', 'Below all machine headers');
  for (const m of ['pc2', 'lab']) assert.ok(rows.some(r => nodes(r).some(n => n.attrs?.id?.[0] === `machine-${m}`)), `${m} header stays`);
  // An expanded machine keeps its own New space row; a folded one does not.
  for (const m of ['local', 'pc2', 'lab']) assert.equal(rows.some(r => r.attrs?.id?.[0] === `machine-new-${m}`), !folded.includes(m === 'local' ? null : m));
}
{ // Not known yet: no block.
  state.machines = ready('pc2', 'lab');
  const cases = {
    'machine list not answered': panel({remote: connected('pc2', 'lab'), known: false}),
    'remote still loading': (state.machines = [{name: null, layout: 'ready'}, {name: 'pc2', layout: 'ready'}, {name: 'lab', layout: 'loading'}], panel({remote: connected('pc2', 'lab')})),
  };
  for (const [name, p] of Object.entries(cases)) assert.equal(blocks(p.grouped(t, false)).length, 0, name);
  state.machines = ready('pc2', 'lab');
  assert.equal(blocks(panel({remote: [{name: 'pc2', state: 'connected'}, {name: 'lab', state: 'unreachable'}]}).grouped(t, false)).length, 0, 'disconnected machine');
  assert.equal(blocks(panel({remote: connected('pc2', 'lab'), reconnecting: {lab: {machine: {name: 'lab'}}}}).grouped(t, false)).length, 0, 'machine being reconnected');
  state.machines = [{name: null, layout: 'loading'}];
  assert.equal(blocks(panel().grouped(t, false)).length, 0, 'this computer still loading');
}
{ // A space anywhere, or the collapsed rail: no block.
  state.machines = ready('pc2'); state.spaces = [{id: 'pc2/s', name: 'Work', machine: 'pc2'}];
  assert.equal(blocks(panel({remote: connected('pc2')}).grouped(t, false)).length, 0, 'a space exists');
  state.spaces = [];
  assert.equal(blocks(panel({remote: connected('pc2')}).grouped(t, true)).length, 0, 'collapsed rail');
}
console.log('PASS: Spaces shows one layers-icon "No spaces yet", without a hint, only when no spaces is known, below every header, never on the rail');
