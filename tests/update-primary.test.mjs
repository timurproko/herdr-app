// Settings > Updates and Machines: a button uses the primary style only while it really
// offers to install or apply an available update, and every row action has one width
// (U.rowAction), whatever its label or state.
// Run: node --experimental-vm-modules tests/update-primary.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadMod } from '../tools/plugin-harness.mjs';
import { customizationRowState } from '../src/shared/customization-update-model.js';
import { nativeUpdateRows, machineRowActions, machineProgress } from '../src/shared/native-update-model.js';

const ROW_ACTION = Number(/rowAction:\s*(\d+)/.exec(fs.readFileSync('src/ui/ui.js', 'utf8'))?.[1]);
assert.equal(ROW_ACTION, 112, 'One shared row-action width, the slot herdr-custom and herdr-plugins already used');
const now = 1_000_000;
const element = () => { const node = { attrs: {}, kids: [] }; let proxy; return proxy = new Proxy(node, { get: (n, k) => k in n ? n[k] : k === 'child' ? v => { n.kids.push(v); return proxy; } : (...a) => { n.attrs[k] = a; return proxy; } }); };
const api = await loadMod({ modules: { 'gpui-base': { h_flex: element }, 'ui.js': { U: { field: 32, rowAction: ROW_ACTION } } },
  entry: "export { updateCheckSlot } from './update-check-feedback.js'; export { pluginUpdateRowState } from './plugins-update-model.js';" });
const owner = { button(_t, _id, label, _click, options) { return { label, ...options, w_full() { this.full = true; return this; }, tooltip(v) { this.tip = v; return this; }, accessibility_label(v) { this.a11y = v; return this; } }; } };
// Draws one row action through the shared slot, as Settings does, and checks its geometry.
const draw = (row, extra = {}) => {
  const slot = api.updateCheckSlot(owner, {}, { id: 'x', key: 'k', checking: row.label === 'Checking…', checked: row.current, label: row.label, enabled: row.enabled, primary: row.primary, onClick() {}, ...extra });
  assert.deepEqual(slot.attrs.w, [ROW_ACTION], `${row.label}: slot is the shared width`);
  assert.deepEqual(slot.attrs.h, [32], `${row.label}: slot is one field tall`);
  assert.equal(slot.kids[0].full, true, `${row.label}: the button fills its slot`);
  return slot.kids[0];
};

// herdr-custom: available, up to date, checking, updating, failed.
const custom = {
  available: [{ check: { checked: now, available: true } }, {}, 'Update', true],
  'up to date': [{ revision: 'a'.repeat(40), check: { checked: now, available: false } }, {}, 'Check now', false],
  checking: [{ checking: true, check: { checked: now, available: true } }, {}, 'Checking…', false],
  'check requested': [{ check: { checked: now, available: true } }, { busy: 'check' }, 'Checking…', false],
  updating: [{ locked: true, job: { state: 'running', deadline: now + 30000 }, check: { checked: now, available: true } }, {}, 'Updating…', false],
  launching: [{ check: { checked: now, available: true } }, { busy: 'launch' }, 'Updating…', false],
  'failed update': [{ job: { state: 'failed', error: 'x', finished: now }, check: { checked: now - 1, attempted: now - 1, available: true } }, {}, 'Check now', false],
  'failed check': [{ check: { error: 'offline' } }, {}, 'Check now', false],
};
for (const [name, [snapshot, options, label, primary]] of Object.entries(custom)) {
  const row = customizationRowState(snapshot, { ...options, now });
  assert.equal(row.label, label, `custom ${name}: label`);
  assert.equal(row.primary, primary, `custom ${name}: model primary`);
  const button = draw(row);
  assert.equal(button.label, label, `custom ${name}: drawn label`);
  assert.equal(button.primary, primary, `custom ${name}: drawn primary`);
  if (!button.enabled) assert.equal(button.primary, false, `custom ${name}: a disabled button keeps the plain disabled look`);
}

