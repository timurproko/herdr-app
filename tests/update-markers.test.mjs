// Actual publication/controller and renderers, separate sandbox contexts, with
// Herdr 0.1.16's changed-setShared => queued refresh of every loaded root.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadMod } from '../tools/plugin-harness.mjs';
import { RELAY_STATE } from '../src/plugins/git/relay-state.js';
const read = file => fs.readFileSync(file, 'utf8');
const KEY = 'custom.customization-update';
function element(asset) {
  const node = { asset, attrs: {}, kids: [] }; let el;
  el = new Proxy(node, { get(o, key) {
    if (key in o) return o[key];
    if (key === 'then') return undefined;
    if (key === 'when') return (yes, fn) => yes ? fn(el) : el;
    if (key === 'child') return child => { o.kids.push(child); return el; };
    if (key === 'children') return children => { o.kids.push(...children); return el; };
    return (...args) => { o.attrs[key] = args; return el; };
  } }); return el;
}
// A native Popover's trigger and content are part of the tree (the rail's footer menu is one).
const nodes = el => el && typeof el === 'object' && el.kids ? [el, ...[...el.kids, ...(el.attrs.trigger ?? []), ...(el.attrs.content ?? [])].flatMap(nodes)] : [];
const find = (tree, id) => nodes(tree).find(el => el.attrs.id?.[0] === id);
const marker = (tree, size) => nodes(tree).find(el => el.attrs.bg?.[0] === '#8844cc' && (el.attrs.size?.[0] === size || el.attrs.w?.[0] === size));
const signature = node => JSON.stringify(node?.attrs);
const store = new Map(), copies = [], refreshes = new Set(), jobs = [], calls = [], notices = [];
const subscription = await loadMod({host:{shared:key=>store.get(key),checking:()=>false},globals:{URL},
  modules:{'space-color-state.js':{currentSpaceColor:()=>null}},entry:"export {watchUpdates} from './plugins/git/relay-client.js';"});
let rendering = false;
const duringRender = fn => { const before=rendering; rendering=true; try{return fn();}finally{rendering=before;} };
let width = 248, nativeReady = false, coreReady = false, managed = false, failExec = false, transport = null;
let nativeStatus = {}, pluginPending = false, pluginMissing = null, pluginPeers = [];
const pluginReads = [], pluginWrites = [], nativeCommands = [];
let pluginHold = null, batchFixture = null;
const updatePlugin = { id: 'probe', name: 'Probe', prerequisites: [{ id: 'tool', updates: true,
  check: async cx => { pluginReads.push(cx.machine); if (batchFixture) return batchFixture.check(cx); if (pluginHold) await pluginHold; return { update: pluginMissing ? false : pluginPending, status: pluginMissing ? 'missing' : 'ready', ...(pluginMissing === 'runtime' ? { problem: 'RUNTIME_MISSING' } : {}), fix: { run: async () => pluginWrites.push('update') } }; },
}] };
let clock = Date.now(), appGeneration = 3;
class Clock extends Date { static now() { return clock; } }
let next = { revision: 'a'.repeat(40), check: { checked: 1000, available: false } };
const theme = Object.fromEntries(['accent', 'chrome', 'muted', 'foreground', 'dim', 'border', 'selected', 'solid', 'solid_foreground'].map((key, i) => [key, i === 0 ? '#8844cc' : `#${String(i).repeat(6)}`]));
const realFiles = {
  './ui.js': 'src/ui/ui.js', './reorder.js': 'src/ui/reorder.js',
  './sidebar-footer.js': 'src/ui/sidebar-footer.js', './settings-sections.js': 'src/ui/settings-sections.js',
  './settings-back.js': 'src/ui/settings-back.js',
  './settings-dialog.js': 'src/ui/settings-dialog.js',
  './customization-updates.js': 'src/shared/customization-updates.js',
  './plugins-updates.js': 'src/shared/plugins-updates.js',
  './update-owner.js': 'src/shared/update-owner.js',
  './plugins-update-row.js': 'src/features/settings/plugins-update-row.js',
  './plugins-update-model.js': 'src/shared/plugins-update-model.js',
  './native-update-model.js': 'src/shared/native-update-model.js',
  './update-progress.js': 'src/shared/update-progress.js',
  './plugins-operations.js': 'src/shared/plugins-operations.js',
  './settings-requests.js': 'src/shared/settings-requests.js',
  './exec-admission.js': 'src/integration/herdr/exec-admission.js',
  './customization-update-model.js': 'src/shared/customization-update-model.js',
  './customization-update-row.js': 'src/features/settings/customization-update-row.js',
  './update-check-feedback.js': 'src/features/settings/update-check-feedback.js',
  './update-check-state.js': 'src/shared/update-check-state.js',
};
async function mount(kind, props) {
  const context = vm.createContext({ Date: Clock, console }), cache = new Map(), requested = new Map();
  const copy = { kind, props, renders: 0, notifies: 0, tasks: [], timers: [], afters:[], openings: [] };
  const clone = value => value === undefined ? undefined : vm.runInContext(`JSON.parse(${JSON.stringify(JSON.stringify(value))})`, context);
  const noop = () => null;
  const host = {
    props: () => clone(copy.props), theme: () => clone(theme), updates: () => clone({ app: { ready: nativeReady, updates: true }, core: { ready: coreReady, managed }, checks: true, ...nativeStatus }),
    window: () => clone({ platform: 'windows' }), layout: () => clone({ id: 'sidebar', size: { px: width } }),
    appHome: () => '/fixture', checking: () => false, shared: key => clone(store.get(key)), settings: () => ({ zoom: 1 }),
    setShared(key, value) {
      assert.equal(rendering,false,'No shared publication from Settings/chrome/menu render');
      const encoded = JSON.stringify(value);
      if (encoded === JSON.stringify(store.get(key))) return;
      store.set(key, JSON.parse(encoded));
      for (const root of copies) refreshes.add(root);
    },
    exec: async (_command, args) => { assert.equal(rendering,false,'No worker request during render'); if (args[0] === '-e') return { code: 0, stdout: `1:2:${appGeneration}` }; const request = JSON.parse(args[1]); calls.push({ kind, ...request }); if (failExec) throw Error('fixture transport unavailable'); return transport ? transport(request) : { code: 0, stdout: JSON.stringify(next) }; },
    keys: () => [], spaces: () => [], terminals: () => [], panes: () => [], agents: () => [], machines: () => clone(pluginPeers),
    hc: async () => {
      await batchFixture?.inventory?.();
      return { code: 0, stdout: JSON.stringify({ machines: pluginPeers.map(m => ({ name: m.name, state: 'connected' })) }) };
    },
    readTextFile: async () => null,
    run: command => nativeCommands.push(command), notify: notice => notices.push(clone(notice)), openOverlay: spec => { copy.openings.push(clone(spec)); return 'o1'; },
    closeOverlay: id => calls.push({ kind, action: 'closeOverlay', id }),
  };
  const primitives = { View: class {}, div: element, svg: element, image: element, h_flex: element, v_flex: element,
    Input: {}, InputState: { new: () => ({ on() {}, value: () => '' }) }, Popover: { new: id => element().id(id) }, Scrollbar: { vertical: element }, ScrollHandle: { new: () => ({ scroll_to_item() {} }) },
    Popup: { new: (id, trigger) => element().id(id).child(trigger) } };
  const values = { liveTheme: host.theme, pluginIsEnabled: () => true, pluginTextOpen: () => false,
    cachedProfiles: () => [], composeProfiles: () => [],
    machinePicker: (_theme, options) => element().id(options.id).pickerOptions(options),
    PLUGINS: [updatePlugin], pluginEnabled: () => true, pluginSetting: () => null, pluginContext: () => ({ setting: () => null }),
    checkPlugin: async (plugin, context) => Promise.all(plugin.prerequisites.map(async pre => ({ ...pre, ...await pre.check(context) }))),
    pluginEvent(name,context){if(name==='updates.watch')subscription.watchUpdates({...context,enabled:true,setting:()=> 'https://relay.test'});},
    M: { bodyInset: 16 }, sectionRow: (_t, el) => el, settingsSectionRow: (_t, el) => el, sectionStack: (_t, el) => el, modalFooter: (_t, el) => el, divider: () => element(), dividerHeight: () => 1 };
  function source(name, file) {
    const text = read(file);
    for (const match of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      const names = requested.get(match[2]) ?? new Set();
      for (const binding of match[1].split(',')) names.add(binding.trim().split(/\s+as\s+/)[0]);
      requested.set(match[2], names);
    }
    return new vm.SourceTextModule(text, { context, identifier: name });
  }
  async function load(name) {
    if (cache.has(name)) return cache.get(name);
    const file = name === './main.js' ? `src/features/${kind}/main.js` : realFiles[name];
    let mod;
    if (file) mod = source(name, file);
    else {
      const exports = name === './host.js' ? { ...Object.fromEntries([...(requested.get(name) ?? [])].map(key => [key, () => { throw Error(`Unexpected host call: ${key}`); }])), ...host } : name.startsWith('gpui-') ? primitives
        : name === './plugins.js' ? { ...Object.fromEntries([...(requested.get(name) ?? [])].map(key => [key, values[key] ?? noop])), ...values }
        : Object.fromEntries([...(requested.get(name) ?? [])].map(key => [key, values[key] ?? noop]));
      mod = new vm.SyntheticModule(Object.keys(exports), function() { for (const [key, value] of Object.entries(exports)) this.setExport(key, value); }, { context });
    }
    cache.set(name, mod); return mod;
  }
  const main = await load('./main.js'); await main.link(load); await main.evaluate();
  copy.view = new main.namespace.default();
  copy.cx = { sleep: async () => {}, notify: () => {assert.equal(rendering,false,'No synchronous notify from Settings/chrome/menu render');copy.notifies++;if(copies.includes(copy))refreshes.add(copy);}, stop_propagation() {}, focus_handle: () => ({ focus() {} }),
    spawn(fn) {
      const task = { done: false, is_done: () => task.done };
      copy.tasks.push(task);
      jobs.push(fn(copy.cx).finally(() => { task.done = true; }));
      return task;
    }, timer: { every: (ms, fn) => copy.timers.push({ ms, fn }), after: (ms,fn)=>copy.afters.push({ms,at:clock+ms,fn}) } };
  copy.render = () => duringRender(() => { copy.tree = copy.view.render(copy.cx); copy.renders++; });
  copies.push(copy);
  if (kind === 'settings') {
    // Only unrelated page bodies are stubbed, not Settings init/navigation,
    // Updates, the controller or the shared-state publication path.
    copy.view.look = copy.view.privacy = () => element();
    copy.view.init({}, copy.cx);
  } else copy.view.init({}, copy.cx);
  copy.api = cache.get('./customization-updates.js')?.namespace;
  copy.pluginApi = cache.get('./plugins-updates.js')?.namespace;
  copy.render(); return copy;
}
async function until(predicate, message) {
  for (let i = 0; i < 250 && !predicate(); i++) {
    const dirty = [...refreshes]; refreshes.clear();
    for (const copy of dirty) copy.render();
    await Promise.resolve();
  }
  assert.ok(predicate(), message);
}
async function settle() {
  while (jobs.length || refreshes.size) {
    while (jobs.length) await Promise.all(jobs.splice(0));
    const dirty = [...refreshes]; refreshes.clear();
    for (const copy of dirty) copy.render();
  }
}
// Opening/reopening/navigation/selection must only read cached plugin facts,
// including a cache older than the discovery deadline. Chrome is not mounted yet.
pluginPeers = [{ name: 'pc2', layout: 'ready' }];
const pluginsKey = 'custom.plugin-updates';
const cachedPlugins = { nextCheck: clock - 1, check: { known: true, checked: clock - 3600000, machines: [null, 'pc2'] },
  rows: [null, 'pc2'].map(machine => ({ name: 'Probe', machine, known: true, pending: false, absent: true })) };
