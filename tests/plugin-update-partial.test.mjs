import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';

// Real Crew/Trello declarations, callbacks, request admission and aggregate. The
// Trello response reproduces pc2's missing installed transport: Node exit 1 with
// empty stdout, not a made-up successful/absent prerequisite result.
let clock = 1000000, mode = 'current', inventoryFailed = false;
class Clock extends Date { static now() { return clock; } }
const state = {}, jobs = [], reads = [];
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
  exec: async (_program, args) => {
    assert.equal(args[1], '--probe', 'discovery must not install or read credentials');
    reads.push(['Trello', JSON.parse(args.at(-1))]);
    return { code: 1, stdout: '', stderr: "node:internal/modules/cjs/loader:1424\n  throw err;\nError: Cannot find module 'X:/fixture/.customizations/runtime/lib/private-actions/trello-transport.cjs'\n    at Function._resolveFilename\n  code: 'MODULE_NOT_FOUND',\n  requireStack: []\nNode.js v24.21.0\n" };
  },
}, entry: "export * from './plugins-updates.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
const cx = { notify() {}, sleep: async () => {}, spawn(fn) {
  const task = { done: false, is_done() { return this.done; } };
  jobs.push(Promise.resolve().then(() => fn(cx)).finally(() => { task.done = true; })); return task;
} };
const refresh = async () => { clock += 1000; api.refreshPluginUpdates({}, cx, { force: true }); while (jobs.length) await Promise.all(jobs.splice(0)); };
const row = () => api.pluginUpdateRowState(api.pluginUpdateSnapshot(), { machines: peers });
await refresh();
let snapshot = api.pluginUpdateSnapshot();
assert.equal(snapshot.check.known, false, 'Trello remains unknown, never current or absent');
assert.match(row().description, /^Up to date\. Checked at \d\d:\d\d\. Could not check Trello on This computer; Trello on pc2\.$/);
assert.equal(snapshot.check.usable, true);
assert.equal(snapshot.check.checked, clock);
assert.equal(snapshot.check.error, null);
assert.equal(row().current, true, 'current applies to checked providers only, qualified by the notice');
assert.ok(snapshot.rows.filter(r => r.plugin === 'trello').every(r => !r.known && !r.absent));
assert.ok(reads.findIndex(([p,m]) => p === 'Trello' && m === null) < reads.findIndex(([p,m]) => p === 'Crew' && m === 'pc2'), 'failed local provider cannot prevent peer checks');
mode = 'available'; await refresh();
assert.equal(row().action, 'update');
assert.match(row().description, /^Update available: Crew on This computer; Crew on pc2\. Could not check Trello/);
assert.equal(api.pluginUpdateAvailable(), true);
mode = 'failed'; const lastSuccess = clock; await refresh();
assert.equal(api.pluginUpdateSnapshot().check.usable, false);
assert.equal(api.pluginUpdateSnapshot().check.checked, lastSuccess, 'all failures do not renew successful completion time');
assert.equal(api.pluginUpdateAvailable(), true, 'uncertainty retains confirmed availability');
assert.match(row().description, /Could not check/);
// No pending facts to preserve: nothing checked really is an overall failure.
state[api.PLUGIN_UPDATES_KEY].rows = [];
await refresh();
assert.match(row().description, /^Check failed\. Try again\. Could not check/);
assert.equal(row().current, false);
mode = 'current'; await refresh();
inventoryFailed = true; await refresh();
assert.match(row().description, /^Check failed\. Try again\./);
assert.equal(row().current, false);
console.log('PASS: missing Trello transport exit-1 regression, useful partial checks, named machine/provider notices, continuation, retained pending facts and total/inventory failures');