// herdr-plugins: available, up to date, checking, updating, failed, and disabled while a fix runs.
const pending = { name: 'Crew', machine: null, known: true, pending: true };
const check = { checked: now, completed: now, known: true, machines: [null] };
const plugins = {
  available: [{ check, rows: [pending] }, {}, 'Update', true],
  'up to date': [{ check, rows: [{ name: 'Crew', machine: null, known: true }] }, {}, 'Check now', false],
  checking: [{ check, rows: [pending], scan: { expires: now + 90000 } }, {}, 'Checking…', false],
  updating: [{ check, rows: [pending], batch: { running: true, activeRow: 'x' } }, {}, 'Updating…', false],
  failed: [{ check, rows: [{ ...pending, pending: false, outcome: 'failed', failure: 'update' }] }, {}, 'Check now', false],
  'fix running': [{ check, rows: [pending] }, { fixing: true }, 'Update', false],
  closed: [{ check, rows: [pending] }, { closed: true }, 'Update', false],
};
for (const [name, [snapshot, options, label, primary]] of Object.entries(plugins)) {
  const row = api.pluginUpdateRowState(snapshot, { ...options, now });
  assert.equal(row.label, label, `plugins ${name}: label`);
  assert.equal(row.primary, primary, `plugins ${name}: model primary`);
  assert.equal(draw(row).primary, primary, `plugins ${name}: drawn primary`);
}

// Herdr and herdr-core: the rows come from the model alone; every action uses the slot.
const rows = (app, core, extra = {}) => nativeUpdateRows({ checks: true, ...extra, app: { version: '0.1.21', updates: true, ...app }, core: { version: '0.1.23', ...core } }, 'Up to date.');
const native = {
  'Herdr available': [rows({ ready: '0.1.22' }, {}).app, 'apply', 'Restart', true, 'Restart Herdr to update', /^0\.1\.22 is ready\. Restart to switch now/],
  'Herdr up to date': [rows({}, {}).app, 'check', 'Check now', false, null, /^Up to date\.$/],
  'core available': [rows({}, { ready: '0.1.24' }).core, 'apply', 'Update', true, 'Update herdr-core', /^0\.1\.24 is ready\./],
  'core up to date': [rows({}, {}).core, 'check', 'Check now', false, null, /^Up to date\.$/],
  'core updating': [rows({}, { updating: true, ready: '0.1.24' }).core, 'busy', 'Updating…', false, null, /^Updating… your terminals keep running\.$/],
  'core failed': [rows({}, { error: 'boom', ready: '0.1.24' }).core, 'apply', 'Try again', true, 'Try the herdr-core update again', /^The update failed: boom/],
};
for (const [name, [row, kind, label, primary, tooltip, description]] of Object.entries(native)) {
  assert.match(row.description, description, `${name}: description kept`);
  assert.equal(row.action.kind, kind, `${name}: action kind`);
  const action = kind === 'check' ? { label: 'Check now', enabled: true, primary: false } : row.action;
  const button = draw({ label: action.label, enabled: action.enabled, primary: action.primary, current: false }, { tooltip: action.tooltip ?? null, checking: label === 'Checking…' });
  assert.equal(button.label, label, `${name}: label`);
  assert.equal(button.primary, primary, `${name}: primary`);
  assert.equal(button.tip ?? null, tooltip, `${name}: full wording in the tooltip`);
  assert.equal(button.a11y ?? null, tooltip, `${name}: and in the accessibility label`);
}
// Herdr checking: the shared Check now slot says Checking…, plain and disabled, same width.
const checking = draw({ label: 'Check now', enabled: true, primary: false }, { checking: true });
assert.deepEqual([checking.label, checking.enabled, checking.primary], ['Checking…', false, false]);
assert.equal(nativeUpdateRows({ app: { updates: false, ready: '0.1.22' }, core: {} }).app.action, null, 'A source build offers no update button');
assert.equal(rows({}, { managed: 'winget', ready: '0.1.24' }).core.action, null, 'A managed Core updates elsewhere');
assert.equal(nativeUpdateRows({ app: { updates: true }, core: {}, checks: false }).core.action, null, 'No checks: no core button');