store.set(pluginsKey, cachedPlugins);
const cachedDate = new Date(cachedPlugins.check.checked), cachedTime = `${String(cachedDate.getHours()).padStart(2, '0')}:${String(cachedDate.getMinutes()).padStart(2, '0')}`;
const pluginRowText = copy => {
  const row = nodes(copy.tree).find(node => node.attrs.id?.[0]?.startsWith('st-row-herdr-plugins'));
  return nodes(row?.kids[0]?.kids[1]).flatMap(node => node.kids).filter(value => typeof value === 'string').join(' ');
};
for (const machine of [null, 'pc2', null]) {
  const opened = await mount('settings', { overlay: 'o1', section: 'updates', usageMachine: machine }); await settle();
  assert.equal(opened.view.settingsMachine, machine);
  assert.equal(pluginRowText(opened), `Up to date. Checked at ${cachedTime}.`);
  assert.ok(find(opened.tree, 'st-update-plugins').kids.includes('Check now'));
  assert.equal(find(opened.tree, 'st-update-plugins').attrs.disabled[0], false);
  find(opened.tree, 'st-s-privacy').attrs.on_click[0]({}, opened.cx); await settle();
  // Exercise the real Settings selector handler (only its visual shell is stubbed).
  opened.view.selectSection('core');
  opened.view.machinePicker(theme).attrs.pickerOptions[0].onSelect(machine === null ? 'pc2' : null, opened.cx);
  await settle();
  find(opened.tree, 'st-s-updates').attrs.on_click[0]({}, opened.cx); await settle();
  assert.equal(find(opened.tree, 'st-update-plugins').attrs.disabled[0], false);
  assert.equal(pluginRowText(opened), `Up to date. Checked at ${cachedTime}.`);
  assert.equal(pluginReads.length, 0, 'open/reopen/page entry and selector changes cannot start discovery');
  assert.equal(JSON.stringify(store.get(pluginsKey)), JSON.stringify(cachedPlugins), 'entry preserves exact local/remote cached facts');
  retire(opened);
}
const entryClock = clock;
for (const [snapshot, description, label] of [
  [{}, 'Not checked.', 'Check now'],
  [{ check: { error: 'old diagnostic' } }, 'Check failed. Try again.', 'Check now'],
  [{ ...cachedPlugins, scan: { token: 'background-owner', expires: clock + 90000 } }, `Up to date. Checked at ${cachedTime}.`, 'Checking…'],
]) {
  store.set(pluginsKey, snapshot);
  const opened = await mount('settings', { overlay: 'o1', section: 'updates' }); await settle();
  assert.equal(pluginRowText(opened), description);
  assert.ok(find(opened.tree, 'st-update-plugins').kids.includes(label));
  assert.equal(find(opened.tree, 'st-update-plugins').attrs.disabled[0], label === 'Checking…');
  find(opened.tree, 'st-s-privacy').attrs.on_click[0]({}, opened.cx); await settle();
  find(opened.tree, 'st-s-updates').attrs.on_click[0]({}, opened.cx); await settle();
  assert.equal(JSON.stringify(store.get(pluginsKey)), JSON.stringify(snapshot), 'navigation does not replace or cancel another owner scan');
  if (snapshot.scan) {
    clock = snapshot.scan.expires; opened.render();
    assert.ok(find(opened.tree, 'st-update-plugins').kids.includes('Check now'));
    assert.equal(find(opened.tree, 'st-update-plugins').attrs.disabled[0], false);
    assert.equal(pluginRowText(opened), 'Check failed. Try again.');
  }
  assert.equal(pluginReads.length, 0, 'empty/failed/active/expired entry never starts discovery');
  retire(opened);
}
clock = entryClock; store.set(pluginsKey, cachedPlugins);
pluginPeers = [];
const openingA = 'settings-first-opening-123456789';
const settings = await mount('settings', { overlay: 'o1', section: 'look', settingsOpening: openingA });
assert.equal(settings.view.section, 'look');
find(settings.tree, 'st-s-updates').attrs.on_click[0]({}, settings.cx);
const header = await mount('workspace-chrome', {});
const footer = await mount('workspace-chrome', { footer: true });
const compact = await mount('workspace-chrome', { footer: true });
const menu = await mount('menu', { tab: 'footer' });
await settle();
// Different live layout widths for the two footer roots, as two windows could use.
compact.render = () => duringRender(() => { const before = width; width = 44; compact.tree = compact.view.render(compact.cx); compact.renders++; width = before; });
compact.render();
const updateBody = duringRender(() => settings.view.updates(theme));
assert.equal(find(updateBody, 'st-plugin-updates'), undefined, 'no separate Plugins section');
assert.equal(updateBody.kids.at(-2).attrs.id[0], 'st-row-herdr-plugins aaaaaaa', 'the fourth native-style row follows Custom with the verified installed bundle revision');
assert.ok(updateBody.kids.at(-1).kids.includes('Herdr looks for both every hour and tells you in the corner. herdr-core runs your terminals, so they keep running through its updates.'), 'native explanation remains immediately below all four rows');
assert.ok(find(updateBody, 'st-update-plugins').kids.includes('Check now'), 'current plugin row offers Check now');
const settingsEntry = () => {
  const index = menu.view.list().findIndex(it => it[7] === 'settings');
  return find(menu.tree, `mi-${index}`);
};
const surfaces = () => [find(footer.tree, 'settings'), find(compact.tree, 'footer-menu'), settingsEntry(), find(settings.tree, 'st-s-updates')];
const markers = () => surfaces().map((tree, i) => marker(tree, i === 3 ? 7 : 6));
function assertFooterDots(state, context) {
  for (const [copy, id] of [[footer, 'settings'], [compact, 'footer-menu']]) {
    const control = find(copy.tree, id), message = `${id}: ${context}`;
    const dots = control.kids.filter(child => child.attrs.absolute);
    assert.equal(dots.length, state === 'hidden' ? 0 : 1, message);
    if (!dots.length) continue;
    const { size, bg, top, right, rounded_full, loop } = dots[0].attrs;
    assert.deepEqual([size, bg, top, right, rounded_full], [[6], [theme.accent], [2], [2], []], message);
    if (state === 'pulse') {
      assert.equal(loop?.[0], 'opacity', message);
      assert.deepEqual({ ...loop[1] }, { from: 0.25, to: 1, period: 1100, easing: 'ease-in-out' }, message);
    } else assert.equal(loop, undefined, message);
    assert.equal(copy.timers.length + copy.afters.length, 0, 'No footer timer or polling');
  }
}
const redrawFooters = () => { footer.render(); compact.render(); };
// Settings' own Updates row: the same marker, pulsing only for a reported run
// through the shared working bulb, with no timer of its own for the animation.
function assertNavDot(copy, state, context) {
  const dot = marker(find(copy.tree, 'st-s-updates'), 7), message = `Updates row: ${context}`;
  assert.equal(Boolean(dot), state !== 'hidden', message);
  if (!dot) return;
  assert.deepEqual(dot.attrs.bg, [theme.accent], message);
  if (state === 'pulse') {
    assert.deepEqual([dot.attrs.size, dot.attrs.rounded_full, dot.attrs.flex_none], [[7], [], []], message);
    assert.deepEqual([dot.attrs.loop[0], { ...dot.attrs.loop[1] }], ['opacity', { from: 0.25, to: 1, period: 1100, easing: 'ease-in-out' }], message);
  } else {
    assert.deepEqual([dot.attrs.w, dot.attrs.h, dot.attrs.rounded], [[7], [7], [4]], message);
    assert.equal(dot.attrs.loop, undefined, message);
  }
}
assert.deepEqual(markers().map(Boolean), [false, false, false, false]);
assert.equal(footer.timers.length, 0, 'Footer reader has no polling/controller');
// Automatic checks contribute availability, never activity. Simulate the
// independent controllers changing while the same two roots stay mounted.
{
  const custom = store.get(KEY), plugins = store.get(pluginsKey);
  nativeStatus = { checking: true };
  store.set(KEY, { checking: true });
  store.set(pluginsKey, { scan: { expires: clock + 90000 } });
  const redraw = () => { redrawFooters(); settings.render(); };
  redraw(); assertFooterDots('hidden', 'scheduled checks with no pending update');
  assertNavDot(settings, 'hidden', 'scheduled checks with no pending update');
  nativeReady = true; redraw(); assertFooterDots('steady', 'scheduled checks retain availability');
  assertNavDot(settings, 'steady', 'available while only checks run');
  nativeStatus = { core: { updating: true } }; redraw();
  assertFooterDots('pulse', 'installing Core replaces the pending marker');
  assertNavDot(settings, 'pulse', 'installing Core pulses the pending marker in place');
  nativeReady = false; redraw();
  assertNavDot(settings, 'pulse', 'installing Core pulses with nothing else pending');
  nativeStatus = { core: { updating: true, managed: 'package manager' } }; redraw();
  assertNavDot(settings, 'hidden', 'a managed Core is not updated by Herdr');
  store.set(KEY, { job: { state: 'running', deadline: clock + 1 } });
  nativeStatus = { core: { error: 'failed' } }; redraw();
  assertFooterDots('pulse', 'Core failure cannot end a live Custom pulse');
  assertNavDot(settings, 'pulse', 'Core failure cannot end a live Custom pulse');
  store.set(KEY, { job: { state: 'running', deadline: clock - 1 } });
  redraw(); assertFooterDots('hidden', 'expired job and failure alone have no marker');
  assertNavDot(settings, 'hidden', 'expired job and failure alone have no marker');
  store.set(KEY, { launch: { deadline: clock + 1 }, check: { available: true } });
  redraw(); assertNavDot(settings, 'pulse', 'accepted launch pulses before its receipt');
  store.set(KEY, { launch: { deadline: clock - 1 }, check: { available: true } });
  redraw(); assertFooterDots('steady', 'expired launch no longer pulses');
  assertNavDot(settings, 'steady', 'expired launch no longer pulses');
  store.set(KEY, { job: { state: 'failed', error: 'fixture' }, check: { available: true } });
  redraw(); assertNavDot(settings, 'steady', 'a failed run leaves the steady marker');
  store.set(KEY, custom);
  store.set(pluginsKey, { batch: { running: true, expires: clock + 90000 } });
  redraw(); assertNavDot(settings, 'pulse', 'plugin batch in progress');
  nativeStatus = {}; store.set(KEY, custom); store.set(pluginsKey, plugins); redraw();
  assertNavDot(settings, 'hidden', 'all runs settled with nothing pending');
}
assert.ok(header.afters.some(timer => timer.at === clock+120000));
// Capture descriptions from the real Settings renderer, retaining its native
// row/control markup. Every native branch is audited, not just Custom running.
const captureUpdateRows = () => {
  const rows = [], original = settings.view.row;
  settings.view.row = function(t, title, description, control) {
    const text = typeof description === 'string' ? description : nodes(description).flatMap(node => node.kids.filter(child => typeof child === 'string')).join('');
    rows.push({ title, description: text }); return original.call(this, t, title, description, control);
  };
  try { settings.render(); return rows; } finally { settings.view.row = original; }
};
const installedSnapshot = store.get(KEY);
for (const revision of [null, 'c'.repeat(40), null]) {
  store.set(KEY, { ...installedSnapshot, revision });
  const rows = captureUpdateRows();
  assert.equal(rows[3].title, revision ? `herdr-plugins ${revision.slice(0, 7)}` : 'herdr-plugins', 'plugins follows the verified installed projection, including invalidation');
}
store.set(KEY, installedSnapshot);
settings.render();
const nativeCases = [
  { name: 'unchecked', status: {} },
  { name: 'current', status: { checked: 1700000000 } },
  { name: 'checking', status: { checking: true } },
  { name: 'source builds', status: { app: { updates: false }, core: {}, checks: false } },
  { name: 'ready', status: { app: { updates: true, ready: '0.1.18' }, core: { ready: '0.1.20' } }, control: 'st-app-update', label: 'Restart' },
  { name: 'managed', status: { core: { managed: 'package manager' } } },
  { name: 'core ready', status: { app: { updates: true }, core: { ready: '0.1.20' } }, control: 'st-core-update', label: 'Update' },
  { name: 'updating', status: { core: { updating: true } }, control: 'st-core-updating', label: 'Updating…' },
  ...['fixture refusal', 'fixture refusal.', 'fixture refusal...', 'fixture refusal…', 'fixture refusal.  '].map(error => ({
    name: `failed: ${error}`, status: { core: { error } }, expected: 'The update failed: fixture refusal.', control: 'st-core-retry', label: 'Try again',
  })),
];
for (const test of nativeCases) {
  nativeStatus = test.status;
  const rows = captureUpdateRows();
  assert.equal(rows.length, 4, test.name);
  assert.equal(rows[3].title, `herdr-plugins ${next.revision.slice(0, 7)}`);
  for (const row of rows) {
    assert.match(row.description, /[^.]\.$/, `${test.name}: ${row.title}`);
    assert.doesNotMatch(row.description, /\.\./, `${test.name}: ${row.title}`);
  }
  if (test.expected) assert.equal(rows[1].description, test.expected);
  if (test.control) assert.ok(find(settings.tree, test.control).kids.includes(test.label), test.name);
  // Every native action sits in the same slot as Check now: one width and right edge in every state.
  for (const id of ['st-whats-new', 'st-app-update', 'st-core-update', 'st-core-retry', 'st-core-updating', 'st-check-app', 'st-check-core'])
    if (find(settings.tree, id)) assert.deepEqual(find(settings.tree, `${id}-slot`)?.attrs.w, [112], `${test.name}: ${id} uses the shared slot`);
  if (test.name === 'updating') assert.equal(rows[1].description, 'Updating… your terminals keep running.');
  if (test.name === 'checking') assert.ok(find(settings.tree, 'st-check-app').kids.includes('Checking…'));
}
nativeStatus = { checked: 1700000000 }; settings.render();
const beforeNative = captureUpdateRows().slice(0, 2).map(row => row.description);
const nativeButton = find(settings.tree, 'st-check-app'), beforeCommands = nativeCommands.length;
nativeButton.attrs.on_click[0]({}, settings.cx); nativeButton.attrs.on_click[0]({}, settings.cx);
assert.equal(nativeCommands.length, beforeCommands + 1, 'both native rows keep one duplicate-guarded native check command');
settings.render();
assert.ok(find(settings.tree, 'st-check-core').kids.includes('Checking…'), 'queued native check does not reuse cached success');
nativeStatus = { checking: true, checked: null }; settings.render(); redrawFooters();
assertFooterDots('pulse', 'explicit native check');
assert.deepEqual(markers().map(Boolean), [true, true, false, false], 'no new menu or navigation marker');
assertNavDot(settings, 'hidden', 'an explicit check is not an update in progress');
assert.deepEqual(captureUpdateRows().slice(0, 2).map(row => row.description), beforeNative);
clock += 6000; nativeStatus = { checking: false, checked: 1700000010 }; settings.render(); redrawFooters();
assertFooterDots('hidden', 'recent success is not checking');
settings.timers.find(timer => timer.ms === 300).fn(settings.cx);
for (const id of ['st-check-app', 'st-check-core']) assert.ok(find(settings.tree, id).kids.includes('✓ Up to date'));
const completedNative = captureUpdateRows().slice(0, 2).map(row => row.description);
clock += 2999; settings.render();
for (const id of ['st-check-app', 'st-check-core']) assert.ok(find(settings.tree, id).kids.includes('✓ Up to date'));
clock++; settings.render();
for (const id of ['st-check-app', 'st-check-core']) assert.ok(find(settings.tree, id).kids.includes('Check now'));
assert.deepEqual(captureUpdateRows().slice(0, 2).map(row => row.description), completedNative);
// A real plugin-controller completion drives the same slot even after a slow
// check with no feedback tick, retaining the exact prior description throughout.
const pluginDescription = captureUpdateRows()[3].description;
let releasePlugin; pluginHold = new Promise(resolve => { releasePlugin = resolve; });
const pluginsButton = find(settings.tree, 'st-update-plugins');
const beforeManualPlugin = pluginReads.length;
pluginsButton.attrs.on_click[0]({}, settings.cx); pluginsButton.attrs.on_click[0]({}, settings.cx);
settings.render(); assert.ok(find(settings.tree, 'st-update-plugins').kids.includes('Checking…'));
assert.equal(captureUpdateRows()[3].description, pluginDescription);
await until(() => pluginReads.length > beforeManualPlugin, 'explicit scan reaches provider after lease renewal');
assertFooterDots('pulse', 'explicit plugin check');
clock += 6000; releasePlugin(); pluginHold = null; await settle();
assertFooterDots('hidden', 'completed plugin check');
assert.equal(pluginReads.length, beforeManualPlugin + 1, 'the real explicit button starts exactly one fresh local discovery despite duplicate clicks');
assert.ok(find(settings.tree, 'st-update-plugins').kids.includes('✓ Up to date'));
const pluginCompletedDescription = captureUpdateRows()[3].description;
clock += 2999; settings.render(); assert.ok(find(settings.tree, 'st-update-plugins').kids.includes('✓ Up to date'));
clock++; settings.render(); assert.ok(find(settings.tree, 'st-update-plugins').kids.includes('Check now'));
assert.equal(captureUpdateRows()[3].description, pluginCompletedDescription);
nativeStatus = {}; settings.render();
// Review regression: a failed manual check followed immediately by Updates
// navigation must not turn the unchanged cached success into confirmation.
// A frozen clock makes this exactly within the native three-second window.
const cachedCheck = JSON.stringify(store.get(KEY).check);
failExec = true;
settings.timers.find(timer => timer.ms === 300).fn(settings.cx);
find(settings.tree, 'st-check-customizations').attrs.on_click[0](null, settings.cx);
redrawFooters(); assertFooterDots('pulse', 'explicit Custom check');
await settle();
assertFooterDots('hidden', 'failed check has no error dot');
assert.ok(find(settings.tree, 'st-check-customizations').kids.includes('Check now'));
failExec = false;
find(settings.tree, 'st-s-updates').attrs.on_click[0]({}, settings.cx);
await settle();
assert.equal(calls.at(-1).action, 'status', 'actual Updates navigation performs a status request');
assert.equal(JSON.stringify(store.get(KEY).check), cachedCheck, 'status restored the unchanged cached current result');
assert.ok(find(settings.tree, 'st-check-customizations').kids.includes('Check now'), 'failed check cannot be revived as success feedback by cached status');
assert.equal(settings.view.customUpdateAsked, null);
const before = copies.map(copy => copy.renders);
// This is the real rendered row callback, not a test-only publication or render.
next = { ...next, check: { checked: 2000, available: true } };
find(settings.tree, 'st-check-customizations').attrs.on_click[0](null, settings.cx);
await settle();
assert.equal(store.get(KEY).check.available, true);
assert.equal(calls.at(-1).kind, 'settings'); assert.equal(calls.at(-1).action, 'check');
assert.equal(calls.at(-1).force, true);
assert.deepEqual(markers().map(Boolean), [true, true, true, true], 'manual publication refreshes all already-mounted marker roots');
assert.ok(copies.every((copy, i) => copy.renders > before[i]));
assertFooterDots('steady', 'available but not running');
assertNavDot(settings, 'steady', 'available but not running');
const customSignatures = markers().map(signature);
assert.deepEqual(find(footer.tree, 'settings').attrs.relative, []);
assert.deepEqual(markers()[0].attrs.top, [2]); assert.deepEqual(markers()[0].attrs.right, [2]);
assert.deepEqual(markers()[0].attrs.rounded_full, []);
assert.deepEqual(markers()[3].attrs.h, [7]); assert.deepEqual(markers()[3].attrs.rounded, [4]);
// Status publications let us exercise current clearing without a new custom UI
// confirmation or a manually forced render; native changes use the host's refresh.
for (const native of [false, true]) for (const custom of [false, true]) {
  nativeReady = native;
  for (const copy of copies) refreshes.add(copy); // native update-status changed
  next = { ...next, check: { checked: 3000, available: custom } };
  settings.api.refreshCustomizationUpdates(settings.view, settings.cx);
  await settle();
  assert.deepEqual(markers().map(Boolean), Array(4).fill(native || custom), `native=${native}, custom=${custom}`);
  if (native && !custom) assert.deepEqual(markers().map(signature), customSignatures, 'native-only and custom-only markers have identical markup');
}
// Real plugin discovery publishes across independently mounted marker readers.
for (const native of [false, true]) for (const custom of [false, true]) for (const pending of [false, true]) {
  nativeReady = native; pluginPending = pending;
  next = { ...next, check: { checked: 3500, available: custom } };
  settings.api.refreshCustomizationUpdates(settings.view, settings.cx);
  settings.pluginApi.refreshPluginUpdates(settings.view, settings.cx, { force: true });
  await settle();
  assert.deepEqual(markers().map(Boolean), Array(4).fill(native || custom || pending));
  const body = duringRender(() => settings.view.updates(theme));
  assert.equal(find(body, 'st-plugin-updates'), undefined, 'Plugins never adds a separate block');
  assert.equal(body.kids.at(-2).attrs.id[0], `st-row-herdr-plugins ${next.revision.slice(0, 7)}`);
  assert.ok(find(body, 'st-update-plugins').kids.includes(pending ? 'Update' : 'Check now'));
  if (pending) assert.equal(captureUpdateRows()[3].description, 'Update available.');
  if (pending && !native && !custom) assert.deepEqual(markers().map(signature), customSignatures, 'plugin-only markers reuse exact native styling');
}
// Ordinary missing setup on any connected machine contributes no attention by itself.
pluginPending = false; pluginPeers = [{ name: 'pc2', layout: 'ready' }];
for (const missing of ['tool', 'runtime']) for (const native of [false, true]) for (const custom of [false, true]) {
  pluginMissing = missing; nativeReady = native;
  next = { ...next, check: { checked: 3500, available: custom } };
  settings.api.refreshCustomizationUpdates(settings.view, settings.cx);
  settings.pluginApi.refreshPluginUpdates(settings.view, settings.cx, { force: true }); await settle();
  assert.deepEqual(markers().map(Boolean), Array(4).fill(native || custom), 'absence never lights a marker or erases independent readiness');
  const date = new Date(clock), time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  assert.equal(captureUpdateRows()[3].description, `Up to date. Checked at ${time}.`);
  const button = find(settings.tree, 'st-update-plugins');
  assert.ok(button.kids.includes('Check now')); assert.equal(button.attrs.disabled[0], false, 'ordinary absence keeps the action enabled');
  assert.equal(settings.pluginApi.pluginUpdateAvailable(), false);
}
assert.ok(pluginReads.includes('pc2'), 'remote ordinary absence is checked on its captured machine');
pluginMissing = null; pluginPeers = [];
settings.pluginApi.refreshPluginUpdates(settings.view, settings.cx, { force: true }); await settle();
assert.ok(pluginReads.length > 0); assert.equal(pluginWrites.length, 0, 'availability never updates a plugin');
nativeReady = false; coreReady = true;
next = { ...next, check: { checked: 4000, available: false } };
settings.api.refreshCustomizationUpdates(settings.view, settings.cx); await settle();
assert.deepEqual(markers().map(Boolean), [false, false, false, true], 'Core-only readiness retains the native nav predicate');
managed = true; for (const copy of copies) refreshes.add(copy); await settle();
assert.deepEqual(markers().map(Boolean), [false, false, false, false], 'managed Core does not light navigation');
assert.equal(find(footer.tree, 'settings').attrs.accessibility_label[0], 'Settings');
assert.ok(!markers().some(Boolean));
// Real Git update subscriber -> real chrome controller -> every mounted marker.
const relay = {scope:'marker-relay',owner:'live',ready:1,repositories:{'timurproko/herdr-app':{revision:1,main:1}}};
store.set(RELAY_STATE,relay); for(const copy of copies)refreshes.add(copy);
const beforeHint=calls.length;
next={...next,check:{attempted:clock+300,checked:clock+300,available:true,nextAttempt:clock+150000}};
await settle(); assert.equal(calls.length,beforeHint,'merge hint does not claim a badge or dispatch before debounce');
clock+=300;
for(const copy of copies)for(const timer of copy.afters.splice(0)){if(timer.at<=clock)timer.fn(copy.cx);else copy.afters.push(timer);}
await settle();
assert.equal(calls.length,beforeHint+1);assert.equal(calls.at(-1).kind,'workspace-chrome');
assert.equal(calls.at(-1).action,'check');assert.equal(calls.at(-1).force,false);assert.equal(calls.at(-1).invalidate,true);
assert.deepEqual(markers().map(Boolean),[true,true,true,true],'merge hints update existing markers without Check now');
relay.repositories['other/repo']={revision:2,main:2};for(const copy of copies)refreshes.add(copy);await settle();
assert.equal(calls.length,beforeHint+1,'unrelated repository does not check');
assert.ok(calls.slice(beforeHint).every(call=>call.action!=='launch'));
store.delete(RELAY_STATE);next={...next,check:{checked:clock,available:false}};
settings.api.refreshCustomizationUpdates(settings.view,settings.cx);await settle();
assert.ok(!markers().some(Boolean));
// Quiet catch-up is independently actionable, never a persistent availability dot.
next = { ...next, peerPending: true, check: { attempted: clock, checked: clock, available: false }, job: { state: 'complete', finished: clock - 1 } };
const beforeCatchUp = calls.length;
settings.api.refreshCustomizationUpdates(settings.view, settings.cx); await settle();
assert.equal(store.get(KEY).peerPending, true); assert.equal(store.get(KEY).check.available, false);
assert.ok(!markers().some(Boolean), 'pending peers do not light any already-mounted marker');
assert.ok(find(settings.tree, 'st-check-customizations').kids.includes('Update'));
assert.match(JSON.stringify(settings.tree), /Up to date\. Checked at/);
assert.ok(calls.slice(beforeCatchUp).every(call => call.action !== 'launch'), 'publication/checks cannot deploy deferred work');
next = { ...next, peerPending: false }; settings.api.refreshCustomizationUpdates(settings.view, settings.cx); await settle();
// A fresh module graph/owner, original overlay props and shared host store model
// host replacement. Removed generations no longer have timers or redraws.
function retire(copy) {
  copy.view.close();
  copy.timers.length = 0;
  copies.splice(copies.indexOf(copy), 1); refreshes.delete(copy);
}
const navKey = 'custom.settings.navigation'; // ignored legacy runtime records
const closes = () => calls.filter(call => call.action === 'closeOverlay').length;
const beforeReplacement = closes();
retire(settings); // native/backdrop dismissal or shutdown: no dismiss() call
// A torn-down Settings copy cannot publish its reply. Another open window
// must not keep that abandoned explicit check flashing until the next poll.
{
  const other = await mount('settings', { section: 'look' }); await settle();
  const checking = await mount('settings', { section: 'updates' }); await settle();
  let finish;
  transport = () => new Promise(resolve => { finish = resolve; });
  find(checking.tree, 'st-check-customizations').attrs.on_click[0](null, checking.cx);
  await until(() => Boolean(markers()[0]?.attrs.loop), 'both footers observe the active request');
  assertFooterDots('pulse', 'check before closing Settings');
  retire(checking);
  finish({ code: 0, stdout: JSON.stringify(next) }); await settle(); transport = null;
  assert.equal(store.get(KEY).checking, true, 'closed owner discarded its late reply');
  assertFooterDots('hidden', 'stale checking flag has no live initiator');
  retire(other);
}
store.set(navKey, { version: 1, dialogs: [{ overlay: 'o1', section: 'updates' }] });
for (const section of [undefined, 'privacy']) {
  const reused = await mount('settings', { overlay: 'o1', section }); await settle();
  assert.equal(reused.view.section, section || 'look', 'persisted native o1 must not override a new opening'); retire(reused);
}
const replacement = await mount('settings', settings.props); await settle();
assert.equal(replacement.view.section, 'look', 'ordinary section navigation is not persisted, even for the same opening');
assert.equal(closes(), beforeReplacement, 'lifecycle teardown does not close/reopen a retained overlay');
retire(replacement);
const directed = await mount('settings', { overlay: 'o1', section: 'updates' }); await settle();
assert.equal(directed.view.section, 'updates', 'explicit Updates entry remains supported without an opening identity'); retire(directed);
// The actual opener supplies a fresh nonce at the event, not when a menu is
// built. Frozen time and a new VM still cannot reuse the process-local o1 id.
footer.view.openFooter('settings'); footer.view.openFooter('settings');
const firstOpen = footer.openings.at(-2), secondOpen = footer.openings.at(-1);
assert.notEqual(firstOpen.props.settingsOpening, secondOpen.props.settingsOpening);
const restartedFooter = await mount('workspace-chrome', { footer: true }); await settle();
restartedFooter.view.openFooter('settings');
const restartProps = restartedFooter.openings.at(-1).props;
assert.notEqual(firstOpen.props.settingsOpening, restartProps.settingsOpening, 'opening identity survives neither native dismissal nor a desktop restart');
// Actual Settings + row callbacks survive an update's replacement, including
// the interval before the old launch call has delivered its receipt.
const available = { revision: 'a'.repeat(40), check: { attempted: clock - 10, checked: clock - 10, available: true } };
store.set(KEY, available); next = available;
const initiating = await mount('settings', settings.props); await settle();
assert.equal(initiating.view.section, 'look');
find(initiating.tree, 'st-s-updates').attrs.on_click[0]({}, initiating.cx); await settle();
let resolveLaunch;
const launchReceipt = new Promise(resolve => { resolveLaunch = resolve; });
transport = request => request.action === 'launch' ? launchReceipt : { code: 0, stdout: JSON.stringify(next) };
const launchBefore = calls.filter(call => call.action === 'launch').length;
find(initiating.tree, 'st-check-customizations').attrs.on_click[0](null, initiating.cx);
assert.equal(calls.filter(call => call.action === 'launch').length, launchBefore, 'Settings does not dispatch the worker');
retire(initiating);
await until(() => calls.filter(call => call.action === 'launch').length > launchBefore, 'chrome sends the accepted launch after Settings closes');
assert.equal(calls.at(-1).kind, 'workspace-chrome');
assertFooterDots('pulse', 'accepted launch outlives the initiating Settings window');
const launchJobs = jobs.splice(0);
const replacing = await mount('settings', settings.props); await settle();
const rowButton = copy => find(copy.tree, 'st-check-customizations');
const text = copy => nodes(copy.tree).flatMap(node => node.kids).filter(value => typeof value === 'string').join(' ');
assert.equal(replacing.view.section, 'updates');
assert.ok(rowButton(replacing).kids.includes('Updating…'));
assert.equal(rowButton(replacing).attrs.disabled[0], true);
assertNavDot(replacing, 'pulse', 'a reopened Settings shows the accepted launch');
const launchCount = calls.filter(call => call.action === 'launch').length;
rowButton(replacing).attrs.on_click[0](null, replacing.cx); await settle();
assert.equal(calls.filter(call => call.action === 'launch').length, launchCount);
const running = { ...available, locked: true, job: { token: 'settings-update', started: clock, state: 'running', deadline: clock + 1800000 } };
next = running; resolveLaunch({ code: 0, stdout: JSON.stringify(running) }); await Promise.all(launchJobs);
assert.equal(store.get(KEY).job.token, running.job.token, 'chrome records the receipt without the initiating view');
replacing.timers.find(timer => timer.ms === 1000).fn(replacing.cx); await settle();
assert.ok(rowButton(replacing).kids.includes('Updating…'));
retire(replacing);
const during = await mount('settings', settings.props); await settle();
assert.equal(during.view.section, 'updates'); assert.ok(rowButton(during).kids.includes('Updating…'));
assertNavDot(during, 'pulse', 'reported running job');
const resume = store.get(KEY).resume;
assert.equal(resume.opening, openingA);
retire(during); // host/native dismissal leaves the durable hint, not a live view
// Native dismissal leaves the resume hint behind; another opening, even after
// restarting Desktop with a reused o1 while the old runner is active, cannot use it.
for (const destination of [undefined, 'privacy']) {
  const newOpening = await mount('settings', { ...restartProps, overlay: 'o1', section: destination }); await settle();
  assert.equal(newOpening.view.section, destination || 'look', 'active job belongs to its original opening, not reused o1'); retire(newOpening);
  const unqualified = await mount('settings', { overlay: 'o1', section: destination }); await settle();
  assert.equal(unqualified.view.section, destination || 'look', 'missing identity fails closed even with an active old job'); retire(unqualified);
}
const final = { revision: 'b'.repeat(40), job: { ...running.job, state: 'complete', finished: clock }, check: { attempted: clock + 1, checked: clock + 1, available: false } };
next = final;
assertFooterDots('pulse', 'running with Settings closed');
const busyRetry = header.afters.findLast(timer => timer.ms === 30000);
busyRetry.fn(header.cx); await settle();
assertFooterDots('hidden', 'chrome observed completion without reopening Settings');
const completing = await mount('settings', settings.props); await settle();
assert.equal(completing.view.section, 'updates');
assert.match(text(completing), /herdr-custom bbbbbbb/); assert.match(text(completing), /Up to date\. Checked at/);
assertNavDot(completing, 'hidden', 'completed run with nothing pending');
retire(completing);
const justFinished = await mount('settings', settings.props); await settle();
assert.equal(justFinished.view.section, 'updates'); assert.match(text(justFinished), /herdr-custom bbbbbbb/);
assert.match(text(justFinished), /Up to date/); retire(justFinished);
for (const destination of [undefined, 'privacy']) {
  const reopened = await mount('settings', { ...restartProps, overlay: 'o1', section: destination }); await settle();
  assert.equal(reopened.view.section, destination || 'look', 'a recent result cannot retarget a new opening'); retire(reopened);
}
for (const [state, expected] of [['partial', /some machines skipped or failed/], ['failed', /Update failed: fixture result\./], ['unknown', /outcome unknown/]]) {
  store.set(KEY, { ...running, resume }); next = { ...final, job: { ...final.job, state, error: 'fixture result' } };
  const result = await mount('settings', settings.props);
  assert.equal(result.view.section, 'updates'); assert.ok(rowButton(result).kids.includes('Updating…'));
  await settle();
  const customRow = nodes(result.tree).find(node => node.attrs.id?.[0]?.startsWith('st-row-herdr-custom'));
  const customText = text({ tree: customRow });
  assert.match(customText, expected);if(state==='failed')assert.doesNotMatch(customText,/Recovery:|Log:|Details:|documented rollback/); assert.ok(!customText.includes('Up to date'), 'a current plugin sibling cannot mask Custom failure feedback');
  retire(result);
}
store.set(KEY, { ...running, resume }); next = running;
const navigating = await mount('settings', settings.props); await settle();
assert.equal(navigating.view.section, 'updates');
find(navigating.tree, 'st-s-privacy').attrs.on_click[0]({}, navigating.cx); await settle();
assert.equal(store.get(KEY).resume, null, 'deliberate navigation disarms update restoration'); retire(navigating);
const navigated = await mount('settings', settings.props); await settle();
assert.equal(navigated.view.section, 'look'); retire(navigated);
store.set(KEY, { ...running, resume });
const dismissing = await mount('settings', settings.props); await settle();
dismissing.tree.attrs.on_key_down[0]({ key: 'escape' }, dismissing.cx); retire(dismissing);
assert.equal(store.get(KEY).resume, null, 'explicit dismissal disarms the resume hint');
assert.equal(closes(), beforeReplacement + 1, 'only the explicit user dismissal closes an overlay');
store.set(KEY, { ...final, resume }); next = final;
clock += 120000;
const boundary = await mount('settings', settings.props); await settle();
assert.equal(boundary.view.section, 'updates', 'completion resume lasts at most two minutes'); retire(boundary);
clock++;
const expired = await mount('settings', settings.props); await settle();
assert.equal(expired.view.section, 'look', 'finished-job restoration ends after two minutes'); retire(expired);
for (const badResume of [null, { opening: openingA, started: 'invalid' }, { opening: 'different-opening', started: clock }]) {
  store.set(KEY, { ...running, resume: badResume }); next = running;
  const invalid = await mount('settings', settings.props); await settle();
  assert.equal(invalid.view.section, 'look', 'invalid/mismatching resume hints never choose a section'); retire(invalid);
}
transport = null;
next = { revision: 'b'.repeat(40), check: { checked: clock, available: false } };
const peers = ['fixture-a', 'fixture-b'];
pluginPeers = peers.map(name => ({ name, layout: 'ready' }));
const gate = () => { let open; const promise = new Promise(resolve => { open = resolve; }); return { promise, open }; };
const batch = () => store.get(pluginsKey).batch;
const batchRow = machine => store.get(pluginsKey).rows.find(row => row.machine === machine);
const updateButton = copy => find(copy.tree, 'st-update-plugins');
const pressUpdate = copy => updateButton(copy).attrs.on_click[0]({}, copy.cx);
const openUpdates = () => mount('settings', { section: 'updates' });
async function batchOffer() {
  const pending = new Set([null, ...peers]), writes = [];
  const fixture = batchFixture = { pending, writes, reads: [], async check(cx) {
    this.reads.push(cx.machine);
    await this.preflight?.(cx);
    return { status: 'ready', update: pending.has(cx.machine), fix: { async run(target) {
      target.batchWrite?.dispatch();
      writes.push(target.machine);
      await fixture.write?.(target);
      pending.delete(target.machine);
    } } };
  } };
  store.delete(pluginsKey);
  const modal = await openUpdates(); await settle();
  modal.pluginApi.refreshPluginUpdates(modal.view, modal.cx, { force: true }); await settle();
  assert.ok(updateButton(modal).kids.includes('Update'));
  return { modal, fixture };
}

