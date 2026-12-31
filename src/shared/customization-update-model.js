import { updateProgress } from './update-progress.js';

// The user-visible name lives here only, independent of native Herdr branding.
export const CUSTOMIZATION_LABEL = 'herdr-custom';
export const CUSTOMIZATION_UPDATE_KEY = 'custom.customization-update';
const ok = row => ['deployed', 'already current'].includes(row?.action);
// Kept identical to the standalone update worker's policy (matrix-tested).
// Only pre-dispatch unavailability and the deliberate desktop exclusion are quiet.
export const peerSkipKind = row => row?.action !== 'skipped' || row.outcome === 'unknown' ? null
  : /^offline \((?:offline|unreachable|disconnected)\)$/.test(row.reason) ? 'offline'
  : row.reason === 'needs its own full deploy' ? 'desktop' : null;
export function updateProjection(snapshot) {
  const result = snapshot?.result;
  return {
    revision: snapshot?.revision || null, check: snapshot?.check || null,
    checking: snapshot?.checking === true, locked: snapshot?.locked === true,
    peerPending: snapshot?.peerPending === true, peerUnknown: snapshot?.peerUnknown === true,
    recovery: snapshot?.recovery || null, clearRecovery: snapshot?.clearRecovery || null, stateError: snapshot?.stateError === true,
    log: snapshot?.log || '', details: snapshot?.details || null, job: snapshot?.job || snapshot?.lastRun || null,
    partial: Boolean(result?.complete && ok(result.results?.find(row => row.machine === 'local')) && result.results.some(row => row.machine !== 'local' && !ok(row) && !peerSkipKind(row))),
  };
}
export const updateAvailable = snapshot => snapshot?.check?.available === true;
const commit = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value) ? value.toLowerCase() : null;
export const updateTarget = snapshot => commit(snapshot?.job?.state === 'running' ? snapshot.job.target : null) || commit(snapshot?.check?.target);
// Display facts belong to one launch/job, never to installed provenance or action guards.
export const sameUpdateRun = (progress, job) => Boolean(progress && job &&
  ((job.token && progress.token === job.token) || (!job.token && job.started != null && progress.started === job.started)));
export function updateLaunchProgress(snapshot) {
  const target = updateTarget(snapshot);
  return { target, peerRevision: snapshot?.peerPending && snapshot?.check?.checked && !snapshot.check.error &&
    snapshot.check.available === false && commit(snapshot.revision) === target ? target : null };
}
// Description prose only: never normalize diagnostic paths or button labels.
export const updateSentence = text => `${String(text).trimEnd().replace(/[.\u2026]+$/u, '')}.`;
const at = millis => { const date = new Date(millis); return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`; };
export function customizationUpdateActivity(snapshot, busy = null, now = Date.now()) {
  const launch = snapshot?.launch, job = snapshot?.job;
  // An accepted retry has its own deadline; the previous job is still unknown
  // until the new receipt arrives, but must not mask this launch.
  const unknown = launch ? launch.deadline < now : job?.state === 'unknown' || (job?.state === 'running' && job.deadline < now);
  const running = busy === 'launch' || busy === 'retry' || ((launch || job?.state === 'running') && !unknown);
  return { unknown, running, checking: busy === 'check' || snapshot?.checking === true };
}
export function customizationRowState(snapshot, { busy = null, error = null, now = Date.now() } = {}) {
  const revision = snapshot?.revision?.slice(0, 7);
  const title = revision ? `${CUSTOMIZATION_LABEL} ${revision}` : CUSTOMIZATION_LABEL;
  const job = snapshot?.job, check = snapshot?.check;
  const details = snapshot?.details || (snapshot?.log ? { kind: 'log', path: snapshot.log } : null);
  const log = details ? ` ${details.kind === 'log' ? 'Log' : 'Details'}: ${details.path}.` : '';
  const launch = snapshot?.launch;
  const { unknown, running, checking } = customizationUpdateActivity(snapshot, busy, now);
  const freshAfterFailure = !job?.finished || (check?.attempted || 0) > job.finished;
  const catchUp = snapshot?.peerPending && check?.checked && check.available === false && (!job?.finished || check.attempted >= job.finished);
  const canUpdate = !snapshot?.clearRecovery && !snapshot?.stateError && !unknown && !running && !snapshot?.locked && !snapshot?.peerUnknown && !check?.error && (updateAvailable(snapshot) || catchUp) && (job?.state !== 'failed' || freshAfterFailure);
  const canRetry = !snapshot?.clearRecovery && !snapshot?.stateError && (unknown || snapshot?.peerUnknown) && !running && snapshot?.recovery?.retryable === true && snapshot.recovery.until > now && check?.checked && !check.error;
  const canRecover = !running && snapshot?.clearRecovery?.eligible === true && snapshot.clearRecovery.until > now;
  let description, current = false;
  if (running) {
    // A pending new launch must never borrow the previous job's active peer.
    // inspect() attaches only the matching run's current execution machine.
    const machine = launch || busy === 'launch' || busy === 'retry' ? null : job?.activeMachine;
    description = `${updateProgress(CUSTOMIZATION_LABEL, machine)}.`;
  }
  else if (unknown) description = `${updateSentence(`Update outcome unknown${job?.error ? `: ${job.error}` : ''}`)} Inspect ${details?.kind === 'result' ? 'details' : 'log'}: ${details?.path || 'unavailable'}.`;
  else if (snapshot?.clearRecovery) description = canRecover ? `Stopped updater state can be cleared without retrying.${log}` : `Updater state needs recovery; wait for work and its lease to stop.${log}`;
  else if (error) description = updateSentence(error);
  else if (job?.state === 'failed') description = updateSentence(`Update failed: ${job.error || 'check the update log'}`);
  else if (job?.receiptUnsaved && job.state === 'complete') description = `Deployed, but the result could not be saved.${log}`;
  else if (job?.receiptUnsaved && job.state === 'partial') description = `Desktop deployed, but the result could not be saved. Some machines skipped or failed.${log}`;
  else if (check?.error) description = 'Check failed. Try again.';
  else if (snapshot?.partial || job?.state === 'partial') description = `Desktop updated; some machines skipped or failed.${log}`;
  else if (['complete', 'partial'].includes(job?.state) && (check?.attempted || 0) < job.finished) description = 'Updated. Check now.';
  else if (updateAvailable(snapshot)) description = 'Update available.';
  else if (check?.checked && snapshot?.revision) {
    description = `Up to date. Checked at ${at(check.checked)}.`;
    current = check.available === false && !snapshot?.locked && !snapshot?.peerPending && !snapshot?.peerUnknown;
  }
  else description = 'Not checked.';
  const enabled = !busy && !running && !checking;
  const action = canRecover ? 'recover' : canRetry ? 'retry' : canUpdate ? 'launch' : 'check';
  // primary: the button really offers to install an available update right now.
  return { title, description, current: current && !snapshot?.clearRecovery, canUpdate: Boolean(canUpdate), canRetry: Boolean(canRetry), canRecover: Boolean(canRecover), action, primary: action === 'launch' && enabled, label: running ? 'Updating…' : checking ? 'Checking…' : canRecover ? 'Recover update' : canRetry ? 'Retry update' : canUpdate ? 'Update' : 'Check now', enabled };
}
