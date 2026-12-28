import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { callbackContexts } from './support/callback-context.mjs';

const state = {}, contexts = callbackContexts(), writes = [];
let peerReady = true, results = new Map(), failWrite = false;
const fix = { async run(cx) {
  writes.push(cx.machine);
  if (failWrite) throw Object.assign(Error('Internal lost acknowledgement'), { uncertain: true });
  results.set(cx.machine, { status: 'ready', update: false });
} };
const pre = { id: 'tool', updates: true, async check(cx) { await Promise.resolve(); return results.get(cx.machine); } };
const plugin = { id: 'probe', name: 'Probe', prerequisites: [pre] };
const machines = () => [{ name: 'pc2', layout: peerReady ? 'ready' : 'unavailable' }];
const api = await loadMod({ modules: { 'plugins/index.js': { default: [plugin] } }, host: {
  checking: () => false, machines,
  shared: key => state[key], setShared: (key, value) => { state[key] = JSON.parse(JSON.stringify(value)); },
  hc: async () => ({ code: 0, stdout: JSON.stringify({ machines: [{ name: 'pc2', state: 'connected' }] }) }),
}, entry: "export * from './plugins-updates.js'; export * from './plugins-operations.js'; export {mountUpdateReceiver} from './update-owner.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
const chrome = {};
api.mountUpdateReceiver(chrome);
const snapshot = () => api.pluginUpdateSnapshot();
const row = () => api.pluginUpdateRowState(snapshot(), { machines: machines() });
const refresh = async () => { contexts.call(cx => api.refreshPluginUpdates({}, cx, { force: true })); await contexts.drain(); };
const update = async () => { api.updatePlugins({}); contexts.call(cx => api.servicePluginUpdates(chrome, cx)); await contexts.drain(); };
const current = { status: 'ready', update: false };
const pending = { status: 'missing', update: true, fix };
const errors = [
  { status: 'error', update: true, fix },
  { status: 'error', update: false, fix },
  { status: 'ready', update: null, fix },
  { update: true, fix },
  { status: 'missing', update: true, fix, problem: 'RUNTIME_MISSING' },
];
for (const error of errors) {
  state[api.PLUGIN_UPDATES_KEY] = {};
  results = new Map([[null, error], ['pc2', current]]);
  await refresh();
  assert.equal(snapshot().rows.find(r => r.machine === null).pending, false);
  assert.equal(row().action, 'check', 'an error/unknown/install callback alone cannot offer Update');
  assert.equal(api.pluginUpdateAvailable(), false, 'a failed check cannot light the dot');
  await update(); assert.deepEqual(writes, []);
}

// Every provider can be ordinarily absent: no warning, installation action or dot.
for (const missing of [
  { status: 'missing', update: false, fix },
  { status: 'missing', update: false, problem: 'RUNTIME_MISSING', fix },
]) {
  state[api.PLUGIN_UPDATES_KEY] = {};
  results = new Map([[null, missing], ['pc2', missing]]); await refresh();
  assert.equal(snapshot().check.known, true); assert.equal(snapshot().check.usable, true);
  const date = new Date(snapshot().check.checked), time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  assert.equal(row().description, `Up to date. Checked at ${time}.`);
  assert.equal(row().current, true); assert.equal(row().label, 'Check now'); assert.equal(row().enabled, true);
  assert.equal(api.pluginUpdateAvailable(), false);
  await update(); assert.deepEqual(writes, [], 'ordinary absence cannot install anything');
}

// Genuine remote availability is independent of a failed local check.
results = new Map([[null, errors[0]], ['pc2', pending]]); await refresh();
assert.equal(row().action, 'update'); assert.equal(api.pluginUpdateAvailable(), true);
await update(); assert.deepEqual(writes, ['pc2']);
assert.equal(api.pluginUpdateAvailable(), false);

// Unknown rechecks retain only already-verified facts. Even an error that carries
// a callback cannot pass action preflight, and error+false cannot clear evidence.
for (const error of errors.slice(0, 4)) {
  state[api.PLUGIN_UPDATES_KEY] = {}; writes.length = 0;
  results = new Map([[null, pending], ['pc2', current]]); await refresh();
  results.set(null, error); await refresh();
  assert.equal(row().action, 'update', 'earlier verified pending evidence survives uncertainty');
  await update(); assert.deepEqual(writes, [], 'error preflight never invokes its callback');
  assert.equal(snapshot().rows.find(r => r.machine === null).pending, true);
  results.set(null, current); await refresh();
  assert.equal(row().action, 'check'); assert.equal(api.pluginUpdateAvailable(), false);
}

// A failed result cannot reconcile ownership and authorize uncertain-write replay.
state[api.PLUGIN_UPDATES_KEY] = {}; writes.length = 0;
results = new Map([[null, pending], ['pc2', current]]); await refresh();
failWrite = true; await update();
assert.deepEqual(writes, [null]);
assert.equal(api.pluginFixUncertain(null, plugin, pre), true);
assert.equal(row().description, 'Update outcome unknown.');
results.set(null, errors[1]); await refresh();
assert.equal(api.pluginFixUncertain(null, plugin, pre), true, 'error+false cannot clear uncertain ownership');
results.set(null, pending); await refresh(); await update();
assert.deepEqual(writes, [null], 'fresh availability is not permission to replay an uncertain write');
results.set(null, { status: 'missing', update: false, problem: 'RUNTIME_MISSING' }); await refresh();
assert.equal(api.pluginFixUncertain(null, plugin, pre), false, 'authoritative absence can retire the old guard');
assert.equal(row().action, 'check');

results = new Map([[null, current], ['pc2', pending]]); await refresh();
peerReady = false;
assert.equal(row().action, 'check'); assert.equal(api.pluginUpdateAvailable(), false, 'offline evidence is not actionable');
peerReady = true;
assert.equal(row().action, 'update');
// A post-action probe may find no installation because the update removed the
// old tool before failing. Absence is ordinary, but cannot erase that action's
// failed/unknown outcome. Only a subsequent authoritative reconciliation can.
for (const machine of [null, 'pc2']) for (const uncertain of [false, true]) for (const missing of [
  { status: 'missing', update: false },
  { status: 'missing', update: false, problem: 'RUNTIME_MISSING' },
]) {
  state[api.PLUGIN_UPDATES_KEY] = {}; writes.length = 0;
  const failedFix = { async run(cx) {
    writes.push(cx.machine);
    results.set(cx.machine, missing);
    throw Object.assign(Error('Updater failed after removing the old tool'), { uncertain });
  } };
  results = new Map([[null, current], ['pc2', current]]);
  results.set(machine, { status: 'missing', update: true, fix: failedFix });
  await refresh(); assert.equal(row().action, 'update');
  await update();
  const failed = snapshot().rows.find(r => r.machine === machine);
  assert.deepEqual(writes, [machine], 'one captured action was attempted');
  assert.equal(failed.known, true); assert.equal(failed.absent, true); assert.equal(failed.pending, false);
  assert.equal(failed.outcome, uncertain ? 'unknown' : 'failed');
  assert.equal(failed.failure, uncertain ? 'unknown' : 'update');
  assert.equal(row().description, uncertain ? 'Update outcome unknown.' : 'Update failed. Try again.',
    'post-action absence must not hide a genuine failed or uncertain update');
  assert.equal(row().current, false);
  assert.equal(row().label, 'Check now'); assert.equal(row().enabled, true);
  assert.equal(api.pluginUpdateAvailable(), false, 'a failed action cannot invent pending availability');
  await update(); assert.deepEqual(writes, [machine], 'the failed action is not automatically replayed');
  await refresh();
  assert.equal(snapshot().rows.find(r => r.machine === machine).outcome, undefined);
  assert.equal(row().current, true, 'only a subsequent authoritative absence check clears the outcome');
  assert.match(row().description, /^Up to date\. Checked at \d\d:\d\d\.$/);
}
console.log('PASS: verified-only actions/dots, retained evidence, uncertain-write guards, failed/unknown updates followed by absence and subsequent reconciliation');