// One reserved batch even when two mounted windows click before a render. Close
// during its inventory check, the first write, and a peer's checking state.
{
  const { modal, fixture } = await batchOffer();
  const other = await openUpdates(); await settle();
  const inventory = gate(), firstWrite = gate(), peerCheck = gate();
  let inventories = 0;
  fixture.inventory = () => { inventories++; return inventory.promise; };
  fixture.write = ({ machine }) => machine === null ? firstWrite.promise : undefined;
  fixture.preflight = ({ machine }) => machine === peers[0] && !fixture.writes.includes(machine) ? peerCheck.promise : undefined;
  const before = notices.length;
  pressUpdate(modal); pressUpdate(other);
  const token = batch().token;
  assert.deepEqual(fixture.writes, [], 'Settings only reserves the run');
  await until(() => inventories === 1, 'one chrome claims the inventory request');
  retire(modal); retire(other);
  assertFooterDots('pulse', 'plugin batch continues without either Settings window');
  const duringInventory = await openUpdates();
  assert.equal(batch().token, token);
  assert.equal(updateButton(duringInventory).attrs.disabled[0], true);
  assertNavDot(duringInventory, 'pulse', 'plugin batch continues in a reopened Settings');
  inventory.open();
  await until(() => fixture.writes.length === 1, 'inventory survives closing both initiating windows');
  assert.deepEqual(fixture.writes, [null]);
  duringInventory.view.selectSection('privacy');
  retire(duringInventory);
  firstWrite.open();
  await until(() => batchRow(peers[0]).outcome === 'checking', 'first receipt survives closing Settings during the write');
  const duringPeer = await openUpdates();
  assert.equal(pluginRowText(duringPeer), `Updating herdr-plugins on ${peers[0]}.`);
  retire(duringPeer);
  const reopened = await openUpdates();
  assert.equal(batch().token, token);
  assert.equal(pluginRowText(reopened), `Updating herdr-plugins on ${peers[0]}.`);
  assert.equal(updateButton(reopened).attrs.disabled[0], true);
  pressUpdate(reopened);
  peerCheck.open(); await settle();
  assert.equal(inventories, 1);
  assertFooterDots('hidden', 'all plugin updates complete');
  assertNavDot(reopened, 'hidden', 'all plugin updates complete');
  assert.deepEqual(fixture.writes, [null, ...peers], 'no replay and later targets finish');
  assert.equal(batch().token, token);
  assert.match(pluginRowText(reopened), /^Up to date\. Checked at/);
  retire(reopened);
  const finalView = await openUpdates(); await settle();
  assert.match(pluginRowText(finalView), /^Up to date\. Checked at/);
  assert.equal(notices.length, before, 'a successful batch never raises a notification');
  retire(finalView);
}

