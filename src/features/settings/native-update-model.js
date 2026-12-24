// Native update rows (Herdr, herdr-core, a machine's Core): which button the row offers.
// `primary` is set only while the button installs or applies an available update; checks,
// progress and managed or source builds offer no primary button.

// The Herdr and herdr-core rows' update button, or null when they offer a check or nothing.
export function nativeUpdateActions(u) {
  const c = u?.core ?? {};
  const app = u?.app?.updates && u.app.ready
    ? { id: 'st-app-update', label: 'Restart to update', command: 'app.update', primary: true } : null;
  const core = c.managed || c.updating ? null
    : c.error ? { id: 'st-core-retry', label: 'Try again', command: 'app.update_core', primary: true }
      : c.ready ? { id: 'st-core-update', label: 'Update herdr-core', command: 'app.update_core', primary: true } : null;
  return { app, core };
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

// A machine row's Update button, or null. A busy machine shows progress instead.
export function machineUpdateAction(machine, localVersion, busy = null) {
  return !busy && machine?.name != null && olderCore(machine.version, localVersion) ? { primary: true } : null;
}
