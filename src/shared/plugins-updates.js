import { hc, machines, shared, setShared, checking, notify } from './host.js';
import { PLUGINS, pluginSetting } from './plugins.js';
import { pluginMachineContext, checkPluginUpdate, runPluginFixes, reconcilePluginFix, pluginOperationId, latestPluginUpdateCheck, knownPluginUpdate as knownUpdate, pendingPluginUpdate, pluginWriteInFlight, beginPluginUpdateCheck, retirePluginWrites, settlePluginWrite } from './plugins-operations.js';
import { settingsCommands } from './settings-requests.js';
import { completeUpdateCheck } from './update-check-state.js';
import { pluginUpdateRowState } from './plugins-update-model.js';
import { identifyUpdateApp, receivesUpdate, updateReceivers, updateSettingsOpen, updateToken } from './update-owner.js';

export const PLUGIN_UPDATES_KEY = 'custom.plugin-updates';
const INTERVAL = 120000, LEASE = 90000, BATCH_LEASE = 360000, OWNER_LEASE = 15000, RECEIPT_LIMIT = 320000;
const raw = () => shared(PLUGIN_UPDATES_KEY) ?? {};
const expired = (batch, now = Date.now()) => batch?.running &&
  (!(batch.expires > now) || (batch.ownerUntil != null && !(batch.ownerUntil > now)));
