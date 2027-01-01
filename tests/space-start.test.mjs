import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi} from './support/panel-kit.mjs';
function element() {
  const node = { attrs: {}, kids: [] }; let el;
  el = new Proxy(node, { get(o, k) {
    if (k in o) return o[k];
    if (k === 'when') return (yes, fn) => yes ? fn(el) : el;
    if (k === 'child') return v => { o.kids.push(v); return el; };
    if (k === 'children') return v => { o.kids.push(...v); return el; };
    return (...args) => { o.attrs[k] = args; return el; };
  } }); return el;
}
function find(node, id) { return node?.attrs?.id?.[0] === id ? node : node?.kids?.map(k => find(k, id)).find(Boolean); }
const calls = [], overlays = [], state = {}, tasks = [], timers = [];
let redraws = 0, crewOn = false;
let world = [{ id: 'pc2/project', active: true, machine: 'pc2', tabs: [{ id: 'pc2/start', active: true }] }];
let items = [
  { key: 'terminal', name: 'Bash', run: ['bash', '--login'], show: true, available: true },
  { key: 'a1', name: 'A1', command: 'a1', run: ['/resolved/a1'], configuredArgs: ['--test'], show: true, available: true },
  { key: 'hidden', name: 'Hidden', show: false, available: true },
  { key: 'missing', name: 'Missing', show: true, available: false },
];
const mocks = {
  'gpui-kit': { View: class {}, div: element, svg: asset => element().asset(asset), image: asset => element().asset(asset) },
  'gpui-base': { v_flex: element, h_flex: element },
  './host.js': {
    spaces: () => world, props: () => ({ spaceId: 'pc2/project' }), theme: () => ({ foreground: 'foreground', dim: 'dim', border: 'border' }),
    panes: () => [{ tab: 'pc2/start', mod: 'custom-space-start' }], window: () => ({ active: true }),
    openOverlay: p => overlays.push(p), run: (...args) => calls.push(args),
    keys: () => [{ section: 'global', keys: 'ctrl-shift-t', action: 'tab.new' }], nextCommand: async () => null,
    shared: key => state[key], setShared: (key, value) => { state[key] = value; }, readTextFile: async () => null,
  },
  './ui.js': { hotkey: v => String(v ?? ''), menuRow: realUi(element).menuRow, rolePillButton: realUi(element).rolePillButton, U: { row: 28, rowGap: 2, icon: 16, gap: 8, font: 12.5 }, slot: icon => element().child(icon), menuHeading: (_t, text) => element().child(text), ROLE_LABELS: { firstmate: 'Crew' }, ROLE_ACTIONS: { firstmate: 'Start Crew' } },
  './profiles.js': { cachedProfiles: () => items, composeProfiles: () => items, warmProfiles: async () => items, PROFILE_ROLES: ['firstmate'],
    launchList: (list, roles = []) => list.filter(p => p.show || (p.key !== 'terminal' && roles.includes(p.role))), plainProfile: p => p.role ? { ...p, role: null } : p },
  './settings-kit.js': { badge: element },
  './plugins.js': { pluginEvent() {}, pluginSettingsRows: () => [], pluginGateReady: name => { assert.equal(name, 'crew.coordinator'); return crewOn; } },
  './directory.js': { spaceStartFolder: s => { assert.equal(s.id, 'pc2/project'); return 'D:/Work/a project'; }, warmSpaceStartFolder: async s => { assert.equal(s.id, 'pc2/project'); } },
};
let dismissed=0;
Object.assign(mocks['./host.js'],{closeOverlay:()=>dismissed++});
Object.assign(mocks['./ui.js'],{menuSurface:(_,el)=>el,menuFootprint:realUi(element).menuFootprint,MENU:realUi(element).MENU});
Object.assign(mocks['./plugins.js'],{pluginMenuItems:()=>[]});
Object.assign(mocks['./directory.js'],{spaceDirectory:()=>({})});
Object.assign(mocks['./profiles.js'],{loadProfiles:async()=>items});
Object.assign(mocks,{'./space-actions.js':{requestSpaceStart(){}},'./settings-dialog.js':{openSettings(){}},'./modal-layout.js':{divider:element},
  './shell-switch.js':{ShellSwitch:class{}},'./panel-switch.js':{PanelSwitch:class{}}});