{
  const { modal, fixture } = await batchOffer();
  const release = gate(), before = notices.length;
  fixture.write = async ({ machine }) => { await release.promise; if (machine !== peers[0]) throw Error('private fixture diagnostic'); };
  pressUpdate(modal);
  await until(() => fixture.writes.length === 1, 'first write has started');
  retire(modal);
  release.open(); await settle();
  assert.deepEqual(fixture.writes, [null, ...peers]);
  assert.equal(batchRow(peers[0]).outcome, 'updated');
  assert.equal(notices.length, before + 1, 'one native notice for several failures while Settings is closed');
  assert.equal(notices.at(-1).title, 'herdr-plugins');
  assert.doesNotMatch(JSON.stringify(notices.at(-1)), /fixture|diagnostic/);
  const result = await openUpdates(); await settle();
  assert.equal(pluginRowText(result), 'Update failed. Try again.');
  retire(result);
}

// Simulate a live chrome whose foreground loop did not run for longer than
// both leases. A visible modal must redraw independently; the live old task
// must not resume a stale turn, and its held machine write must remain fenced.
{
  const { modal, fixture } = await batchOffer();
  const release = gate();
  fixture.write = ({ machine }) => machine === null ? release.promise : undefined;
  const before = header.tasks.length;
  pressUpdate(modal);
  await until(() => fixture.writes.length === 1, 'the wake test has a live command');
  const original = batch().token, oldTask = header.tasks.at(-1);
  assert.ok(header.tasks.length > before && !oldTask.is_done());
  const observing = await openUpdates(); // takes its first paint before expiry, no feedback tick yet
  retire(modal);
  const savedJobs = jobs.splice(0);
  for (let i = 0; i < 4; i++) {
    clock += 5000;
    for (const timer of header.afters.splice(0)) {
      if (timer.ms === 5000 && timer.at <= clock) timer.fn(header.cx);
      else header.afters.push(timer);
    }
    assert.equal(batch().token, original);
    assert.ok(batch().ownerUntil > clock, 'a witnessed task may legitimately run longer than the short lease');
  }
  clock += 360001; // no timers run while asleep / blocked
  assert.equal(batch().running, true, 'the owner did not get a turn to settle');
  const beforeNotify = observing.notifies;
  observing.timers.find(timer => timer.ms === 300).fn(observing.cx);
  assert.equal(observing.notifies, beforeNotify + 1, 'expiry itself schedules a final repaint before the first normal tick');
  observing.render();
  assert.equal(pluginRowText(observing), 'Update outcome unknown.');
  assert.equal(updateButton(observing).attrs.disabled[0], false);
  await settle();
  assert.equal(batch().running, false);
  assertFooterDots('steady', 'expired batch stops pulsing but confirmed pending updates remain');
  assert.equal(batchRow(peers[0]).error, 'Not updated.');
  // The fake checkout can already look current while the process still runs.
  fixture.pending.delete(null);
  observing.pluginApi.refreshPluginUpdates(observing.view, observing.cx, { force: true }); await settle();
  assert.equal(batchRow(null).outcome, 'unknown', 'a version probe is not a write receipt');
  fixture.pending.add(null);
  pressUpdate(observing); await settle();
  assert.notEqual(batch().token, original);
  assert.equal(oldTask.is_done(), false, 'the predecessor is still live but has lost authority');
  assert.deepEqual(fixture.writes, [null, ...peers], 'a new batch can update other targets but not the held machine');
  assert.equal(batchRow(null).outcome, 'unknown');
  release.open(); await Promise.all(savedJobs); await settle();
  assert.deepEqual(fixture.writes, [null, ...peers], 'the live predecessor must stop before its next write after waking');
  assert.equal(batchRow(null).outcome, 'unknown', 'late predecessor cannot publish success into the new batch');
  retire(observing);
}

