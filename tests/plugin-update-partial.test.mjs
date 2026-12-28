import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { callbackContexts } from './support/callback-context.mjs';
import { createExecAdmission } from '../src/integration/herdr/exec-admission.js';

// Real Crew declaration, callbacks, request admission and aggregate across this
// computer and a connected peer.
let clock = 1000000, mode = 'current', inventoryFailed = false;
class Clock extends Date { static now() { return clock; } }
const state = {}, reads = [], writes = [], contexts = callbackContexts(), installed = new Set();
let lookup = null, enteredLookup = false, capacity = false;
const admit = createExecAdmission({ read: key => state[key], write: (key, value) => { state[key] = value; }, sleep: async () => {}, now: () => clock });
const b64 = text => Buffer.from(text).toString('base64');
const peer = 'fixture-peer', peers = [{ name: peer, layout: 'ready' }];
const api = await loadMod({ globals: { Date: Clock }, modules: {
  'space-color-state.js': { currentSpaceColor: () => null },
}, host: {
  checking: () => false, machines: () => peers,
  shared: key => state[key], setShared: (key, value) => { state[key] = JSON.parse(JSON.stringify(value)); },
  appHome: () => 'X:/fixture',
  hc: (args, options = {}) => admit(async args => {
    if (args[0] === 'machine') return { code: inventoryFailed ? 1 : 0, stdout: JSON.stringify({ machines: [{ name: peer, state: 'connected' }] }) };
    if (args[0] === 'ls') {
      enteredLookup = true;
      if (lookup) await lookup;
      return { code: 0, stdout: '{"terminals":[]}' };
    }
    const script = args.at(-1), machine = args.includes('--on') ? args[args.indexOf('--on') + 1] : null;
    if (script.includes('merge --ff-only')) {
      assert.match(script, /herdr-plugins-update\.receipt/, 'the exact Crew write emits a token-scoped result');
      if (capacity) return { code: 1, stdout: '{"error":{"kind":"unavailable","message":"16 execs are running already"}}' };
      writes.push(machine); installed.add(machine);
      return { code: 0, stdout: JSON.stringify({ code: 0, stdout: '', stderr: '' }) };
    }
    reads.push(['Crew', machine]);
    const probe = script.includes("'revision='");
    assert.ok(probe || script === '$env:PROCESSOR_ARCHITECTURE', 'only read-only Crew probes may run');
    const output = probe ? `root=X:/fixture/crew\ntool=X:/fixture/crew/core/bin\nversion=0.12.1\nrevision=6c415ab3d68c\nlatest=${mode === 'available' && !installed.has(machine) ? '111111111111' : '6c415ab3d68c'}\nhome=\n` : 'AMD64';
    return { code: 0, stdout: JSON.stringify({ code: mode === 'failed' ? 1 : 0, stdout: b64(output), stderr: b64(mode === 'failed' ? 'Probe unavailable.' : '') }) };
  }, [...args], { read: args[0] === 'machine' || args[0] === 'ls', ...options }),
  exec: async (_program, args, options) => {
    assert.equal(args[0], '-e', 'only the read-only app identity probe runs locally');
    assert.equal(options.read, true);
    return { code: 0, stdout: '1:2:3' };
  },
}, entry: "export * from './plugins-updates.js'; export {mountUpdateReceiver} from './update-owner.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
const refresh = async () => {
  clock += 1000;
  contexts.call(cx => api.refreshPluginUpdates({}, cx, { force: true }));
  await contexts.drain();
};
const row = () => api.pluginUpdateRowState(api.pluginUpdateSnapshot(), { machines: peers });
const date = () => new Date(clock), time = () => `${String(date().getHours()).padStart(2, '0')}:${String(date().getMinutes()).padStart(2, '0')}`;
await refresh();
let snapshot = api.pluginUpdateSnapshot();
assert.equal(snapshot.check.known, true);
assert.equal(snapshot.check.usable, true);
assert.equal(snapshot.check.checked, clock);
assert.equal(row().description, `Up to date. Checked at ${time()}.`);
assert.ok(reads.some(([p, m]) => p === 'Crew' && m === null) && reads.some(([p, m]) => p === 'Crew' && m === peer), 'this computer and the peer are both checked');
mode = 'available'; await refresh();
assert.equal(row().action, 'update');
assert.equal(api.pluginUpdateAvailable(), true);
mode = 'failed'; const lastSuccess = clock; await refresh();
assert.equal(api.pluginUpdateSnapshot().check.usable, false);
assert.equal(api.pluginUpdateSnapshot().check.checked, lastSuccess, 'all failures do not renew successful completion time');
assert.equal(api.pluginUpdateAvailable(), true, 'uncertainty retains confirmed availability');
assert.equal(row().description, 'Check failed. Try again.');
// No pending facts to preserve: nothing checked really is an overall failure.
state[api.PLUGIN_UPDATES_KEY].rows = [];
await refresh();
assert.equal(row().description, 'Check failed. Try again.');
assert.equal(row().current, false);
mode = 'current'; await refresh();
inventoryFailed = true; await refresh();
assert.equal(row().description, 'Check failed. Try again.');
assert.equal(row().current, false);
inventoryFailed = false; await refresh();
assert.equal(row().description, `Up to date. Checked at ${time()}.`);
assert.equal(row().current, true); assert.equal(row().label, 'Check now'); assert.equal(row().enabled, true);
assert.equal(api.pluginUpdateAvailable(), false);
// Enter the real provider callback, but expire its owner while the read-only
// coordinator lookup is held. There is no PowerShell update to protect yet.
const chrome = {};
api.mountUpdateReceiver(chrome);
const update = () => contexts.call(cx => { api.updatePlugins({}); api.servicePluginUpdates(chrome, cx); });
mode = 'available'; await refresh();
let releaseLookup; lookup = new Promise(resolve => { releaseLookup = resolve; });
update();
for (let i = 0; i < 250 && !enteredLookup; i++) await Promise.resolve();
assert.ok(enteredLookup);
assert.equal(api.pluginUpdateSnapshot().rows.find(row => row.machine === null).outcome, 'checking');
assert.ok(Object.values(state['custom.plugin-update-actions']).some(action => action.state === 'preparing'));
clock = api.pluginUpdateSnapshot().batch.ownerUntil;
contexts.timers.shift().fire();
releaseLookup(); await contexts.drain(); lookup = null;
assert.deepEqual(writes, [], 'an expired callback cannot reach native write admission');
assert.deepEqual(Object.keys(state['custom.plugin-update-actions']), [], 'proven non-start leaves no write fence');
assert.equal(api.pluginUpdateSnapshot().rows.find(row => row.machine === null).error, 'Not updated.');
clock += 360001;
mode = 'current'; await refresh();
mode = 'available'; await refresh();
capacity = true; update(); await contexts.drain();
assert.deepEqual(Object.keys(state['custom.plugin-update-actions']), [], 'authoritative native pre-start refusal also releases the fence');
assert.deepEqual(writes, [], 'a capacity refusal never starts or replays the write');
capacity = false; update(); await contexts.drain();
assert.deepEqual(writes, [null, peer], 'subsequent explicit updates are not blocked on the same machine');
assert.equal(row().current, true);
console.log('PASS: real Crew callback and guarded transport, expired pre-dispatch lookup, proven platform refusal and safe subsequent writes');
