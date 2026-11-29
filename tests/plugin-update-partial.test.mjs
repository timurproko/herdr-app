import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { callbackContexts } from './support/callback-context.mjs';

// Real Crew/Trello declarations, callbacks, request admission and aggregate. The
// Trello response reproduces pc2's missing installed transport: Node exit 1 with
// empty stdout, not a made-up successful/absent prerequisite result.
let clock = 1000000, mode = 'current', inventoryFailed = false, trelloMode = 'unknown';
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
  exec: async (_program, args) => {
    assert.equal(args[1], '--probe', 'discovery must not install or read credentials');
    const machine = JSON.parse(args.at(-1));
    reads.push(['Trello', machine]);
    if (machine === 'pc2' && trelloMode !== 'unknown') return { code: 0, stdout: JSON.stringify(trelloMode === 'missing'
      ? { version: 1, ok: true, data: { runtime: 'missing', destination: { id: 'pc2', session: 'fixture', principal: 'a'.repeat(64), home: 'b'.repeat(64) } } }
      : { version: 1, ok: false, error: { code: trelloMode, message: 'This raw host text must not appear.' } }) };
    return { code: 1, stdout: '', stderr: "node:internal/modules/cjs/loader:1424\n  throw err;\nError: Cannot find module 'X:/fixture/.customizations/runtime/lib/private-actions/trello-transport.cjs'\n    at Function._resolveFilename\n  code: 'MODULE_NOT_FOUND',\n  requireStack: []\nNode.js v24.21.0\n" };
  },
}, entry: "export * from './plugins-updates.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
const refresh = async () => {
  clock += 1000;
  contexts.call(cx => api.refreshPluginUpdates({}, cx, { force: true }));
  await contexts.drain();
};
const row = () => api.pluginUpdateRowState(api.pluginUpdateSnapshot(), { machines: peers });
await refresh();
let snapshot = api.pluginUpdateSnapshot();
assert.equal(snapshot.check.known, false, 'Trello remains unknown, never current or absent');
assert.match(row().description, /^Up to date\. Checked at \d\d:\d\d\. Could not check Trello on This computer\. Could not check Trello on pc2\.$/);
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
inventoryFailed = false;
for (const missing of ['missing']) {
  trelloMode = missing; await refresh();
  assert.match(row().description, /Trello is not set up on pc2\./);
  assert.doesNotMatch(row().description, /Could not check Trello on pc2|raw host|Install Trello|MODULE_NOT_FOUND/);
  assert.equal(row().action, 'check');
  assert.equal(api.pluginUpdateSnapshot().rows.find(r => r.plugin === 'trello' && r.machine === 'pc2').problem, 'RUNTIME_MISSING');
}
// An unbound runtime error may be about the desktop payload, not pc2.
for (const failure of ['RUNTIME_MISSING', 'MACHINE_ELEVATED', 'MACHINE_IDENTITY', 'SSH_UNAVAILABLE', 'INTERNAL']) {
  trelloMode = failure; await refresh();
  assert.match(row().description, /Could not check Trello on pc2\./);
  assert.doesNotMatch(row().description, /not set up on pc2|raw host/);
}
console.log('PASS: real provider callbacks, missing transport versus structured runtime absence, quiet failures, continuation and retained pending facts');