// The liveness deadline is a failure even when no Settings window is open.
{
  const { modal, fixture } = await batchOffer();
  const release = gate(), before = notices.length;
  fixture.write = () => release.promise;
  pressUpdate(modal);
  await until(() => fixture.writes.length === 1, 'expiry case has a submitted write');
  retire(modal);
  const abandoned = jobs.splice(0);
  clock = batch().ownerUntil;
  for (const timer of header.afters.splice(0)) {
    if (timer.ms === 5000 && timer.at <= clock) timer.fn(header.cx);
    else header.afters.push(timer);
  }
  await settle();
  assert.equal(batch().running, false);
  assert.equal(notices.length, before + 1);
  assert.equal(notices.at(-1).body, 'Update outcome unknown. Check Settings → Updates.');
  release.open(); await Promise.all(abandoned); await settle();
  assert.equal(notices.length, before + 1, 'late completion and repeated expiry cannot notify again');
  assert.deepEqual(fixture.writes, [null], 'expiry does not resume writes while Settings is closed');
}

const beforeTeardown=calls.length;header.view.close();
assert.equal(header.view.customUpdateClosed,true);assert.equal(header.view.customAutoTimer,null);
for(const timer of header.afters.splice(0))timer.fn(header.cx);await settle();
assert.equal(calls.length,beforeTeardown,'actual chrome teardown cancels automatic timer callbacks');

