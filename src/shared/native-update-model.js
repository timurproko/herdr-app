// Native update rows (Herdr, herdr-core) and a machine's Core: what each row says and
// which action it offers. Settings draws these rows from this model alone. `primary`
// is set only while a button installs or applies an available update; checks, progress
// and managed or source builds stay plain.
import { updateSentence } from './customization-update-model.js';

// action: null (no button), { kind: 'check', id } (the shared Check now), or
// { kind: 'apply' | 'busy', id, label, tooltip?, command?, enabled, primary }.
export function nativeUpdateRows(u, result) {
  const app = u?.app ?? {}, c = u?.core ?? {};
  const check = id => u?.checks ? { kind: 'check', id } : null;
  const appRow = !app.updates
    ? { description: 'A build from source: it updates with git, not here.', action: null }
    : app.ready
      ? { description: `${app.ready} is ready. Restart to switch now; it also switches when you quit.`,
        action: { kind: 'apply', id: 'st-app-update', label: 'Restart', tooltip: 'Restart Herdr to update', command: 'app.update', enabled: true, primary: true } }
      : { description: result, action: check('st-check-app') };
  const coreRow = c.managed
    ? { description: `Managed by ${c.managed}: update it there.`, action: null }
    : c.updating
      ? { description: 'Updating\u2026 your terminals keep running.', action: { kind: 'busy', id: 'st-core-updating', label: 'Updating\u2026', enabled: false, primary: false } }
      : c.error
        ? { description: updateSentence(`The update failed: ${c.error}`),
          action: { kind: 'apply', id: 'st-core-retry', label: 'Try again', tooltip: 'Try the herdr-core update again', command: 'app.update_core', enabled: true, primary: true } }
        : c.ready
          ? { description: `${c.ready} is ready. Your terminals keep running through it.`,
            action: { kind: 'apply', id: 'st-core-update', label: 'Update', tooltip: 'Update herdr-core', command: 'app.update_core', enabled: true, primary: true } }
          : u?.checks
            ? { description: result, action: check('st-check-core') }
            : { description: 'Not checked: a build from source looks for no updates.', action: null };
  return { app: appRow, core: coreRow };
}

// True when a machine's Core is older than this computer's: its row offers Update.
export function olderCore(remote, local) {
  const parse = (v) => /^(\d+)\.(\d+)\.(\d+)(?:-([^+]+))?(?:\+.*)?$/.exec(v ?? '');
  const a = parse(remote), b = parse(local);
  if (!a || !b) return false;
  for (let i = 1; i <= 3; i++) {
    if (+a[i] !== +b[i]) return +a[i] < +b[i];
  }
  if (!a[4] || !b[4]) return Boolean(a[4] && !b[4]);
  const x = a[4].split('.'), y = b[4].split('.');
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if (x[i] === y[i]) continue;
    if (x[i] === undefined || y[i] === undefined) return x[i] === undefined;
    const xn = /^\d+$/.test(x[i]), yn = /^\d+$/.test(y[i]);
    return xn && yn ? +x[i] < +y[i] : xn !== yn ? xn : x[i] < y[i];
  }
  return false;
}

// A remote machine row's buttons, in order, all at the small width. While one action runs,
// every button stays in place with its normal label, disabled; `machineProgress` says what
// is running in the row's description line (Updating… does not fit the small button).
export function machineRowActions(machine, localVersion, busy = null) {
  if (machine?.name == null) return [];
  const idle = !busy;
  return [
    ...(busy === 'update' || olderCore(machine.version, localVersion) ? [{ action: 'update', label: 'Update', enabled: idle, primary: idle }] : []),
    { action: 'rename', label: 'Rename', enabled: idle, primary: false },
    { action: 'rm', label: 'Remove', enabled: idle, primary: false },
  ];
}
export const machineProgress = busy => ({ update: 'Updating\u2026', rename: 'Renaming\u2026', rm: 'Removing\u2026' })[busy] ?? null;
