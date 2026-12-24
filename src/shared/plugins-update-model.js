import { updateProgress } from './update-progress.js';

const at = millis => { const date = new Date(millis); return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`; };
// Only authoritative absence is ordinary setup state, never an unknown probe.
const absent = row => row.known === true && !row.pending && (row.absent || row.problem === 'RUNTIME_MISSING');
// Never interpolate stored provider/error/detail text, including older facts.
const failure = rows => rows.some(row => row.outcome === 'unknown' || row.failure === 'unknown')
  ? 'Update outcome unknown.'
  : rows.some(row => row.failure === 'update') ? 'Update failed. Try again.' : 'Check failed. Try again.';

// Pure presentation only. Notification availability and write ownership stay in
// the existing shared controller, independently of this row's current feedback.
export function pluginUpdateRowState(snapshot = {}, { machines = [], revision = null, fixing = false, closed = false, now = Date.now() } = {}) {
  const connected = machine => machine === null || machines.some(m => m.name === machine && m.layout === 'ready');
  const rows = snapshot.rows ?? [];
  const pending = rows.filter(row => row.pending && connected(row.machine));
  // A settling probe can find absence after an update removed the old tool.
  // Its explicit failure/unknown outcome wins until later reconciliation clears it.
  const failed = rows.filter(row => ['failed', 'unknown'].includes(row.outcome) || (row.error && !absent(row)));
  const unchecked = rows.filter(row => row.known === false && connected(row.machine) && !absent(row) && !failed.includes(row));
  const updated = rows.some(row => row.outcome === 'updated');
  const busy = snapshot.batch?.running === true;
  const checking = snapshot.scan?.expires > now;
  const check = snapshot.check;
  const covered = [null, ...machines.filter(m => m.layout === 'ready').map(m => m.name)]
    .every(machine => check?.machines?.includes(machine));
  const usable = (check?.known && !unchecked.length) || (check?.usable && rows.some(row => row.known && connected(row.machine)));
  let description, current = false;
  if (busy) description = `${updateProgress('herdr-plugins', rows.find(row => row.id === snapshot.batch.activeRow)?.machine)}.`;
  else if (failed.length) description = failure(failed);
  else if (unchecked.length || check?.error || snapshot.error) description = 'Check failed. Try again.';
  else if (pending.length) description = 'Update available.';
  else if (updated && snapshot.batch?.completed && (!check?.known || !covered)
    && (check?.completed ?? 0) <= snapshot.batch.completed) description = 'Updated. Check now.';
  else if (check?.checked && usable && covered) {
    description = `Up to date. Checked at ${at(check.checked)}.`;
    current = true;
  } else description = 'Not checked.';
  const installed = typeof revision === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(revision) ? ` ${revision.slice(0, 7)}` : '';
  return { title: `herdr-plugins${installed}`, description, checking, current: current && !checking,
    action: pending.length ? 'update' : 'check',
    label: busy ? 'Updating…' : checking ? 'Checking…' : pending.length ? 'Update' : 'Check now',
    enabled: !closed && !fixing && !busy && !checking,
    // The button really offers to install the available updates right now.
    primary: pending.length > 0 && !closed && !fixing && !busy && !checking };
}