function stopped(snapshot, abandoned = false) {
  const { receivers, appStamp, ...batch } = snapshot.batch;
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
export const pluginUpdateAvailable = (snapshot = pluginUpdateSnapshot()) => (snapshot.rows ?? []).some(row => row.pending && connected(row.machine));
export const pluginUpdateRunning = (snapshot = pluginUpdateSnapshot()) => Boolean(snapshot.batch?.running);
export const pluginUpdateActive = snapshot => Boolean(pluginUpdateRunning(snapshot) ||
  (snapshot.scan?.checkOwner && updateSettingsOpen(snapshot.scan.checkOwner)));
const problem = result => result.problem === 'RUNTIME_MISSING' ? 'RUNTIME_MISSING' : null;
const publish = value => setShared(PLUGIN_UPDATES_KEY, value);
const generation = plugin => JSON.stringify((plugin.settings ?? []).filter(def => def.type !== 'machine').map(def => [def.key, pluginSetting(plugin, def.key)]));
const configuration = () => JSON.stringify(providers().map(({ plugin, pre }) => [plugin.id, pre.id, generation(plugin)]));

// The ordinary Plugins page and background discovery publish the same facts.
export function recordPluginUpdate(machine, plugin, result) {
  if (!result.updates || !latestPluginUpdateCheck(machine, plugin, result)) return;
  if (!retireExpired()) return;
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
  if (!retireExpired(owner)) return;
  const before = pluginUpdateSnapshot(), now = Date.now();
  if (before.batch?.running || before.scan?.expires > now) return;
  const targets = (before.rows ?? []).filter(row => row.pending && connected(row.machine)).map(row => row.id);
  if (!targets.length) return;
  const receivers = updateReceivers();
  if (!receivers.length) return notify({ title: 'Update could not start', body: 'Workspace controls are not ready. Try again shortly.', level: 'warning' });
  // Reserve before a second Settings event can accept the same offer. These
  // receiver IDs must already exist, so a restarted app can only retire this.
  publish({ ...before, scan: null, batch: { token: updateToken(), running: true, receivers, targets, appStamp: null,
    ownerUntil: now + OWNER_LEASE, expires: now + BATCH_LEASE },
    rows: before.rows.map(row => targets.includes(row.id) ? { ...row, outcome: 'queued', failure: null, error: null } : row) });
}

function publishResult(snapshot, failure = null) {
  const announce = failure && !snapshot.batch.notified && !updateSettingsOpen();
  publish(announce ? { ...snapshot, batch: { ...snapshot.batch, notified: true } } : snapshot);
  if (!announce) return;
  try { notify({ title: 'herdr-plugins', body: failure === 'unknown' ? 'Update outcome unknown. Check Settings → Updates.'
    : 'An update did not finish. Check Settings → Updates.', level: 'warning' }); } catch {}
}
function retire(token, owner = null, force = false, quiet = false) {
  const snapshot = raw(), { batch } = snapshot;
  if (!batch?.running || batch.token !== token || !(expired(batch) || (force && batch.owner === owner?.updateReceiver))) return true;
  const stamp = owner?.updateAppStamp;
  const sameApp = receivesUpdate(owner, batch) || Boolean(stamp && stamp === batch.appStamp);
  const restarted = batch.appStamp && stamp && stamp !== batch.appStamp;
  // A monitor that hasn't identified its app must not consume the live app's
  // notice. Read-only UI can already project expiry, but publication waits
  // for a same-app or restart witness (unless Settings is showing the result).
  if (Object.hasOwn(batch, 'appStamp') && !sameApp && !restarted && !quiet && !updateSettingsOpen()) return false;
  if (token) retirePluginWrites(token, true);
  const interrupted = snapshot.rows?.filter(row => ['queued', 'checking', 'running'].includes(row.outcome)) ?? [];
  const failed = !quiet && sameApp && interrupted.length ?
    (interrupted.some(row => row.outcome === 'running') ? 'unknown' : 'failed') : null;
  publishResult({ ...stopped(snapshot, true), nextCheck: Date.now() + INTERVAL }, failed);
  return true;
}
function retireExpired(owner) {
  const { batch } = raw();
  return !expired(batch) || retire(batch.token, owner);
}
function retireObserved(token, owner, cx) {
  if (retire(token, owner) || owner.pluginExpiryProbe === token) return;
  owner.pluginExpiryProbe = token;
  cx.spawn(async () => {
    await identifyUpdateApp(owner);
    if (!owner.pluginUpdatesClosed) retire(token, owner);
  });
}
export function stopPluginUpdates(owner) {
  const snapshot = raw(), { batch } = snapshot, receiver = owner.updateReceiver;
  if (!receiver || !batch?.running || batch.owner !== receiver) return;
  const receivers = updateReceivers().filter(id => id !== receiver);
  if (expired(batch)) return retire(batch.token, owner, false, !receivers.length);
  if (!receivers.length) return retire(batch.token, owner, true, true);
  // A normal window close hands the existing run to another mounted chrome.
  // It can repeat reads, but a submitted row is a receipt wait, never a write.
  retirePluginWrites(batch.token, false);
  publish({ ...snapshot, batch: { ...batch, owner: null, receivers } });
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
  const arm = (batch, cx) => cx.timer.after(Math.min(5000, Math.max(0,
    Math.min(batch.ownerUntil ?? Infinity, batch.expires) - Date.now())), cx => {
    if (owner.pluginUpdatesClosed || owner.pluginUpdateWatch !== watch) return;
    const current = raw().batch;
    if (!current?.running || current.token !== watch.token || current.owner === owner.updateReceiver) return;
    if (expired(current)) retireObserved(current.token, owner, cx);
    else if (!current.owner && receivesUpdate(owner, current)) servicePluginUpdates(owner, cx);
    else arm(current, cx);
  });
  arm(batch, cx);
}
export function servicePluginUpdates(owner, cx) {
  if (!owner.updateReceiver || owner.pluginUpdatesClosed || checking()) return;
  const before = raw(), { batch } = before;
  if (!batch?.running) return;
  if (expired(batch)) return retireObserved(batch.token, owner, cx);
  if (batch.owner || !receivesUpdate(owner, batch)) return;
  const { token, targets: targetKeys } = batch;
  const chrome = owner.updateReceiver, rows = before.rows.filter(row => targetKeys.includes(row.id));
  publish({ ...before, batch: { ...batch, owner: chrome, ownerUntil: Date.now() + OWNER_LEASE } });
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
    if (!current()) return retire(token, owner, !expired(snapshot.batch));
    publish({ ...snapshot, batch: { ...snapshot.batch, ownerUntil: Date.now() + OWNER_LEASE } });
    witness(cx);
  });
  const runBatch = async taskContext => {
    await Promise.resolve();
    const change = (key, values, refusedToken = null) => {
      const owned = current(), snapshot = raw();
      // A transport refusal may still reach the previous window's callback.
      // Only that exact, still-live submitted row may accept its proof.
      if (!owned && (!refusedToken || !snapshot.batch?.running || snapshot.batch.token !== token || expired(snapshot.batch) ||
          !snapshot.rows.some(row => row.id === key && row.outcome === 'running' && row.sent?.token === refusedToken))) return false;
      publishResult({ ...snapshot, batch: { ...snapshot.batch, expires: Date.now() + BATCH_LEASE,
        ...('outcome' in values ? { activeRow: ['checking', 'running'].includes(values.outcome) ? key : null } : {}) },
        rows: snapshot.rows.map(row => row.id === key ? { ...row, ...values } : row) },
      ['failed', 'unknown'].includes(values.outcome) ? values.outcome : null);
      if (owned) taskContext.notify();
      return true;
    };
    let targets;
    try {
      if (!current()) return;
      if (!batch.appStamp) {
        const appStamp = await identifyUpdateApp(owner);
        if (!current()) return;
        if (appStamp) {
          const snapshot = raw();
          publish({ ...snapshot, batch: { ...snapshot.batch, appStamp } });
        }
      }
      targets = await pluginUpdateMachines({ isCurrent: current }, taskContext, done);
      if (!current()) return;
      publish({ ...pluginUpdateSnapshot(), machines: targets });
      for (const machine of [...targets, ...(before.machines ?? []).filter(name => !targets.includes(name))]) {
        const selected = rows.filter(row => row.machine === machine);
        let failed = selected.some(row => ['failed', 'unknown'].includes(row.outcome));
        for (const row of selected.filter(row => ['queued', 'checking', 'running'].includes(row.outcome))) {
          if (!current()) return;
          if (row.outcome !== 'running' && pluginWriteInFlight(machine)) {
            failed = true;
            change(row.id, { outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' }); continue;
          }
          if (!targets.includes(machine) || !connected(machine)) {
            change(row.id, row.outcome === 'running' ? { outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' }
              : { outcome: 'failed', error: 'Machine not connected.' }); continue;
          }
          if (failed) { change(row.id, { outcome: 'failed', error: 'Not updated after this machine failed.' }); continue; }
          const provider = providers().find(({ plugin, pre }) => plugin.id === row.plugin && pre.id === row.prerequisite);
          if (!provider) {
            change(row.id, row.outcome === 'running' ? { outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' }
              : { outcome: 'failed', error: 'Update is unavailable.' }); continue;
          }
          const { plugin, pre } = provider;
          const captured = generation(plugin);
          const context = pluginMachineContext(plugin, { machine, current: () => current() && connected(machine) && generation(plugin) === captured, task: taskContext, done });
          let result, attempted = row.outcome === 'running', refused = false;
          const recheck = async () => {
            result = await checkPluginUpdate(plugin, pre, { ...context, session: {} }, taskContext, done, { exclusive: true });
            if (!current()) return;
            if (!attempted) reconcilePluginFix(machine, plugin, pre, result);
            change(row.id, { ...(knownUpdate(result) ? { pending: pendingPluginUpdate(result) } : {}), known: knownUpdate(result),
              problem: problem(result), absent: knownUpdate(result) && result.update === false && result.status === 'missing' });
          };
          try {
            if (attempted) {
              // The old window's native exec can finish, but its JS promise
              // cannot resume there. Only the matching target receipt settles it.
              const receipt = await observeReceipt(pre, context, taskContext, row);
              if (!current()) return;
              if (receipt === 'refused') { failed = true; continue; }
              settlePluginWrite(machine, plugin, pre, row.sent.token);
              await recheck();
              if (receipt !== 0) throw Error('Updater reported failure.');
            } else {
              change(row.id, { outcome: 'checking', failure: null });
              await recheck();
              if (!current()) return;
              if (knownUpdate(result) && result.update === false) { change(row.id, { outcome: result.status === 'ready' ? 'updated' : null, error: null }); continue; }
              if (!pendingPluginUpdate(result)) throw Error('Could not verify the pending update.');
              await runPluginFixes(plugin, [result], context, {
                batch: token, onDispatch: (_item, writeToken, receipt) => {
                  attempted = true;
                  if (!change(row.id, { outcome: 'running', sent: receipt ? { token: writeToken, deadline: Date.now() + RECEIPT_LIMIT } : null })) {
                    throw Object.assign(Error('Update request expired.'), { obsolete: true, notStarted: true });
                  }
                }, onNotStarted: (_item, writeToken) => {
                  refused = true;
                  change(row.id, { outcome: 'failed', failure: 'update', error: 'Could not update.', sent: null }, writeToken);
                }, recheck,
              });
            }
            if (!current()) return;
            const verified = knownUpdate(result) && result.update === false && result.status === 'ready';
            failed = !verified;
            change(row.id, verified ? { outcome: 'updated', error: null }
              : { outcome: 'failed', failure: 'update', error: 'Could not verify the update.' });
          } catch (error) {
            failed = true;
            if (!refused) change(row.id, { outcome: error.uncertain ? 'unknown' : 'failed',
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
      for (const row of rows) {
        if (row.outcome === 'running') change(row.id, { outcome: 'unknown', failure: 'unknown', error: 'Update outcome unknown.' });
        else if (['queued', 'checking'].includes(row.outcome)) change(row.id, { outcome: 'failed', failure: 'check', error: 'Could not check connected machines.' });
      }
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
      } else if (owns(raw())) retire(token, owner);
    }
  };
  try { task = cx.spawn(runBatch); } catch { retire(token, owner, true); return; }
  witness(cx);
}

async function observeReceipt(pre, context, task, { id, sent }) {
  const refused = () => raw().rows?.some(row => row.id === id && row.outcome === 'failed' && !row.sent);
  if (sent && typeof pre.updateReceipt === 'function') {
    while (context.isCurrent() && Date.now() < sent.deadline) {
      if (refused()) return 'refused';
      try {
        const code = await pre.updateReceipt(context, sent.token);
        if (Number.isInteger(code)) return code;
      } catch (error) { if (error?.obsolete) break; }
      if (refused()) return 'refused';
      if (context.isCurrent()) await task.sleep(1000);
    }
  }
  throw Object.assign(Error('Missing update receipt.'), { uncertain: true });
}

export function refreshPluginUpdates(owner, cx, { force = false } = {}) {
  if (checking() || owner.pluginUpdatesClosed) return;
  if (!retireExpired(owner)) return;
  const before = pluginUpdateSnapshot(), now = Date.now();
  const captured = configuration();
  if (before.batch?.running || (before.scan?.expires > now && before.scan.configuration === captured) || (!force && before.nextCheck > now)) return;
  const feedback = owner.pluginUpdateAsked;
  const token = `${now}-${Math.random()}`, scan = { token, configuration: captured, expires: now + LEASE,
    ...(force && owner.updateSettingsId ? { checkOwner: owner.updateSettingsId } : {}) };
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
        publish({ ...pluginUpdateSnapshot(), scan: { ...scan, expires: Date.now() + LEASE } });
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
