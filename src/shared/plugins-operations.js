// Captured machine contexts and admission shared by Settings plugin entrypoints.
import { pluginContext, pluginEnabled, checkPlugin } from './plugins.js';
import { settingsCommands, settingsGroups } from './settings-requests.js';
import { shared, setShared } from './host.js';

export function pluginMachineContext(plugin, { machine = null, current = () => true, task, done, session = {}, captureMachine = true } = {}) {
  const base = pluginContext(plugin);
  return { ...base, machine, session, isCurrent: current, enabled: () => pluginEnabled(plugin),
    // A read/action target must never be selected by changing portable settings.
    setting: key => captureMachine && plugin.settings?.some(def => def.key === key && def.type === 'machine') ? machine : base.setting(key),
    ...(task ? { request: (work, options = {}) => settingsCommands(work, {
      retry: true, ...options, current, done, sleep: ms => task.sleep(ms),
    }) } : {}),
  };
}

const OPERATIONS = 'custom.plugin-update-actions';
export const pluginOperationId = (machine, plugin, pre) => JSON.stringify([machine, plugin.id, pre.id]);
const operation = key => shared(OPERATIONS)?.[key];
// A missing batch receipt is not a stopped process. This fence does not
// expire with UI ownership (or with exec accounting); only a definite receipt
// clears it. A version probe can observe a changed checkout before exit.
export const pluginWriteInFlight = machine => Object.values(shared(OPERATIONS) ?? {})
  .some(entry => entry?.batch && entry.machine === machine && ['running', 'abandoned'].includes(entry.state));
export function retirePluginWrites(batch, abandoned) {
  const all = { ...shared(OPERATIONS) };
  let changed = false;
  for (const [key, entry] of Object.entries(all)) {
    if (entry?.batch !== batch) continue;
    // Invalidate only preparations that never crossed native admission. An
    // old callback cannot dispatch without the live owner and this token.
    if (entry.state === 'preparing') { delete all[key]; changed = true; }
    else if (abandoned && entry.state === 'unknown') {
      all[key] = { ...entry, state: 'abandoned' }; changed = true;
    }
  }
  if (changed) setShared(OPERATIONS, all);
}
export function settlePluginWrite(machine, plugin, pre, token) {
  const key = pluginOperationId(machine, plugin, pre);
  if (operation(key)?.token !== token) return;
  const all = { ...shared(OPERATIONS) }; delete all[key]; setShared(OPERATIONS, all);
}
// Errors, malformed results and install-only callbacks never establish update
// availability or clear uncertain-write ownership. Both Settings entrypoints use
// this predicate for authoritative current/absent/pending transitions.
export const knownPluginUpdate = result => ['ready', 'missing', 'recommended'].includes(result.status) &&
  (result.update === false || (result.update === true && result.problem !== 'RUNTIME_MISSING' && typeof result.fix?.run === 'function'));
export const pendingPluginUpdate = result => knownPluginUpdate(result) && result.update === true;
export function pluginFixUncertain(machine, plugin, pre) {
  const state = operation(pluginOperationId(machine, plugin, pre));
  return Boolean(state && (state.state === 'unknown' || state.expires <= Date.now()));
}
export function reconcilePluginFix(machine, plugin, pre, result) {
  const key = pluginOperationId(machine, plugin, pre);
  if (!pluginWriteInFlight(machine) && knownPluginUpdate(result) && result.update === false && pluginFixUncertain(machine, plugin, pre)) {
    const all = { ...shared(OPERATIONS) }; delete all[key]; setShared(OPERATIONS, all);
  }
}

