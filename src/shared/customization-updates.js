import { exec, appHome, shared, setShared, checking, window, notify } from './host.js';
import { CUSTOMIZATION_UPDATE_KEY, updateProjection, updateAvailable, customizationUpdateActivity, customizationRowState, updateTarget, updateLaunchProgress, sameUpdateRun } from './customization-update-model.js';

import { completeUpdateCheck } from './update-check-state.js';
import { receivesUpdate, updateReceivers, updateSettingsOpen } from './update-owner.js';

const BUSY_CHECK_RETRY = 30000;
export const customizationUpdateSnapshot = () => shared(CUSTOMIZATION_UPDATE_KEY) || null;
export const customizationUpdateAvailable = (snapshot = customizationUpdateSnapshot()) => updateAvailable(snapshot);
// A launched or reported run only; a check is never an update in progress.
export const customizationUpdateRunning = (snapshot = customizationUpdateSnapshot()) => customizationUpdateActivity(snapshot).running;
export function customizationUpdateActive(snapshot) {
  const { checking } = customizationUpdateActivity(snapshot);
  return customizationUpdateRunning(snapshot) || Boolean(checking && snapshot.checkOwner && updateSettingsOpen(snapshot.checkOwner));
}
async function request(owner, action, force = false, invalidate = false, authorization = null, acceptedLaunch = null) {
  let dispatched = false;
  const current = () => !owner.customUpdateClosed && (!acceptedLaunch || dispatched ||
    (acceptedLaunch.deadline > Date.now() && customizationUpdateSnapshot()?.launch?.ticket === acceptedLaunch.ticket));
  if (!current()) throw Object.assign(Error('Update request expired.'), { obsolete: true });
  const pending = customizationUpdateSnapshot()?.launch;
  const expiredLaunch = pending && Number.isFinite(pending.deadline) && pending.deadline < Date.now()
    ? { started: pending.started, deadline: pending.deadline, ticket: pending.ticket, previousToken: pending.previousToken } : null;
  const reply = await exec('node', [`${appHome()}/mods/${owner.customUpdateMod}/update-worker.cjs`, JSON.stringify({ action, home: appHome(), force, invalidate,
    ...(expiredLaunch ? { expiredLaunch } : {}), ...(['retry', 'recover'].includes(action) ? authorization : {}) })], {
    on: null, timeout: 22000, read: ['status', 'check'].includes(action), current,
    ...(acceptedLaunch ? { onDispatch: () => { dispatched = true; } } : {}),
  });
  let value;
  try { value = JSON.parse(reply.stdout); } catch { throw Error('Update status unavailable. Check now.'); }
  if (reply.code !== 0 || value.error) throw Error(value.error || 'Update status unavailable. Check now.');
  return value;
}
const observesLaunch = (snapshot, launch) => Boolean(snapshot?.job &&
  ((snapshot.job.token && snapshot.job.token !== launch.previousToken) || snapshot.job.started >= launch.started));

const launchIntent = (before, ticket) => {
  const started = Date.now();
  return { ticket, started, deadline: started + 22000, previousToken: before?.job?.token || null, progress: updateLaunchProgress(before) };
};
const resumeIntent = (owner, launch) => owner.settingsOpening ? { opening: owner.settingsOpening, started: launch.started } : null;

export function requestCustomizationUpdate(owner, action, authorization = null) {
  if (checking() || owner.customUpdateClosed || owner.customUpdatePending || !['launch', 'retry'].includes(action)) return;
  const before = customizationUpdateSnapshot(), row = customizationRowState(before);
  if (!row.enabled || row.action !== action || (action === 'retry' &&
      (!authorization?.confirmedStopped || authorization.identity !== before?.recovery?.identity))) return;
  const receivers = updateReceivers();
  if (!receivers.length) return notify({ title: 'Update could not start', body: 'Workspace controls are not ready. Try again shortly.', level: 'warning' });
  const ticket = (before?.request || 0) + 1, launch = launchIntent(before, ticket);
  setShared(CUSTOMIZATION_UPDATE_KEY, { ...before, request: ticket, resume: resumeIntent(owner, launch),
    launch: { ...launch, handoff: { receivers, action, authorization } } });
}

export function customizationUpdateNeedsService(owner) {
  const launch = customizationUpdateSnapshot()?.launch;
  return !checking() && !owner.customUpdateClosed && !owner.customUpdatePending && launch?.deadline > Date.now() && receivesUpdate(owner, launch.handoff);
}
export function serviceCustomizationUpdate(owner, cx) {
  if (!customizationUpdateNeedsService(owner)) return;
  const before = customizationUpdateSnapshot();
  const { handoff, ...launch } = before.launch;
  // Consume the handoff synchronously; status reads and other chrome copies
  // can observe the intent, but only the claimant may send the worker action.
  setShared(CUSTOMIZATION_UPDATE_KEY, { ...before, launch });
  refreshCustomizationUpdates(owner, cx, handoff.action, handoff.action === 'launch', false, handoff.authorization, launch);
}

