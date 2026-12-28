import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import vm from 'node:vm';
import { loadMod } from '../tools/plugin-harness.mjs';
import { createExecAdmission } from '../src/integration/herdr/exec-admission.js';

const PEER = 'fixture-peer';
const gate = () => { let open; const promise = new Promise(resolve => { open = resolve; }); return { promise, open }; };
const obsolete = () => Object.assign(Error('Obsolete request.'), { obsolete: true });
async function until(predicate, message) {
  for (let i = 0; i < 300 && !predicate(); i++) await Promise.resolve();
  assert.ok(predicate(), message);
}

// Real Crew declaration and native admission, independent windows, one fake
// app store. No external process, native UI, machine, or updater is launched.
async function fixture() {
  let now = 1000000, appStarted = 3n, localRefusal = null, holdProbe = null, holdWrite = null, holdReceipt = null, holdIdentity = null;
  const values = {}, notices = [], submissions = [], receipts = [], verified = new Set();
  const b64 = text => Buffer.from(text).toString('base64');
  const result = text => ({ code: 0, stdout: JSON.stringify({ code: 0, stdout: b64(text), stderr: '' }) });
  const admission = createExecAdmission({ read: key => values[key], write: (key, value) => { values[key] = value; }, now: () => now, sleep: async () => {} });
  const native = async args => {
    if (args[0] === 'machine') return { code: 0, stdout: JSON.stringify({ machines: [{ name: PEER, state: 'connected' }] }) };
    if (args[0] === 'ls') return { code: 0, stdout: '{"terminals":[]}' };
    const machine = args.includes('--on') ? args[args.indexOf('--on') + 1] : null, script = args.at(-1);
    if (script.includes('merge --ff-only')) {
      submissions.push(machine);
      if (holdWrite && machine === null) await holdWrite.promise;
      if (localRefusal && machine === null) return { code: 1, stdout: localRefusal === 'capacity'
        ? '{"error":{"kind":"unavailable","message":"16 execs are running already"}}'
        : '{"error":{"kind":"spawn_failed","message":"No PowerShell in fixture"}}' };
      verified.add(machine);
      return result('updated');
    }
    if (script.includes('herdr-plugins-update.receipt')) {
      receipts.push(machine);
      if (holdReceipt) { await holdReceipt.promise; return result(''); }
      return new Promise(() => {}); // No receipt can exist for the refused command.
    }
    if (script === '$env:PROCESSOR_ARCHITECTURE') return result('AMD64');
    assert.ok(script.includes("'revision='"));
    if (holdProbe && machine === null && submissions.includes(null)) {
      holdProbe.started = true;
      await holdProbe.promise;
    }
    return result(`tool=/fixture/crew/core/bin\nversion=0.12.1\nrevision=6c415ab3d68c\nlatest=${verified.has(machine) ? '6c415ab3d68c' : '111111111111'}`);
  };
  const host = { checking: () => false, appHome: () => '/fixture', machines: () => [{ name: PEER, layout: 'ready' }],
    shared: key => values[key], setShared: (key, value) => { values[key] = structuredClone(value); }, notify: notice => notices.push(notice),
    hc: (args, options = {}) => admission(native, [...args], { read: args[0] !== 'exec', ...options }),
    exec: async (command, args, options) => {
      assert.equal(command, 'node'); assert.equal(args[0], '-e');
      assert.match(args[1], /herdr-app\.sock/);
      assert.equal(options.read, true); assert.equal(options.on, null);
      if (holdIdentity) await holdIdentity.promise;
      let stdout = '';
      vm.runInNewContext(args[1], { process: { argv: ['node', args[2]], stdout: { write: text => { stdout += text; } } }, require(name) {
        if (name === 'node:path') return path.posix;
        assert.equal(name, 'node:fs');
        return { lstatSync(file) {
          assert.equal(file, '/fixture/herdr-app.sock');
          return { dev: 1n, ino: 2n, birthtimeNs: appStarted, isSymbolicLink: () => false };
        } };
      } });
      return { code: 0, stdout };
    },
  };
  class Clock extends Date { static now() { return now; } }
  async function mount() {
    const api = await loadMod({ mod: 'custom-workspace-chrome', globals: { Date: Clock }, host,
      entry: "export * from './plugins-updates.js'; export * from './update-owner.js';" });
    const owner = {}, timers = [], tasks = [];
    const cx = { notify() {}, timer: { after(ms, callback) { timers.push({ at: now + ms, callback }); } },
      sleep: () => new Promise(() => {}),
      spawn(fn) {
        const task = { done: false, is_done: () => task.done };
        tasks.push(task);
        task.promise = Promise.resolve().then(() => fn(cx)).finally(() => { task.done = true; });
        return task;
      },
    };
    api.mountUpdateReceiver(owner, cx);
    return { api, owner, cx, tasks, fireDue() {
      for (const timer of timers.splice(0)) {
        if (timer.at <= now) timer.callback(cx); else timers.push(timer);
      }
    }, close() {
      owner.pluginUpdatesClosed = true;
      api.stopPluginUpdates(owner);
      api.unmountUpdateReceiver(owner);
      for (const task of tasks) task.done = true;
    } };
  }
  const first = await mount(), settings = {};
  first.api.witnessUpdateSettings(settings);
  first.api.refreshPluginUpdates(settings, first.cx, { force: true });
  await until(() => first.api.pluginUpdateSnapshot().check?.known, 'fake inventory and preflight identify pending targets');
  const batch = () => values[first.api.PLUGIN_UPDATES_KEY].batch;
  const row = () => values[first.api.PLUGIN_UPDATES_KEY].rows.find(item => item.machine === null);
  return { first, settings, mount, notices, submissions, receipts, batch, row,
    rejectBeforeVerification(kind = 'capacity') { localRefusal = kind; holdProbe = gate(); return holdProbe; },
    holdWrite() { return holdWrite = gate(); },
    holdReceipt() { return holdReceipt = gate(); },
    holdIdentity() { return holdIdentity = gate(); },
    start() { first.api.updatePlugins(settings); first.api.servicePluginUpdates(first.owner, first.cx); },
    dismiss() { first.api.closeUpdateSettings(settings); },
    expire() { now = batch().ownerUntil; },
    restart() { appStarted++; for (const task of first.tasks) task.done = true; },
  };
}

