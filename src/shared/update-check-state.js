// View-local explicit-check feedback. Never persisted or used as update authority.
export function beginUpdateCheck(owner, key, baseline) {
  const request = { started: Date.now(), baseline, completed: null, sawChecking: false };
  owner[key] = request;
  return request;
}
export const pendingUpdateCheck = (owner, key) => Boolean(owner[key] && owner[key].completed === null);
export const recentlyAsked = (owner, key) => Number.isFinite(owner[key]?.completed) && Date.now() - owner[key].completed < 3000;
export function completeUpdateCheck(owner, key, request, success) {
  if (!request || owner[key] !== request) return;
  if (!success) owner[key] = null;
  else if (request.completed === null) request.completed = Date.now();
}
// Native commands expose checking and the successful checked timestamp (null on
// failure), not a completion callback. Observe an actual transition/new result;
// the cached pre-command success alone must never confirm a requested check.
export function observeUpdateCheck(owner, key, { checking, result, success }) {
  const request = owner[key];
  if (!request) return;
  if (request.completed !== null) {
    if (!success || !recentlyAsked(owner, key)) owner[key] = null;
  } else if (checking) request.sawChecking = true;
  else if (request.sawChecking || result !== request.baseline) completeUpdateCheck(owner, key, request, success);
  else if (Date.now() - request.started >= 30000) owner[key] = null;
}