// Both Settings entrypoints invoke this executor, never a copied install command.
// Uncertain submitted writes remain guarded across view/module replacement.
export async function runPluginFixes(plugin, items, context, { confirmed = false, onItem = () => {}, onDispatch = () => {}, onNotStarted = () => {}, recheck = () => {}, batch = null } = {}) {
  try {
    for (const item of items) {
      if (!context.isCurrent()) throw Object.assign(Error('Obsolete Settings request.'), { obsolete: true });
      if ((item.fix?.requiresEnabled || item.fix?.confirm) && !pluginEnabled(plugin)) throw Error('Plugin is turned off.');
      if (item.fix?.confirm && !confirmed) throw Error('This action needs confirmation in Plugins.');
      if (typeof item.fix?.run !== 'function') throw Error('Update is unavailable.');
      const key = pluginOperationId(context.machine, plugin, item), previous = item.updates && operation(key);
      if (pluginWriteInFlight(context.machine)) throw Object.assign(Error('An update may still be running on this machine.'), { uncertain: true });
      if (previous) throw Error(previous.state === 'running' && previous.expires > Date.now()
        ? 'An update is already running on this machine.' : 'Previous update outcome unknown. Check this machine before retrying.');
      const token = `${Date.now()}-${Math.random()}`;
      const receipt = batch && typeof item.updateReceipt === 'function';
      const save = state => setShared(OPERATIONS, { ...shared(OPERATIONS), [key]: { token, state, expires: Date.now() + 360000,
        ...(batch ? { batch, machine: context.machine } : {}) } });
      if (item.updates) save(receipt ? 'preparing' : 'running');
      let dispatched = false;
      const requireCurrent = () => {
        if (!context.isCurrent() || (item.updates && operation(key)?.token !== token)) {
          throw Object.assign(Error('Obsolete Settings request.'), { obsolete: true });
        }
      };
      const dispatch = () => {
        requireCurrent();
        if (dispatched) throw Error('Duplicate plugin write dispatch.');
        dispatched = true;
        if (receipt) save('running');
        onDispatch(item, token, Boolean(receipt));
      };
      try {
        onItem(item);
        requireCurrent();
        if (!receipt) dispatch(); // Providers without a dispatch witness stay conservative.
        await item.fix.run(receipt ? { ...context, batchWrite: { token, dispatch } } : context);
        if (item.updates) settlePluginWrite(context.machine, plugin, item, token);
      } catch (cause) {
        const error = cause && typeof cause === 'object' ? cause : new Error(String(cause));
        if (item.updates && operation(key)?.token === token) {
          const all = { ...shared(OPERATIONS) };
          if (!dispatched || error.notStarted === true) delete all[key];
          else if (batch && error.obsolete) {
            // Admission may discard a late receipt after ownership was lost.
            // Do not mistake that cancellation for acknowledgement of exit.
            error.uncertain = true;
          } else if (error.uncertain || /timed?\s*out|disconnect|unreachable|outcome unknown/i.test(String(error.message))) {
            error.uncertain = true;
            if (!batch || context.isCurrent()) all[key] = { ...all[key], state: 'unknown' };
          } else delete all[key];
          setShared(OPERATIONS, all);
          if (dispatched && error.notStarted === true) onNotStarted(item, token);
        }
        throw error;
      }
    }
  } finally {
    if (context.isCurrent()) await recheck();
  }
}

const READS = 'custom.plugin-update-reads';
export function beginPluginUpdateCheck(machine, plugin, pre) {
  const token = `${Date.now()}-${Math.random()}`, key = pluginOperationId(machine, plugin, pre);
  const all = { ...shared(READS) }; delete all[key]; all[key] = token;
  setShared(READS, Object.fromEntries(Object.entries(all).slice(-256)));
  return token;
}
export const latestPluginUpdateCheck = (machine, plugin, result) => !result.updateRead ||
  shared(READS)?.[pluginOperationId(machine, plugin, result)] === result.updateRead;

export async function checkPluginUpdate(plugin, prerequisite, context, task, done, { exclusive = false } = {}) {
  return settingsGroups(async () => {
    const updateRead = exclusive ? null : beginPluginUpdateCheck(context.machine, plugin, prerequisite);
    const result = (await checkPlugin({ ...plugin, prerequisites: [{ ...prerequisite, updateRead }] }, {
      ...context, updateCheck: true, checkReason: 'automatic',
    }))[0];
    if (!exclusive && !latestPluginUpdateCheck(context.machine, plugin, result)) throw Object.assign(Error('Obsolete Settings request.'), { obsolete: true });
    return result;
  }, { current: context.isCurrent, done, sleep: ms => task.sleep(ms) });
}
