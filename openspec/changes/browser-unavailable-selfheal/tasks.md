# Tasks

## 1. Safe ownership and stale-state recovery

- [ ] 1.1 Obtain the affected GUI host/home route, inspect only approved logs/metadata/processes read-only, and record the actual cause plus an exact disposable reproduction in the crew report.
- [ ] 1.2 Implement serialized legacy ownership adoption and recognized stale-start/profile-lock recovery; fixture tests prove profile/bookmark bytes survive and unknown paths/privacy transactions remain untouched.
- [ ] 1.3 Implement provenance-checked orphan retirement with confirmed process exit; targeted tests cover PID reuse, inaccessible identity, foreign profiles and concurrent replacement without terminating unrelated processes.
- [ ] 1.4 Document the ownership recovery boundaries in docs/BROWSER.md and demonstrate them using only disposable fixtures with shutdown receipts.

## 2. Bounded launch and update recovery

- [ ] 2.1 Add bounded backoff and one same-profile normal-start fallback after proven restore-child exit; targeted fixtures cover transient failure, timeout, fallback, concurrent tabs and persistent cookie/bookmark preservation.
- [ ] 2.2 Negotiate source revision and authenticate retirement of outdated owned services; targeted tests prove replacement occurs without desktop restart, unsafe process cleanup or action replay.
- [ ] 2.3 Return bounded allowlisted launch status and cause facts without raw stderr or browsing data; tests distinguish dependency presence from verified launch and coordinate the additive payload with PR 184.
- [ ] 2.4 Update docs/BROWSER.md with recovery budgets, revision behavior and the session-only-cookie limitation; disposable actual-browser restore/fallback proof stops all owned processes before reporting.

## 3. Cause-specific final feedback and functional Retry

- [ ] 3.1 Propagate sanitized failures through CLI and startup UI, replacing generic Requirements feedback with one actual-cause message and Retry; targeted view tests cover every final cause and a successful second attempt.
- [ ] 3.2 Align service/view deadlines and generation cancellation; tests cover disablement, retired panes, old callbacks and no replay of dispatched input/navigation while preserving retained frames.
- [ ] 3.3 Record the exact immediate workaround, bookmark retention and cookie consequences in docs/BROWSER.md and the crew report, distinguishing verified recovery from unavailable real-state evidence.