// A native command may finish after the claiming window (and its JS promise)
// are gone. The next window observes its receipt under the same batch token.
{
  const first = await mount('workspace-chrome', {}); await settle();
  const second = await mount('workspace-chrome', {}); await settle();
  const { modal, fixture } = await batchOffer();
  const terminal = gate(), receiptReads = [];
  let originalWrite;
  const pre = updatePlugin.prerequisites[0];
  pre.updateReceipt = async (target, token) => {
    receiptReads.push([target.machine, token]);
    return terminal.promise;
  };
  fixture.write = target => {
    if (target.machine === null) {
      originalWrite = target.batchWrite.token;
      return new Promise(() => {}); // The native window never resolves its JS promise again.
    }
  };
  const beforeNotices = notices.length;
  pressUpdate(modal);
  await until(() => originalWrite, 'claimant dispatches the first command');
  const token = batch().token;
  assert.equal(batch().owner, first.view.updateReceiver);
  jobs.splice(0); // Drop native work without finally, as an actual window close does.
  retire(modal); retire(first);
  for (const task of first.tasks) task.done = true;
  await until(() => receiptReads.length, 'the surviving window waits for the same command');
  assert.equal(batch().token, token);
  assert.equal(batch().owner, second.view.updateReceiver);
  assert.deepEqual(receiptReads, [[null, originalWrite]]);
  assert.deepEqual(fixture.writes, [null], 'the surviving window does not resubmit the old write');
  fixture.pending.delete(null); terminal.open(0); await settle();
  assert.deepEqual(fixture.writes, [null, ...peers]);
  assert.ok(store.get(pluginsKey).rows.every(row => row.outcome === 'updated'));
  assert.equal(notices.length, beforeNotices, 'a successful handoff stays quiet');
  const restored = await openUpdates(); await settle();
  assert.match(pluginRowText(restored), /^Up to date\. Checked at/);
  retire(restored); retire(second);
  delete pre.updateReceipt;
}