export function refreshCustomizationUpdates(owner, cx, action = 'status', force = false, invalidate = false, authorization = null, acceptedLaunch = null) {
  if (checking() || owner.customUpdateClosed || owner.customUpdatePending) return;
  owner.customUpdatePending = action; owner.customUpdateError = null;
  if (action === 'check') owner.customUpdateOnCheck?.(cx);
  const feedback = owner.customUpdateAsked;
  const before = customizationUpdateSnapshot(), ticket = acceptedLaunch?.ticket ?? ((before?.request || 0) + 1);
  const launching = action === 'launch' || action === 'retry';
  // Launch intent must survive before exec returns: deployment can replace this
  // copy before its receipt. The transport bound becomes unknown, never success.
  const launch = launching ? acceptedLaunch ?? launchIntent(before, ticket) : before?.launch;
  setShared(CUSTOMIZATION_UPDATE_KEY, { ...before, request: Math.max(ticket, before?.request || 0),
    ...(launching && !acceptedLaunch ? { resume: resumeIntent(owner, launch) } : {}),
    ...(launch ? { launch } : {}), ...(action === 'check' ? { checking: true,
      checkOwner: force ? owner.updateSettingsId : before?.checking ? before.checkOwner : null } : {}) });
  // Shared tickets reject pre-launch/older reads across independent mod copies.
  // A launch receipt may still settle its intent after a newer empty status read.
  const publish = snapshot => {
    const current = customizationUpdateSnapshot();
    const cleared = action === 'recover' && authorization?.confirmedStopped && (snapshot.recovered === true ||
      (snapshot.locked === false && !snapshot.job && !snapshot.result && !snapshot.clearRecovery && !snapshot.stateError));
    const settlesRecovery = cleared && (!current?.job?.token || current.job.token === before?.job?.token || snapshot.clearedTokens?.includes(current.job.token));
    if (owner.customUpdateClosed || (cleared && !settlesRecovery) || ticket < (current?.launch?.ticket || 0) ||
        (ticket < (current?.observed || 0) && !(launching && current?.launch?.ticket === ticket) && !settlesRecovery) ||
        (launch && !launching && !current?.launch && !observesLaunch(snapshot, launch) && !settlesRecovery)) return false;
    const pending = current?.launch;
    const job = snapshot?.job;
    const prior = pending && observesLaunch(snapshot, pending) ? pending.progress
      : sameUpdateRun(current?.progress, job) ? current.progress : null;
    const progress = job?.state === 'running' ? { token: job.token, started: job.started,
      target: updateTarget(snapshot) || prior?.target || null, peerRevision: prior?.peerRevision || null } : null;
    // A concurrent status read can still see the explicit check's worker lock.
    // Keep its origin only while the worker confirms a check is in progress.
    setShared(CUSTOMIZATION_UPDATE_KEY, { ...updateProjection(snapshot), progress, request: current?.request,
      ...(snapshot.checking && current?.checkOwner ? { checkOwner: current.checkOwner } : {}),
      resume: cleared ? null : current?.resume || null, observed: Math.max(ticket, current?.observed || 0),
      ...(cleared ? { launch: null } : pending && !launching && !observesLaunch(snapshot, pending) ? { launch: pending } : {}) });
    return true;
  };
  cx.notify();
  cx.spawn(async cx => {
    let checkedCurrent = false;
    try {
      let snapshot = await request(owner, action, force, invalidate, authorization, acceptedLaunch);
      owner.customAutoRetry = 0; owner.customAutoFailures = 0;
      if (invalidate && (snapshot.retryAfter > Date.now() || snapshot.job?.state === 'running')) {
        owner.customAutoDirty = true;
        owner.customAutoHintRetry = snapshot.job?.state === 'running'
          ? Math.max(Date.now() + BUSY_CHECK_RETRY, snapshot.retryAfter || 0) : snapshot.retryAfter;
      }
      if (!publish(snapshot)) return;
      // A successful deploy needs a fresh main check, including after a reload.
      // Failed checks persist an attempt time so a visible page cannot retry-loop.
      const latest = snapshot.job || snapshot.lastRun;
      if (!customizationUpdateSnapshot()?.launch && ['complete', 'partial'].includes(latest?.state) && (snapshot.check?.attempted || 0) < latest.finished) {
        owner.customUpdatePending = 'check'; cx.notify();
        snapshot = await request(owner, 'check');
        if (!publish(snapshot)) return;
      }
      const completed = customizationRowState(customizationUpdateSnapshot());
      checkedCurrent = completed.current && completed.enabled;
    } catch (error) {
      if(error?.obsolete)return;
      if (owner.customUpdateChrome) {
        owner.customAutoFailures = Math.min(4, (owner.customAutoFailures || 0) + 1);
        owner.customAutoRetry = Date.now() + Math.min(1800000, Math.min(1800000, 300000 * 2 ** (owner.customAutoFailures - 1)) * (0.9 + Math.random() * 0.2));
      }
      const failedAction = owner.customUpdatePending;
      const previous = customizationUpdateSnapshot();
      if (owner.customUpdateClosed || ticket < (previous?.observed || 0) || ticket < (previous?.launch?.ticket || 0)) return;
      owner.customUpdateError = failedAction === 'check' ? 'Check failed. Try again.' : error.message;
      setShared(CUSTOMIZATION_UPDATE_KEY, { ...previous, observed: ticket, checking: false, checkOwner: null,
        ...(['launch', 'retry'].includes(failedAction) ? { launch: null } : {}),
        ...(failedAction === 'check' ? { check: { ...previous?.check, error: 'Check failed. Try again.' } } : {}),
        ...(['launch', 'retry'].includes(failedAction) ? { locked: true, job: { state: 'unknown' }, details: null, log: previous?.log || `${appHome()}/.customizations/update.log` } : {}) });
    } finally {
      // Do not let a later status reload revive a failed/unknown requested check
      // using its old timestamp and an unchanged cached current result.
      if (action === 'check') completeUpdateCheck(owner, 'customUpdateAsked', feedback, checkedCurrent);
      else if (!checkedCurrent && owner.customUpdateAsked === feedback) owner.customUpdateAsked = null;
      owner.customUpdatePending = null;
      if (owner.customUpdateChrome) scheduleCustomizationCheck(owner, cx, true);
      cx.notify();
    }
  });
}
// Only automatic scheduling lives here. Neither timers nor hints can launch an
// update, and the worker remains the cross-mod/process cache and lease authority.
function scheduleCustomizationCheck(owner, cx, replace = false) {
  if (checking() || owner.customUpdateClosed || !owner.customUpdateChrome) return;
  const now = Date.now(), snapshot = customizationUpdateSnapshot();
  let due = snapshot?.check?.nextAttempt;
  if (!Number.isFinite(due) || due > now + 1800000) due = now + 120000;
  if (owner.customAutoDirty) due = snapshot?.check?.error ? due : Math.max(now + 300, (owner.customAutoStarted || 0) + 15000, owner.customAutoHintRetry || 0);
  // A running deploy cannot advance the main-check deadline. Ignore that
  // expired deadline (and hint urgency) until a bounded busy-job retry instead
  // of repeatedly spawning the worker at the 300 ms debounce minimum.
  if (snapshot?.job?.state === 'running' || snapshot?.launch) due = now + BUSY_CHECK_RETRY;
  if (snapshot?.checking) due = Math.max(due, now + 20000);
  due = Math.max(now + 300, due, owner.customAutoRetry || 0);
  if (!replace && owner.customAutoDue && owner.customAutoDue <= due) return;
  const token = owner.customAutoTimer = {};
  owner.customAutoDue = due;
  cx.timer.after(due - now, cx => {
    if (owner.customAutoTimer !== token || owner.customUpdateClosed || checking()) return;
    owner.customAutoDue = null;
    if (owner.customAutoDirty && owner.customAutoValid && !owner.customAutoValid()) {
      owner.customAutoDirty = false; owner.customAutoValid = null;
      scheduleCustomizationCheck(owner,cx,true); return;
    }
    if (owner.customUpdatePending) { scheduleCustomizationCheck(owner, cx); return; }
    const invalidate = owner.customAutoDirty === true || Date.now() - due >= 120000;
    owner.customAutoDirty = false; owner.customAutoHintRetry = 0; owner.customAutoStarted = Date.now();
    refreshCustomizationUpdates(owner, cx, 'check', false, invalidate);
  });
}
export function invalidateCustomizationUpdates(owner, cx, current = null) {
  if (checking() || owner.customUpdateClosed || !owner.customUpdateChrome) return;
  owner.customAutoDirty = true;
  owner.customAutoValid = current;
  scheduleCustomizationCheck(owner, cx);
}
export function observeCustomizationUpdates(owner, cx) {
  if (!owner.customUpdateChrome || checking()) return;
  const active = window()?.active;
  if (typeof active !== 'boolean' || active === owner.customWindowActive) return;
  const idle = owner.customInactiveSince;
  owner.customWindowActive = active;
  if (!active) owner.customInactiveSince = Date.now();
  else if (idle != null && Date.now() - idle >= 120000) {
    owner.customInactiveSince = null;
    cx.spawn(async cx => { await Promise.resolve(); invalidateCustomizationUpdates(owner, cx); });
  }
}
export function initCustomizationUpdates(owner, cx, mod, { chrome = false, onCheck = null } = {}) {
  owner.customUpdateMod = mod;
  owner.customUpdateOnCheck = onCheck;
  if (checking()) return;
  owner.customUpdateChrome = chrome;
  if (chrome) observeCustomizationUpdates(owner, cx);
  refreshCustomizationUpdates(owner, cx, chrome ? 'check' : 'status');
  if (!chrome) cx.timer.every(1000, cx => {
    if (owner.section !== 'updates') return;
    const snapshot = customizationUpdateSnapshot();
    if (snapshot?.launch && snapshot.launch.deadline < Date.now()) { cx.notify(); return; }
    if (snapshot?.job?.state === 'running' || snapshot?.checking || snapshot?.launch) refreshCustomizationUpdates(owner, cx);
  });
}
