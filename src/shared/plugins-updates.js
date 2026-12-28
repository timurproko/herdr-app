import { hc, machines, shared, setShared, checking, notify } from './host.js';
import { PLUGINS, pluginSetting } from './plugins.js';
import { pluginMachineContext, checkPluginUpdate, runPluginFixes, reconcilePluginFix, pluginOperationId, latestPluginUpdateCheck, knownPluginUpdate as knownUpdate, pendingPluginUpdate, pluginWriteInFlight, beginPluginUpdateCheck, protectAbandonedPluginWrites } from './plugins-operations.js';
import { settingsCommands } from './settings-requests.js';
import { completeUpdateCheck } from './update-check-state.js';
import { pluginUpdateRowState } from './plugins-update-model.js';
import { receivesUpdate, updateReceivers, updateSettingsOpen, updateToken } from './update-owner.js';

export const PLUGIN_UPDATES_KEY = 'custom.plugin-updates';
const INTERVAL = 120000, LEASE = 90000, BATCH_LEASE = 360000, OWNER_LEASE = 15000;
const raw = () => shared(PLUGIN_UPDATES_KEY) ?? {};
const expired = (batch, now = Date.now()) => batch?.running &&
  (!(batch.expires > now) || (batch.ownerUntil != null && !(batch.ownerUntil > now)));
