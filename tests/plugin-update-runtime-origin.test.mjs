import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { loadMod } from '../tools/plugin-harness.mjs';

const require = createRequire(import.meta.url);
const { dispatch } = require('../src/services/private-actions/trello-transport.cjs');
const artifacts = path.resolve(process.env.HERDR_TEST_ARTIFACTS || '.artifacts');
fs.mkdirSync(artifacts, { recursive: true });
const scratch = fs.mkdtempSync(path.join(artifacts, 'plugin-runtime-origin-'));
try {
  const runtime = path.join(scratch, 'desktop-runtime'), home = path.join(scratch, 'desktop-home');
  // An incomplete desktop payload fails before the remote runtime is inspected.
  fs.mkdirSync(path.join(runtime, 'lib/trello'), { recursive: true });
  fs.writeFileSync(path.join(runtime, 'lib/trello/cli.cjs'), '// incomplete local payload\n');
  let sshCalls = 0;
  let reply = await dispatch(home, { machine: 'pc2' }, { action: 'runtime.probe' }, () => {}, {
    runtime,
    spawnSync: () => ({ status: 0, stdout: JSON.stringify({ machines: [{ name: 'pc2', id: 'pc2-core', target: 'pc2', session: 'default' }] }) }),
    spawn: () => { sshCalls++; throw Error('SSH must not start for an incomplete local payload'); },
  });
  assert.equal(reply.ok, false);
  assert.equal(reply.error.code, 'RUNTIME_MISSING', 'real transport reports the local staging failure with the shared error code');
  assert.equal(sshCalls, 0, 'this is not evidence about the selected remote runtime');

  const state = {};
  const api = await loadMod({ modules: { 'space-color-state.js': { currentSpaceColor: () => null } }, host: {
    checking: () => false, appHome: () => home,
    machines: () => [{ name: 'pc2', layout: 'ready' }],
    shared: key => state[key], setShared: (key, value) => { state[key] = JSON.parse(JSON.stringify(value)); },
    exec: async () => ({ code: reply.ok ? 0 : 3, stdout: JSON.stringify(reply) }),
  }, entry: "import plugin from './plugins/trello/plugin.js'; export {plugin}; export {runtimeStatus} from './plugins/trello/actions.js'; export * from './plugins-updates.js'; export * from './plugins-operations.js'; export {pluginUpdateRowState} from './plugins-update-model.js';" });
  const pre = api.plugin.prerequisites.find(item => item.id === 'runtime');
  api.recordPluginUpdate('pc2', api.plugin, { ...pre, status: 'missing', update: true, fix: { run() {} } });
  // Exercise the real action ownership code, but submit no real provider write.
  await assert.rejects(api.runPluginFixes(api.plugin, [{ ...pre, fix: { run() {
    throw Object.assign(Error('Lost earlier acknowledgement'), { uncertain: true });
  } } }], { machine: 'pc2', isCurrent: () => true }), /Lost earlier acknowledgement/);
  const row = () => api.pluginUpdateRowState(api.pluginUpdateSnapshot(), { machines: [{ name: 'pc2', layout: 'ready' }] });
  const retained = () => {
    assert.equal(api.pluginUpdateAvailable(), true, 'remote verified pending availability survives an unbound failure');
    assert.equal(api.pluginFixUncertain('pc2', api.plugin, pre), true, 'remote uncertain-write ownership survives an unbound failure');
    assert.equal(row().action, 'update', 'only the earlier verified evidence retains Update');
    assert.match(row().description, /Could not check Trello on pc2\./);
    assert.doesNotMatch(row().description, /not set up on pc2/);
  };
  for (let i = 0; i < 2; i++) {
    const result = await api.runtimeStatus({ machine: 'pc2' });
    assert.equal(result.status, 'error');
    assert.equal(result.update, undefined, 'an unbound error cannot publish authoritative no-update evidence');
    api.recordPluginUpdate('pc2', api.plugin, { ...pre, ...result });
    retained();
  }

  // A malformed success without verified destination evidence is unknown too.
  reply = { version: 1, ok: true, data: { runtime: 'missing' } };
  api.recordPluginUpdate('pc2', api.plugin, { ...pre, ...await api.runtimeStatus({ machine: 'pc2' }) });
  retained();

  // The target-bound probe is the positive absence case. Only it may retire the
  // selected machine's pending evidence and uncertain-write ownership.
  reply = { version: 1, ok: true, data: { runtime: 'missing', destination: {
    id: 'pc2-core', session: 'default', principal: 'a'.repeat(64), home: 'b'.repeat(64),
  } } };
  const missing = await api.runtimeStatus({ machine: 'pc2' });
  assert.equal(missing.status, 'missing');
  assert.equal(missing.update, false);
  api.recordPluginUpdate('pc2', api.plugin, { ...pre, ...missing });
  assert.equal(api.pluginUpdateAvailable(), false);
  assert.equal(api.pluginFixUncertain('pc2', api.plugin, pre), false);
  assert.equal(row().action, 'check');
  assert.match(row().description, /Trello is not set up on pc2\./);
  assert.equal(sshCalls, 0, 'no real SSH or provider write was started');
  console.log('PASS: real transport local payload failure stays unknown; remote pending and uncertain ownership survive until target-bound absence');
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
