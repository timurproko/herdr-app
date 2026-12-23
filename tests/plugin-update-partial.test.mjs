import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { callbackContexts } from './support/callback-context.mjs';

// Real Crew declaration, callbacks, request admission and aggregate across this
// computer and a connected peer.
let clock = 1000000, mode = 'current', inventoryFailed = false;
class Clock extends Date { static now() { return clock; } }
const state = {}, reads = [], contexts = callbackContexts();
const b64 = text => Buffer.from(text).toString('base64');
const peers = [{ name: 'pc2', layout: 'ready' }];
const api = await loadMod({ globals: { Date: Clock }, modules: {
  'space-color-state.js': { currentSpaceColor: () => null },
}, host: {
  checking: () => false, machines: () => peers,
  shared: key => state[key], setShared: (key, value) => { state[key] = JSON.parse(JSON.stringify(value)); },
  appHome: () => 'X:/fixture',
  hc: async args => {
    if (args[0] === 'machine') return { code: inventoryFailed ? 1 : 0, stdout: JSON.stringify({ machines: [{ name: 'pc2', state: 'connected' }] }) };
    const script = args.at(-1), machine = args.includes('--on') ? args[args.indexOf('--on') + 1] : null;
    reads.push(['Crew', machine]);
    const probe = script.includes("'revision='");
    assert.ok(probe || script === '$env:PROCESSOR_ARCHITECTURE', 'only read-only Crew probes may run');
    const output = probe ? `root=X:/fixture/crew\ntool=X:/fixture/crew/core/bin\nversion=0.12.1\nrevision=6c415ab3d68c\nlatest=${mode === 'available' ? '111111111111' : '6c415ab3d68c'}\nhome=\n` : 'AMD64';
    return { code: 0, stdout: JSON.stringify({ code: mode === 'failed' ? 1 : 0, stdout: b64(output), stderr: b64(mode === 'failed' ? 'Probe unavailable.' : '') }) };
  },
  exec: async () => { throw Error('No plugin update provider may start a local worker'); },
}, entry: "export * from './plugins-updates.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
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
assert.ok(reads.some(([p, m]) => p === 'Crew' && m === null) && reads.some(([p, m]) => p === 'Crew' && m === 'pc2'), 'this computer and the peer are both checked');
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
console.log('PASS: real Crew provider callbacks, quiet failures, continuation and retained pending facts');