const context = vm.createContext({}), cache = new Map();
async function load(name) {
  if (cache.has(name)) return cache.get(name);
  const file = name==='menu'?'src/features/new-menu/main.js':name === 'start' ? 'src/features/space-start/main.js' : name === 'settings' ? 'src/features/settings/spaces-ui.js' : 'src/shared/' + name.slice(2);
  const module = mocks[name] ? new vm.SyntheticModule(Object.keys(mocks[name]), function() { for (const [key, value] of Object.entries(mocks[name])) this.setExport(key, value); }, { context })
    : new vm.SourceTextModule(fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8'), { context });
  cache.set(name, module); await module.link(load); return module;
}
let focused = 0;
const cx = { focus_handle: () => ({ focus() { focused++; } }), spawn: fn => tasks.push(fn(cx)), notify() { redraws++; }, timer: { every: (ms, fn) => { assert.equal(ms, 500); timers.push(fn); } } };
const start = await load('start'); await start.evaluate();
const view = new start.namespace.default(); view.init({}, cx); await Promise.all(tasks);
let tree = view.render();
assert.ok(focused > 0, 'The Start page takes the keyboard so number keys work');
assert.ok(tree.attrs.track_focus && tree.attrs.on_key_down, 'The Start page handles keys');
const card = find(tree, 'space-start-content');
assert.equal(card.attrs.border_color[0], 'border');
assert.ok(card.attrs.border_1);
assert.equal(card.attrs.bg[0], 'foreground03', 'Only the card background is softly tinted; text is never dimmed');
assert.equal(card.attrs.rounded[0], 8, 'Same corner as the + menu surface');
assert.equal(card.attrs.p[0], 4, 'Same padding as the + menu surface');
assert.equal(card.attrs.max_w[0], 308, 'Card padding preserves the existing 300px row area');
assert.ok(find(tree, 'space-start-terminal'));
assert.ok(find(tree, 'space-start-profile-a1'));
assert.equal(find(tree, 'space-start-profile-hidden'), undefined);
assert.equal(find(tree, 'space-start-profile-missing').attrs.text_color[0], 'foreground', 'Inactive choices keep their normal text color');
find(tree, 'space-start-profile-missing').attrs.on_click[0]();
assert.equal(calls.length, 0, 'Unavailable exposed profiles ignore clicks without dimming');
assert.equal(find(tree, 'space-start-terminal').attrs.h[0], 28, 'Terminal is the same compact icon row as profiles, not a large CTA');
assert.equal(find(tree, 'space-start-flag'), undefined, 'The racing flag belongs only in the pane header');
assert.ok(!JSON.stringify(tree).includes('Start something new'), 'No large heading in content');
assert.equal(find(tree, 'space-start-edit-profiles'), undefined, 'The Start page only offers things to start: no Edit profiles');
assert.equal(find(tree, 'space-start-firstmate-heading'), undefined, 'No Crew heading without crew profiles');
const beforeRedraws = redraws; timers[0](cx); assert.equal(redraws, beforeRedraws, 'Unchanged catalog does not redraw');
items.push({ key: 'claude', name: 'Claude Code', icon: 'icons/claude.svg', tint: false, show: true, available: true });
timers[0](cx); assert.equal(redraws, beforeRedraws + 1, 'The visible page follows newly exposed menu profiles without extra discovery');
tree = view.render(); assert.ok(find(tree, 'space-start-profile-claude'));
assert.equal(find(tree, 'space-start-profiles').attrs.h[0], 88, 'All three exposed profile rows fit; a max-height-only native viewport clips later rows');
assert.equal(calls.length, 0, 'Rendering/warming the Start page starts nothing');
find(tree, 'space-start-terminal').attrs.on_click[0]();
assert.equal(calls.at(-1)[0], 'tab.new');
assert.equal(JSON.stringify(calls.at(-1)[1]), JSON.stringify({ folder: 'D:/Work/a project', space: 'pc2/project', argv: ['bash', '--login'] }));
const layoutIds = node => [node?.attrs?.id?.[0], ...(node?.kids ?? []).flatMap(layoutIds)].filter(Boolean);
const beforeLaunchLayout = layoutIds(tree);
assert.ok(JSON.stringify(find(tree, 'space-start-profile-a1')).includes('"1"'), 'Profile rows show their number key');
assert.ok(JSON.stringify(find(tree, 'space-start-profile-claude')).includes('"2"'), 'Second available profile shows 2');
let keyStopped = false; const keyCx = { stop_propagation() { keyStopped = true; } };
tree.attrs.on_key_down[0]({ key: '2', modifiers: { control: true } }, keyCx);
assert.ok(!keyStopped && !state['custom.profile-launches']?.length, 'Modified digits are not profile shortcuts');
tree.attrs.on_key_down[0]({ key: '2', modifiers: {} }, keyCx);
assert.ok(keyStopped, 'Number key is consumed');
assert.equal(state['custom.profile-launches'].at(-1).profile, 'claude', 'Number 2 starts the second profile');
state['custom.profile-launches'] = []; tree = view.render();
find(tree, 'space-start-profile-a1').attrs.on_click[0]();
const pendingTree = view.render();
assert.deepEqual(layoutIds(pendingTree), beforeLaunchLayout, 'Profile startup adds no status row or layout shift');
assert.ok(!JSON.stringify(pendingTree).includes('Opening '), 'No Opening message in the content area');
const pendingRow = find(pendingTree, 'space-start-profile-a1');
assert.equal(pendingRow.attrs.text_color[0], 'foreground');
assert.equal(pendingRow.attrs.opacity, undefined);
assert.equal(pendingRow.attrs.disabled, undefined, 'Do not use native disabled styling that can gray out rows');
const pendingJobs = state['custom.profile-launches'].length;
pendingRow.attrs.on_click[0]();
assert.equal(state['custom.profile-launches'].length, pendingJobs, 'Pending choices ignore repeated clicks without changing appearance');
const job = state['custom.profile-launches'][0];
assert.equal(job.space, 'pc2/project'); assert.equal(job.machine, 'pc2'); assert.equal(job.originTab, 'pc2/start');
assert.equal(JSON.stringify(job.argv), JSON.stringify(['a1', '--test']));
assert.equal(JSON.stringify(job.shell), JSON.stringify(['bash', '--login']));
assert.equal(overlays.length, 0, 'Launching from the Start page opens no settings overlay');
// Coordinator is independent of ordinary profile visibility and numbers.
items.push({ key: 'crewcc', name: 'Claude Code', command: 'claude', configuredArgs: [], show: false, available: true, role: 'firstmate' });
assert.equal(find(view.render(), 'space-start-profile-crewcc'), undefined, 'Crew plugin off: a hidden crew profile stays hidden');
state['custom.profile-launches'] = []; // nothing pending, so the rows are live
crewOn = true; tree = view.render();
assert.equal(find(tree, 'space-start-firstmate-heading'), undefined, 'No separate Crew heading or duplicate rows');
assert.equal(find(tree,'space-start-profile-crewcc'),undefined);
assert.equal(find(tree,'space-start-content').kids[0].attrs.id[0],'space-start-coordinator');
assert.ok(!JSON.stringify(tree).includes('Start Crew'));
const row=find(tree,'space-start-coordinator');assert.match(JSON.stringify(row),/agent.svg.*Coordinator.*"C"/);
const key=extra=>tree.attrs.on_key_down[0]({key:'c',modifiers:{},...extra},keyCx);
for(const event of [{modifiers:{control:true}},{modifiers:{shift:true}},{is_held:true},{repeat:true},{is_composing:true}])key(event);
assert.equal(state['custom.profile-launches'].length,0);
key();key();row.attrs.on_click[0]();assert.equal(state['custom.profile-launches'].length,1);
assert.equal(state['custom.profile-launches'][0].kind,'coordinator');
state['custom.profile-launches']=[];row.attrs.on_key_down[0]({key:'enter',modifiers:{}},keyCx);
assert.equal(state['custom.profile-launches'][0].kind,'coordinator');
state['custom.profile-launches']=[];crewOn=false;row.attrs.on_click[0]();key();assert.equal(state['custom.profile-launches'].length,0);
assert.equal(find(view.render(),'space-start-coordinator'),undefined);
const menu=await load('menu');await menu.evaluate();
const popup=()=>{const v=new menu.namespace.default();v.init({},cx);return v.render();};
const off=popup();assert.equal(find(off,'new-menu-coordinator'),undefined);
crewOn=true;const plus=popup();assert.equal(plus.kids[0].attrs.id[0],'new-menu-coordinator');assert.equal(plus.kids[1].attrs.id[0],'terminal');
assert.equal(find(plus,'crewcc'),undefined);assert.equal(plus.attrs.h[0]-off.attrs.h[0],30);
assert.ok(!JSON.stringify(plus).includes('Start Crew'));
const press=(key,extra={})=>plus.attrs.on_key_down[0]({key,modifiers:{},...extra},keyCx);
press('c',{repeat:true});press('c',{modifiers:{alt:true}});assert.equal(dismissed,0);
press('c');press('c');assert.equal(dismissed,1);assert.equal(state['custom.profile-launches'][0].kind,'coordinator');
state['custom.profile-launches']=[];press('1');assert.equal(state['custom.profile-launches'][0].profile,'a1');
state['custom.profile-launches']=[];find(popup(),'new-menu-coordinator').attrs.on_click[0]({},keyCx);assert.equal(state['custom.profile-launches'][0].kind,'coordinator');
state['custom.profile-launches']=[];crewOn=false;press('c');assert.equal(state['custom.profile-launches'].length,0);
// With no space open, the row and C stay enabled and queue one request that needs a new space.
const openSpaces=world,directory=mocks['./directory.js'],warm=directory.warmSpaceStartFolder;
world=[];directory.warmSpaceStartFolder=async s=>{assert.equal(s,undefined);};cache.delete('menu');
const emptyMenu=await load('menu');await emptyMenu.evaluate();
const emptyPopup=()=>{const v=new emptyMenu.namespace.default();v.init({},cx);return v.render();};
crewOn=true;let empty=emptyPopup();
const emptyJob=()=>{const [queued,...rest]=state['custom.profile-launches'];assert.equal(rest.length,0);
  assert.deepEqual([queued.kind,queued.newSpace,queued.space,queued.originTab,queued.machine],['coordinator',true,null,null,null]);};
const dismissedBefore=dismissed;
empty.attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);assert.equal(dismissed,dismissedBefore+1);emptyJob();
state['custom.profile-launches']=[];find(empty,'new-menu-coordinator').attrs.on_click[0]({},keyCx);emptyJob();
empty=emptyPopup();find(empty,'new-menu-coordinator').attrs.on_click[0]({},keyCx);empty.attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);emptyJob();
state['custom.profile-launches']=[];crewOn=false;
empty.attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);assert.equal(state['custom.profile-launches'].length,0);
assert.equal(find(emptyPopup(),'new-menu-coordinator'),undefined);
world=openSpaces;directory.warmSpaceStartFolder=warm;
// A pending profile launch with no space blocks the row, as it blocks the request itself.
crewOn=true;state['custom.profile-launches']=[{token:'profile',profile:'a1',phase:'queued',expiresAt:Date.now()+60000,machine:null,space:null}];
world=[];directory.warmSpaceStartFolder=async()=>{};
const blockedMenu=new emptyMenu.namespace.default();blockedMenu.init({},cx);
assert.equal(blockedMenu.canCoordinate(),false);
const dismissedWhileBlocked=dismissed;blockedMenu.render().attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);
assert.equal(dismissed,dismissedWhileBlocked);assert.equal(state['custom.profile-launches'].length,1);
world=openSpaces;directory.warmSpaceStartFolder=warm;
// C again once the new space exists, before the job is bound to it: nothing more is queued.
crewOn=true;state['custom.profile-launches']=[{token:'opening',kind:'coordinator',newSpace:true,phase:'starting',expiresAt:Date.now()+60000,machine:'pc2',space:null,originTab:null}];
const onNewSpace=popup();onNewSpace.attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);find(onNewSpace,'new-menu-coordinator').attrs.on_click[0]({},keyCx);
const startView=view.render();startView.attrs.on_key_down[0]({key:'c',modifiers:{}},keyCx);find(startView,'space-start-coordinator').attrs.on_click[0]();
assert.deepEqual(state['custom.profile-launches'].map(j=>j.token),['opening']);
state['custom.profile-launches']=[];crewOn=false;
items.pop(); tree = view.render();
const before = calls.length, queued = state['custom.profile-launches'].length;
world[0].active = false;
find(tree, 'space-start-terminal').attrs.on_click[0](); find(tree, 'space-start-profile-a1').attrs.on_click[0]();
assert.equal(calls.length, before); assert.equal(state['custom.profile-launches'].length, queued, 'A stale page cannot launch into new focus');
items = [{ key: 'terminal', available: false, show: true }];
const unavailable = find(view.render(), 'space-start-terminal');
assert.equal(unavailable.attrs.text_color[0], 'foreground');
unavailable.attrs.on_click[0]();
assert.equal(calls.length, before, 'Unavailable configured shells never fall back to a different launcher');
// Real Spaces page toggles persist independent choices.
const settings = await load('settings'); await settings.evaluate();
const owner = { heading: element, row: (_t, title, about, control) => element().id(title).child(about).child(control),
  toggle: (_t, id, on, click) => element().id(id).on_click(click).value(on) };
