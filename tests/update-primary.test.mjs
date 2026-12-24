// Settings > Updates: a button uses the primary style only while it really offers to
// install or apply an available update; checks, progress and failures stay plain.
// Run: node --experimental-vm-modules tests/update-primary.test.mjs
import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { customizationRowState } from '../src/shared/customization-update-model.js';
import { nativeUpdateActions, machineUpdateAction } from '../src/features/settings/native-update-model.js';

const now = 1_000_000;
const element = () => { const node = { kids: [] }; let proxy; return proxy = new Proxy(node, { get: (n, k) => k in n ? n[k] : k === 'child' ? v => { n.kids.push(v); return proxy; } : () => proxy }); };
const api = await loadMod({ modules: { 'gpui-base': { h_flex: element }, 'ui.js': { U: { field: 28 } } },
  entry: "export { updateCheckSlot } from './update-check-feedback.js'; export { pluginUpdateRowState } from './plugins-update-model.js';" });
const owner = { button(_t, _id, label, _click, options) { return { label, ...options, w_full() { return this; } }; } };
const slot = row => api.updateCheckSlot(owner, {}, { id: 'x', key: 'k', checking: row.label === 'Checking…', checked: row.current, label: row.label, enabled: row.enabled, primary: row.primary, onClick() {} }).kids[0];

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
  const button = slot(row);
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
  assert.equal(slot(row).primary, primary, `plugins ${name}: drawn primary`);
}

// Herdr and herdr-core (native rows).
const native = (app, core) => nativeUpdateActions({ app: { updates: true, ...app }, core: { ...core } });
assert.deepEqual(native({ ready: '0.1.22' }, {}).app, { id: 'st-app-update', label: 'Restart to update', command: 'app.update', primary: true }, 'Herdr available: Restart to update is primary');
assert.equal(native({}, {}).app, null, 'Herdr up to date or checking: the row shows Check now, plain');
assert.equal(nativeUpdateActions({ app: { updates: false, ready: '0.1.22' }, core: {} }).app, null, 'A source build offers no update button');
assert.deepEqual(native({}, { ready: '0.1.24' }).core, { id: 'st-core-update', label: 'Update herdr-core', command: 'app.update_core', primary: true }, 'Core available');
assert.equal(native({}, {}).core, null, 'Core up to date or checking: Check now, plain');
assert.equal(native({}, { updating: true, ready: '0.1.24' }).core, null, 'Core updating: progress, no button');
assert.deepEqual(native({}, { error: 'boom', ready: '0.1.24' }).core, { id: 'st-core-retry', label: 'Try again', command: 'app.update_core', primary: true }, 'Core failed: Try again re-applies the update');
assert.equal(native({}, { managed: 'winget', ready: '0.1.24' }).core, null, 'A managed Core updates elsewhere');

// Machine rows: older Core offers a primary Update; same or newer, local or busy offers none.
assert.deepEqual(machineUpdateAction({ name: 'pc2', version: '0.1.21' }, '0.1.23'), { primary: true });
assert.equal(machineUpdateAction({ name: 'pc2', version: '0.1.23' }, '0.1.23'), null);
assert.equal(machineUpdateAction({ name: 'pc2', version: '0.1.24' }, '0.1.23'), null);
assert.equal(machineUpdateAction({ name: 'pc2', version: '0.1.23-rc.1' }, '0.1.23') !== null, true, 'A prerelease is older than its release');
assert.equal(machineUpdateAction({ name: 'pc2', version: '0.1.21' }, '0.1.23', 'update'), null, 'Updating: the row shows progress');
assert.equal(machineUpdateAction({ name: null, version: '0.1.21' }, '0.1.23'), null, 'This computer never offers Update');
assert.equal(machineUpdateAction({ name: 'pc2', version: null }, '0.1.23'), null, 'Unknown version: no Update');

console.log('PASS: update buttons are primary only while they offer an available update (herdr-custom, herdr-plugins, Herdr, herdr-core, machines)');