for (const kind of ['capacity', 'spawn_failed']) test(`${kind} refusal is known before verification and survives closing the claiming window`, async () => {
  const f = await fixture(), second = await f.mount(), probe = f.rejectBeforeVerification(kind);
  f.start();
  await until(() => probe.started, 'real Crew refusal has reached a held verification probe');
  f.dismiss(); f.first.close();
  second.api.servicePluginUpdates(second.owner, second.cx);
  await until(() => f.submissions.includes(PEER) || f.receipts.length, 'survivor handles the first target');
  assert.deepEqual(f.receipts, [], 'a proven refusal must not wait for a receipt');
  assert.deepEqual(f.submissions, [null, PEER], 'handoff advances to the peer without a second local submission');
  assert.equal(f.row().outcome, 'failed');
  assert.equal(f.row().error, 'Could not update.');
  assert.equal(f.row().sent, null);
  probe.open();
  await until(() => !f.batch().running, 'surviving window records the final result');
  second.close();
});

test('handoff before a delivered refusal does not replay the write or override the known result', async () => {
  const f = await fixture(), second = await f.mount(), native = f.holdWrite(), receipt = f.holdReceipt();
  f.rejectBeforeVerification();
  f.start(); await until(() => f.submissions.includes(null), 'native refusal has not arrived yet');
  f.dismiss(); f.first.close();
  second.api.servicePluginUpdates(second.owner, second.cx);
  await until(() => f.receipts.length === 1, 'with no reply yet, successor observes rather than replaying');
  native.open();
  await until(() => f.row().outcome === 'failed', 'late refusal is attributable to the same submitted action');
  receipt.open();
  await until(() => !f.batch().running, 'surviving window records the known result');
  assert.deepEqual(f.receipts, [null]);
  assert.deepEqual(f.submissions, [null, PEER]);
  assert.equal(f.row().error, 'Could not update.');
  assert.equal(f.notices.length, 1);
  second.close();
});

for (const order of ['observer-first', 'owner-first', 'observer-mounted-after-expiry']) test(`late same-app window and owner retire once: ${order}`, async () => {
  const f = await fixture(), write = f.holdWrite();
  f.start();
  await until(() => f.submissions.includes(null), 'real updater is dispatched');
  f.dismiss();
  const afterExpiry = order === 'observer-mounted-after-expiry';
  if (afterExpiry) f.expire();
  const identity = f.holdIdentity();
  const second = await f.mount();
  second.api.watchPluginUpdateExpiry(second.owner, second.cx);
  if (!afterExpiry) f.expire();
  const windows = order === 'owner-first' ? [f.first, second] : [second, f.first];
  if (afterExpiry) second.api.servicePluginUpdates(second.owner, second.cx);
  else windows[0].fireDue();
  if (windows[0] === second) assert.equal(f.batch().running, true, 'an unverified observer cannot consume expiry');
  identity.open();
  await until(() => !f.batch().running, 'first window retires the expired batch');
  assert.equal(f.notices.length, 1, 'retirement and the one live-app notice are inseparable');
  windows[1].fireDue();
  second.api.servicePluginUpdates(second.owner, second.cx);
  assert.equal(f.notices.length, 1);
  assert.match(f.notices[0].body, /^Update outcome unknown/);
  write.open();
  await until(() => f.first.tasks.every(task => task.done), 'late write cannot resume the batch');
  assert.deepEqual(f.submissions, [null]);
  f.first.close(); second.close();
});

test('restart retires the old batch without replaying its notice', async () => {
  const f = await fixture(), write = f.holdWrite();
  f.start(); await until(() => f.submissions.includes(null), 'old app dispatched the updater');
  f.dismiss(); f.restart();
  const restarted = await f.mount();
  f.expire();
  restarted.api.servicePluginUpdates(restarted.owner, restarted.cx);
  await until(() => !f.batch().running, 'restarted app retires the old batch');
  assert.deepEqual(f.notices, []);
  assert.equal(f.row().outcome, 'unknown');
  write.open(); restarted.close();
});