// A fresh app can only observe and retire a persisted batch, not resume it.
// Dropping native tasks bypasses all close and finally handlers until after
// restart and expiry observations have been made.
for (const stage of ['handoff', 'checking', 'running', 'settling']) {
  // Each crash case starts with a fresh fixture home; within the case the
  // replacement app sees the predecessor's unchanged durable records.
  store.delete('custom.plugin-update-actions');
  const chrome = await mount('workspace-chrome', {}); await settle();
  const { modal, fixture } = await batchOffer();
  const release = gate();
  const written = stage === 'running' || stage === 'settling';
  let settling = false;
  if (stage === 'checking') fixture.preflight = () => release.promise;
  if (stage === 'settling') {
    fixture.write = async target => { if (target.machine === null) throw Object.assign(Error('No terminal receipt'), { uncertain: true }); };
    fixture.preflight = target => {
      if (target.machine === null && fixture.writes.includes(null)) { settling = true; return release.promise; }
    };
  }
  if (stage === 'running') fixture.write = async target => {
    if (target.machine !== null) return;
    await release.promise;
    if (!target.isCurrent()) throw Object.assign(Error('Receipt discarded by transport'), { obsolete: true });
  };
  pressUpdate(modal);
  if (stage !== 'handoff') await until(() => stage === 'settling' ? settling : batchRow(null).outcome === stage, `reached ${stage} before exit`);
  const token = batch().token, oldJobs = jobs.splice(0);
  const drop = copy => {
    copies.splice(copies.indexOf(copy), 1); refreshes.delete(copy);
    for (const task of copy.tasks) task.done = true;
  };
  drop(chrome); drop(modal); appGeneration++;
  const deadline = batch().ownerUntil;
  clock = deadline - 1;
  const restarted = await mount('workspace-chrome', {}); await settle();
  const restored = await openUpdates(); await settle();
  assert.equal(batch().token, token);
  assert.ok(updateButton(restored).kids.includes('Updating…'), 'restart does not claim another process’s live lease');
  const noticesBeforeRestartExpiry = notices.length;
  clock = deadline;
  restored.timers.find(timer => timer.ms === 300).fn(restored.cx);
  await settle();
  assert.equal(pluginRowText(restored), written ? 'Update outcome unknown.' : 'Check failed. Try again.');
  for (const timer of restarted.afters.splice(0)) if (timer.at <= clock) timer.fn(restarted.cx);
  await settle();
  assert.equal(batch().token, token);
  assert.equal(batch().running, false);
  assert.equal(notices.length, noticesBeforeRestartExpiry, 'a new app does not replay the expired batch notice');
  assert.equal(batchRow(null).outcome, written ? 'unknown' : 'failed');
  assert.ok(peers.every(peer => batchRow(peer).error === 'Not updated.'));
  assert.deepEqual(fixture.writes, written ? [null] : [], 'restart does not replay the accepted request');
  release.open(); await Promise.all(oldJobs); await settle();
  if (written) {
    // Even beyond the original write lease, revision evidence is not proof
    // that a discarded native receipt corresponds to an exited command.
    clock += 360001;
    fixture.pending.delete(null);
    restored.pluginApi.refreshPluginUpdates(restored.view, restored.cx, { force: true }); await settle();
    assert.equal(batchRow(null).outcome, 'unknown');
    fixture.pending.add(null);
    pressUpdate(restored); await settle();
    assert.deepEqual(fixture.writes, [null, ...peers], 'restart and check cannot grant a second writer on the unresolved machine');
  }
  retire(restored); retire(restarted);
}
console.log('PASS: real Settings/chrome update rows and handoffs, captured progress, two windows, background failure, expiry/sleep, crashed owner, and no uncertain-write replay. No native UI exercised.');