function stopped(snapshot, abandoned = false) {
  const { receivers, ...batch } = snapshot.batch;
  return { ...snapshot, batch: { ...batch, running: false, activeRow: null, completed: Date.now(), ...(abandoned ? { abandoned: true } : {}) },
    rows: snapshot.rows?.map(row => row.outcome === 'running' ? { ...row, outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' }
      : ['checking', 'queued'].includes(row.outcome) ? { ...row, outcome: 'failed', failure: 'check', error: 'Not updated.' } : row) };
}
export const pluginUpdateSnapshot = () => {
  let value = raw();
  if (value.scan && !(value.scan.expires > Date.now())) value = { ...value, scan: null,
    check: { ...value.check, known: false, error: 'Check failed. Try again.' } };
  // Projection works even before a new chrome mounts and persists retirement.
  return expired(value.batch) ? stopped(value, true) : value;
};
const providers = () => PLUGINS.flatMap(plugin => (plugin.prerequisites ?? [])
  .filter(pre => pre.updates === true).map(pre => ({ plugin, pre })));
const id = pluginOperationId;
const connected = machine => machine === null || machines().some(m => m.name === machine && m.layout === 'ready');
export const pluginUpdateAvailable = () => (pluginUpdateSnapshot().rows ?? []).some(row => row.pending && connected(row.machine));
const problem = result => result.problem === 'RUNTIME_MISSING' ? 'RUNTIME_MISSING' : null;
const publish = value => setShared(PLUGIN_UPDATES_KEY, value);
const generation = plugin => JSON.stringify((plugin.settings ?? []).filter(def => def.type !== 'machine').map(def => [def.key, pluginSetting(plugin, def.key)]));
const configuration = () => JSON.stringify(providers().map(({ plugin, pre }) => [plugin.id, pre.id, generation(plugin)]));

// The ordinary Plugins page and background discovery publish the same facts.
export function recordPluginUpdate(machine, plugin, result) {
  if (!result.updates || !latestPluginUpdateCheck(machine, plugin, result)) return;
  retireExpired();
  const snapshot = pluginUpdateSnapshot(), key = id(machine, plugin, result);
  const old = snapshot.rows?.find(row => row.id === key);
  if (snapshot.batch?.running && snapshot.batch.targets?.includes(key)) return;
  if (old?.outcome === 'unknown' && pluginWriteInFlight(machine)) return;
  reconcilePluginFix(machine, plugin, result, result);
  const known = knownUpdate(result), pending = known ? pendingPluginUpdate(result) : Boolean(old?.pending);
  const resolved = known && !pending;
  const row = { id: key, machine, plugin: plugin.id, prerequisite: result.id, name: plugin.name,
    pending, known, absent: resolved && result.status === 'missing',
    problem: problem(result),
    ...(old?.outcome && !(old.outcome === 'updated' && pending) && !(resolved && result.status !== 'ready')
      ? { outcome: resolved ? 'updated' : old.outcome, failure: resolved ? null : old.failure,
        error: resolved ? null : old.error } : {}) };
  publish({ ...snapshot, machines: [...new Set([null, ...(snapshot.machines ?? []), machine])],
    rows: [...(snapshot.rows ?? []).filter(row => row.id !== key), row] });
}

// This is the same peer inventory/order used by deploy:all, never alphabetical.
export async function pluginUpdateMachines(context, task, done) {
  const admission = { current: context.isCurrent, done, sleep: ms => task.sleep(ms) };
  const result = await settingsCommands(() => hc(['machine', 'ls', '--json'], admission), {
    ...admission, retry: true, timeout: 17000,
  });
  let list;
  try { list = JSON.parse(result.stdout).machines; } catch {}
  if (result.code !== 0 || !Array.isArray(list) || list.some(m => typeof m?.name !== 'string' || !m.name))
    throw Error('Could not check connected machines.');
  return [null, ...new Set(list.filter(m => m.state === 'connected').map(m => m.name))];
}

export function pluginUpdateRows() {
  const snapshot = pluginUpdateSnapshot(), order = snapshot.machines ?? [null];
  return (snapshot.rows ?? []).filter(row => row.outcome || row.pending && connected(row.machine))
    .sort((a, b) => order.indexOf(a.machine) - order.indexOf(b.machine));
}

export function updatePlugins(owner) {
  if (checking() || owner.pluginUpdatesClosed || owner.pluginFixing) return;
  retireExpired();
  const before = pluginUpdateSnapshot(), now = Date.now();
  if (before.batch?.running || before.scan?.expires > now) return;
  const targets = (before.rows ?? []).filter(row => row.pending && connected(row.machine)).map(row => row.id);
  if (!targets.length) return;
  const receivers = updateReceivers();
  if (!receivers.length) return notify({ title: 'Update could not start', body: 'Workspace controls are not ready. Try again shortly.', level: 'warning' });
  // Reserve before a second Settings event can accept the same offer. These
  // receiver IDs must already exist, so a restarted app can only retire this.
  publish({ ...before, scan: null, batch: { token: updateToken(), running: true, receivers, targets,
    ownerUntil: now + OWNER_LEASE, expires: now + BATCH_LEASE },
    rows: before.rows.map(row => targets.includes(row.id) ? { ...row, outcome: 'queued', failure: null, error: null } : row) });
}

function retire(token, owner = null) {
  const snapshot = raw();
  const batch = snapshot.batch;
  if (batch?.running && batch.token === token && (expired(batch) || (owner && batch.owner === owner))) {
    if (token) protectAbandonedPluginWrites(token);
    publish({ ...stopped(snapshot, true), nextCheck: Date.now() + INTERVAL });
  }
}
function retireExpired() {
  const { batch } = raw();
  if (expired(batch)) retire(batch.token);
}
export function stopPluginUpdates(owner) {
  if (owner.updateReceiver) retire(raw().batch?.token, owner.updateReceiver);
}
export function pluginUpdateNeedsService(owner) {
  const batch = raw().batch;
  return !checking() && Boolean(batch?.running && (expired(batch) || (!batch.owner && receivesUpdate(owner, batch))));
}
// A replacement chrome may mount just before an old witness expires. Arm a
// one-shot even without Settings or further model events, but never renew an
// owner we don't hold. A live owner itself uses the witness below.
export function watchPluginUpdateExpiry(owner, cx) {
  const { batch } = raw();
  if (!owner.updateReceiver || !batch?.running || expired(batch) || batch.owner === owner.updateReceiver ||
      owner.pluginUpdateWatch?.token === batch.token) return;
  const watch = owner.pluginUpdateWatch = { token: batch.token };
  const arm = (batch, cx) => cx.timer.after(Math.max(0, Math.min(batch.ownerUntil ?? Infinity, batch.expires) - Date.now()), cx => {
    if (owner.pluginUpdatesClosed || owner.pluginUpdateWatch !== watch) return;
    const current = raw().batch;
    if (!current?.running || current.token !== watch.token || current.owner === owner.updateReceiver) return;
    if (expired(current)) retire(current.token);
    else arm(current, cx);
  });
  arm(batch, cx);
}
export function servicePluginUpdates(owner, cx) {
  if (!owner.updateReceiver || owner.pluginUpdatesClosed || checking()) return;
  const before = raw(), { batch } = before;
  if (!batch?.running) return;
  if (expired(batch)) return retire(batch.token);
  if (batch.owner || !receivesUpdate(owner, batch)) return;
  const { receivers, ...claim } = batch;
  const { token, targets: targetKeys } = claim;
  const chrome = owner.updateReceiver, rows = before.rows.filter(row => targetKeys.includes(row.id));
  publish({ ...before, batch: { ...claim, owner: chrome, ownerUntil: Date.now() + OWNER_LEASE } });
  let task;
  const done = () => { try { return Boolean(task?.is_done?.()); } catch { return true; } };
  const owns = snapshot => snapshot.batch?.running && snapshot.batch.token === token && snapshot.batch.owner === chrome;
  const current = () => {
    const snapshot = raw();
    return !owner.pluginUpdatesClosed && owner.updateReceiver === chrome && !done() && owns(snapshot) && !expired(snapshot.batch);
  };
  const witness = cx => cx.timer?.after(5000, cx => {
    const snapshot = raw();
    if (!owns(snapshot)) return;
    if (!current()) return retire(token, chrome);
    publish({ ...snapshot, batch: { ...snapshot.batch, ownerUntil: Date.now() + OWNER_LEASE } });
    witness(cx);
  });
  const runBatch = async taskContext => {
    await Promise.resolve();
    const change = (key, values) => {
      if (!current()) return;
      const snapshot = raw();
      const failure = ['failed', 'unknown'].includes(values.outcome);
      const announce = failure && !snapshot.batch.notified && !updateSettingsOpen();
      publish({ ...snapshot, batch: { ...snapshot.batch, expires: Date.now() + BATCH_LEASE,
        ...(announce ? { notified: true } : {}),
        ...('outcome' in values ? { activeRow: ['checking', 'running'].includes(values.outcome) ? key : null } : {}) },
        rows: snapshot.rows.map(row => row.id === key ? { ...row, ...values } : row) });
      if (announce) {
        try { notify({ title: 'herdr-plugins', body: values.outcome === 'unknown' ? 'Update outcome unknown. Check Settings → Updates.'
          : 'An update did not finish. Check Settings → Updates.', level: 'warning' }); } catch {}
      }
      taskContext.notify();
    };
    let targets;
    try {
      if (!current()) return;
      targets = await pluginUpdateMachines({ isCurrent: current }, taskContext, done);
      if (!current()) return;
      publish({ ...pluginUpdateSnapshot(), machines: targets });
      for (const machine of [...targets, ...(before.machines ?? []).filter(name => !targets.includes(name))]) {
        const selected = rows.filter(row => row.machine === machine);
        let failed = false;
        for (const row of selected) {
          if (!current()) return;
          if (pluginWriteInFlight(machine)) {
            failed = true;
            change(row.id, { outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' }); continue;
          }
          if (!targets.includes(machine) || !connected(machine)) {
            change(row.id, { outcome: 'failed', error: 'Machine not connected.' }); continue;
          }
          if (failed) { change(row.id, { outcome: 'failed', error: 'Not updated after this machine failed.' }); continue; }
          const provider = providers().find(({ plugin, pre }) => plugin.id === row.plugin && pre.id === row.prerequisite);
          if (!provider) { change(row.id, { outcome: 'failed', error: 'Update is unavailable.' }); continue; }
          const { plugin, pre } = provider;
          const captured = generation(plugin);
          const context = pluginMachineContext(plugin, { machine, current: () => current() && connected(machine) && generation(plugin) === captured, task: taskContext, done });
          let result, attempted = false;
          const recheck = async () => {
            result = await checkPluginUpdate(plugin, pre, { ...context, session: {} }, taskContext, done, { exclusive: true });
            if (!current()) return;
            if (!attempted) reconcilePluginFix(machine, plugin, pre, result);
            change(row.id, { ...(knownUpdate(result) ? { pending: pendingPluginUpdate(result) } : {}), known: knownUpdate(result),
              problem: problem(result), absent: knownUpdate(result) && result.update === false && result.status === 'missing' });
          };
          try {
            change(row.id, { outcome: 'checking', failure: null });
            await recheck();
            if (!current()) return;
            if (knownUpdate(result) && result.update === false) { change(row.id, { outcome: result.status === 'ready' ? 'updated' : null, error: null }); continue; }
            if (!pendingPluginUpdate(result)) throw Error('Could not verify the pending update.');
            await runPluginFixes(plugin, [result], context, {
              batch: token, onItem: () => { attempted = true; change(row.id, { outcome: 'running' }); }, recheck,
            });
            if (!current()) return;
            const verified = knownUpdate(result) && result.update === false && result.status === 'ready';
            failed = !verified;
            change(row.id, verified ? { outcome: 'updated', error: null }
              : { outcome: 'failed', failure: 'update', error: 'Could not verify the update.' });
          } catch (error) {
            failed = true;
            change(row.id, { outcome: error.uncertain ? 'unknown' : 'failed',
              failure: error.uncertain ? 'unknown' : attempted ? 'update' : 'check',
              error: error.uncertain ? 'Update outcome unknown.' : attempted ? 'Could not update.' : 'Could not check.' });
          } finally {
            // Ordinary Plugins checks cannot supersede a batch preflight, or
            // publish a result that started before this row finished.
            if (current()) beginPluginUpdateCheck(machine, plugin, pre);
          }
        }
      }
    } catch (error) {
      for (const row of rows) change(row.id, { outcome: 'failed', failure: 'check', error: 'Could not check connected machines.' });
    } finally {
      if (current()) {
        const snapshot = stopped(raw());
        const successful = rows.every(target => {
          const row = snapshot.rows.find(row => row.id === target.id);
          return row && !row.pending && !row.error && !['running', 'checking', 'queued', 'failed', 'unknown'].includes(row.outcome);
        });
        const checked = successful && targets && targets.every(machine => providers().every(({ plugin, pre }) =>
          snapshot.rows.some(row => row.id === id(machine, plugin, pre) && row.known && !row.pending && !row.error)))
          && !snapshot.rows.some(row => row.pending && connected(row.machine));
        publish({ ...snapshot, nextCheck: Date.now() + INTERVAL,
          ...(checked ? { error: null, check: { ...snapshot.check, completed: Date.now(), checked: Date.now(), known: true, machines: targets, error: null } } : {}) });
        taskContext.notify();
      } else retire(token, chrome);
    }
  };
  try { task = cx.spawn(runBatch); } catch { retire(token, chrome); return; }
  witness(cx);
}

export function refreshPluginUpdates(owner, cx, { force = false } = {}) {
  if (checking() || owner.pluginUpdatesClosed) return;
  retireExpired();
  const before = pluginUpdateSnapshot(), now = Date.now();
  const captured = configuration();
  if (before.batch?.running || (before.scan?.expires > now && before.scan.configuration === captured) || (!force && before.nextCheck > now)) return;
  const feedback = owner.pluginUpdateAsked;
  const token = `${now}-${Math.random()}`, scan = { token, configuration: captured, expires: now + LEASE };
  publish({ ...before, scan, check: { ...before.check, attempted: now } });
  let task;
  task = cx.spawn(async taskContext => {
    // Native spawn may begin inline; no IO/publication on a render stack.
    await Promise.resolve();
    const done = () => Boolean(task?.is_done?.());
    const current = () => !owner.pluginUpdatesClosed && !done() && pluginUpdateSnapshot().scan?.token === token && configuration() === captured;
    const context = { isCurrent: current };
    let known = true, usable = 0;
    try {
      const targets = await pluginUpdateMachines(context, taskContext, done);
      if (!current()) return;
      const kept = (pluginUpdateSnapshot().rows ?? []).filter(row => targets.includes(row.machine));
      publish({ ...pluginUpdateSnapshot(), rows: kept, machines: targets });
      for (const machine of targets) for (const { plugin, pre } of providers()) {
        if (!current()) return;
        publish({ ...pluginUpdateSnapshot(), scan: { token, configuration: captured, expires: Date.now() + LEASE } });
        let result;
        try {
          result = await checkPluginUpdate(plugin, pre, pluginMachineContext(plugin, {
            machine, current, task: taskContext, done,
          }), taskContext, done);
        } catch (error) {
          if (!current() || error.obsolete) return;
          result = { ...pre, status: 'error', fix: null };
        }
        if (!current()) return;
        const verified = knownUpdate(result);
        known &&= verified;
        if (verified) usable++;
        recordPluginUpdate(machine, plugin, result);
      }
      if (current()) {
        const snapshot = pluginUpdateSnapshot(), completed = Date.now();
        publish({ ...snapshot, error: null, nextCheck: completed + INTERVAL,
          check: { ...snapshot.check, completed, known, usable: usable > 0, machines: targets,
            ...(usable ? { checked: completed } : {}), error: usable ? null : 'Check failed. Try again.' } });
      }
    } catch (error) {
      if (current()) {
        const snapshot = pluginUpdateSnapshot();
        publish({ ...snapshot, error: 'Could not check connected machines.', nextCheck: Date.now() + INTERVAL,
          check: { ...snapshot.check, completed: Date.now(), known: false, usable: false, error: 'Could not check connected machines.' } });
      }
    } finally {
      const accepted = current();
      if (accepted) publish({ ...pluginUpdateSnapshot(), scan: null });
      completeUpdateCheck(owner, 'pluginUpdateAsked', feedback, accepted && pluginUpdateRowState(pluginUpdateSnapshot(), { machines: machines() }).current);
      if (accepted) taskContext.notify();
    }
  });
}