// Machines: Update, Rename and Remove keep their places and the small width, also while busy.
const SMALL = Number(/smallAction:\s*(\d+)/.exec(fs.readFileSync('src/ui/ui.js', 'utf8'))?.[1]);
assert.equal(SMALL, 76, 'The small button width is the existing 76, one named value');
const labels = list => list.map(a => `${a.label}:${a.enabled ? 'on' : 'off'}:${a.primary ? 'primary' : 'plain'}`);
assert.deepEqual(labels(machineRowActions({ name: 'pc2', version: '0.1.21' }, '0.1.23')), ['Update:on:primary', 'Rename:on:plain', 'Remove:on:plain']);
assert.deepEqual(labels(machineRowActions({ name: 'lab', version: '0.1.23' }, '0.1.23')), ['Rename:on:plain', 'Remove:on:plain']);
// Busy: normal labels (Updating… would clip at 76), disabled and plain; progress goes in the description line.
assert.deepEqual(labels(machineRowActions({ name: 'pc2', version: '0.1.21' }, '0.1.23', 'update')), ['Update:off:plain', 'Rename:off:plain', 'Remove:off:plain']);
assert.deepEqual(labels(machineRowActions({ name: 'pc2', version: '0.1.21' }, '0.1.23', 'rename')), ['Update:off:plain', 'Rename:off:plain', 'Remove:off:plain']);
assert.deepEqual(labels(machineRowActions({ name: 'lab', version: '0.1.23' }, '0.1.23', 'rm')), ['Rename:off:plain', 'Remove:off:plain']);
assert.deepEqual(['update', 'rename', 'rm', null].map(machineProgress), ['Updating…', 'Renaming…', 'Removing…', null]);
assert.equal(machineRowActions({ name: 'pc2', version: '0.1.23-rc.1' }, '0.1.23')[0].label, 'Update', 'A prerelease is older than its release');
assert.deepEqual(machineRowActions({ name: null, version: '0.1.21' }, '0.1.23'), [], 'This computer has no buttons');
assert.equal(machineRowActions({ name: 'pc2', version: null }, '0.1.23')[0].label, 'Rename', 'Unknown version: no Update');
// Settings draws the row actions and the rename/remove forms at the small width, as on main.
const settings = fs.readFileSync('src/features/settings/main.js', 'utf8');
const machineRow = settings.slice(settings.indexOf('  machineRow(t, m, localVersion) {'), settings.indexOf('  machines(t) {'));
assert.equal((machineRow.match(/\.w\(U\.smallAction\)/g) || []).length, 3, 'Row actions, Cancel and Save share U.smallAction');
assert.match(machineRow, /"Remove machine"/, 'The remove form keeps its full label, as on main');
assert.match(machineRow, /machineProgress\(busy\)/, 'Progress shows in the description line');
assert.doesNotMatch(machineRow, /\.w\(76\)|\.w\(U\.rowAction\)|spinner\(/, 'No literal 76, no Updates slot width, and busy keeps the buttons instead of a spinner');
const updatesPage = settings.slice(settings.indexOf('  updates(t) {'), settings.indexOf('  // Privacy'));
assert.doesNotMatch(updatesPage, /solid_foreground|\.u\.core\.(managed|updating|error|ready)/, 'No hand-drawn primary; the core row comes from the model');
assert.doesNotMatch(updatesPage, /c\.(managed|updating|error|ready)/, 'The core row draws from the model alone');
assert.match(updatesPage, /updateCheckSlot\(this, t, \{ id: "st-whats-new"/, "What's new uses the shared slot");
assert.doesNotMatch(updatesPage, /this\.button\(/, 'No Updates row button outside the shared slot');

console.log('PASS: primary only while an update is offered; Updates actions share the 112 slot with short labels and full tooltips; Machines actions share the small width, also while busy');
