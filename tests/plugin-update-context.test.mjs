import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { callbackContexts } from './support/callback-context.mjs';

let now = 1000000, available = false, failWrite = false, closed = false;
class Clock extends Date { static now() { return now; } }
const state = {}, reads = [], writes = [], installed = new Set(), contexts = callbackContexts();
const refusal = { code: 1, stdout: JSON.stringify({ error: { kind: 'unavailable', message: '16 execs are running already' } }) };
const plugin = { id: 'probe', name: 'Probe', prerequisites: [{ id: 'tool', updates: true,
  async check(cx) {
    reads.push(cx.machine);
    let attempts = 0;
    await cx.request(async () => ++attempts === 1 ? refusal : { code: 0 });
    return { status: 'ready', update: available && !installed.has(cx.machine), fix: { async run(target) {
      writes.push(target.machine); await Promise.resolve();
      if (failWrite) throw Object.assign(Error('Lost acknowledgement'), { uncertain: true });
      installed.add(target.machine);
    } } };
  },
}] };
const api = await loadMod({ globals: { Date: Clock }, modules: { 'plugins/index.js': { default: [plugin] } }, host: {
  checking: () => false, window: () => ({ active: true }), appHome: () => '/fixture',
  machines: () => [{ name: 'pc2', layout: 'ready' }],
  shared: key => state[key], setShared: (key, value) => { state[key] = JSON.parse(JSON.stringify(value)); },
  hc: async () => ({ code: 0, stdout: JSON.stringify({ machines: [{ name: 'pc2', state: 'connected' }] }) }),
  exec: async (_program, args) => {
    assert.equal(JSON.parse(args[1]).action, 'check', 'passive scheduling is read-only');
    await Promise.resolve();
    return { code: 0, stdout: JSON.stringify({ revision: 'a'.repeat(40), check: { checked: now, available: false, nextAttempt: now + 120000 } }) };
  },
}, entry: "export * from './plugins-updates.js'; export {initCustomizationUpdates} from './customization-updates.js';" });
const owner = { get pluginUpdatesClosed() { return closed; } };
const refresh = async () => { contexts.call(cx => api.refreshPluginUpdates(owner, cx, { force: true })); await contexts.drain(); };
await refresh();
assert.deepEqual(reads, [null, 'pc2']);
assert.equal(api.pluginUpdateSnapshot().scan, null);
await refresh();
assert.deepEqual(reads, [null, 'pc2', null, 'pc2'], 'a repeated check gets a fresh callback cx');
assert.ok(contexts.uses.some(([kind, operation]) => kind === 'task' && operation === 'sleep'), 'admission retry uses the asynchronous task clock');

// Drive the real mounted-chrome scheduler, not just another forced refresh.
contexts.call(cx => api.initCustomizationUpdates(owner, cx, 'custom-workspace-chrome', {
  chrome: true, onCheck: cx => api.refreshPluginUpdates(owner, cx),
}));
await contexts.drain();
const beforePassive = reads.length;
now += 3600000;
contexts.timers.shift().fire();
await contexts.drain();
assert.deepEqual(reads.slice(beforePassive), [null, 'pc2'], 'hour-later timer callback checks both machines');
assert.equal(owner.pluginUpdateAsked, undefined, 'passive check cannot arm explicit current feedback');

available = true; await refresh();
contexts.call(cx => api.updatePlugins(owner, cx)); await contexts.drain();
assert.deepEqual(writes, [null, 'pc2'], 'preflight, action and recheck keep local-first captured routes');
assert.equal(api.pluginUpdateSnapshot().batch.running, false);
assert.ok(api.pluginUpdateSnapshot().rows.every(row => !row.pending && row.outcome === 'updated'));
assert.equal(api.pluginUpdateSnapshot().check.known, true, 'both successful task-context rechecks establish currency');

installed.clear(); available = true; failWrite = true; await refresh();
contexts.call(cx => api.updatePlugins(owner, cx)); await contexts.drain();
assert.equal(api.pluginUpdateSnapshot().batch.running, false);
assert.ok(api.pluginUpdateSnapshot().rows.every(row => row.outcome === 'unknown'));
const submitted = writes.length;
contexts.call(cx => api.updatePlugins(owner, cx)); await contexts.drain();
assert.equal(writes.length, submitted, 'uncertain writes are not replayed');
closed = true;
const beforeClosed = reads.length; await refresh();
assert.equal(reads.length, beforeClosed, 'closed owners start no further reads');
console.log('PASS: expiring synchronous cx, distinct async task cx, repeated local/remote checks, admission sleeps, hour-later passive callback and guarded update continuations');