const beforeSettingsLaunches = state['custom.profile-launches'].length, beforeSettingsCalls = calls.length;
tree = settings.namespace.spacesPage(owner, {});
assert.equal(find(tree, 'st-spaces-confirm').attrs.value[0], false);
assert.equal(find(tree, 'st-spaces-close').attrs.value[0], false);
assert.equal(find(tree, 'st-spaces-close').attrs.accessibility_label[0], 'Show Start page in empty spaces');
const startRow = find(tree, 'Show Start page in empty spaces');
assert.ok(startRow);
assert.equal(startRow.kids[0], 'New spaces open on a Start page with a Terminal row and your exposed profiles, and a space stays in the sidebar when its last tab closes. Turn off to open a terminal straight away and close the space with its last tab.');
find(tree, 'st-spaces-confirm').attrs.on_click[0]({}, cx);
find(tree, 'st-spaces-close').attrs.on_click[0]({}, cx);
assert.equal(state['custom.spaces.preferences'].confirmLastTab, true);
assert.equal(state['custom.spaces.preferences'].closeOnLastTab, false);
tree = settings.namespace.spacesPage(owner, {});
assert.equal(find(tree, 'st-spaces-close').attrs.value[0], true, 'Saved legacy false shows the positive switch ON');
find(tree, 'st-spaces-close').attrs.on_click[0]({}, cx);
assert.equal(state['custom.spaces.preferences'].closeOnLastTab, true);
assert.equal(state['custom.spaces.preferences'].showStartPage, undefined);
assert.equal(state['custom.spaces.preferences'].confirmLastTab, true, 'Toggling Start does not reset confirmation');
assert.equal(state['custom.profile-launches'].length, beforeSettingsLaunches, 'Changing Start policy never launches a profile');
assert.equal(calls.length, beforeSettingsCalls, 'Changing Start policy never launches or closes a terminal directly');
console.log('PASS: Spaces page toggle actions, deferred Start UI, enabled/available profiles, configured terminal/profile launch reuse, remote scope, stale-focus rejection and zero automatic launches');
