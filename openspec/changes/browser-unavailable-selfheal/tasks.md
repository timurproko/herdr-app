# Tasks

Coordinator approval reprioritizes diagnostics first and explicitly waives real-machine investigation: the affected GUI is not reachable from pc2. Its actual failure remains unknown; disposable regressions establish recovery behavior, not that machine's cause.

## 1. Cause-specific final feedback and functional Retry

- [x] 1.1 Propagate sanitized failures through service, CLI and startup UI with a copyable code/step diagnostic; targeted tests cover final causes without raw paths, credentials or browsing data.
- [x] 1.2 Replace generic Requirements feedback with one actual-cause message and Retry, guarding deadlines, retired generations and disabled plugins; view tests prove a successful explicit second attempt and no action replay.
- [x] 1.3 Document diagnostics and nondestructive workaround/retention limits in docs/BROWSER.md; report actual-machine diagnosis as unavailable, not inferred from fixtures.

## 2. Safe ownership and stale-state recovery

- [ ] 2.1 Implement serialized legacy ownership adoption and recognized stale-start/profile-lock recovery; fixture tests preserve profile/bookmark bytes and unknown paths/privacy transactions.
- [ ] 2.2 Implement provenance-checked orphan retirement with confirmed exit; targeted tests cover PID reuse, inaccessible identity, foreign profiles and concurrent replacement without terminating unrelated processes.
- [ ] 2.3 Document recovery boundaries in docs/BROWSER.md and demonstrate them using disposable fixtures only.

## 3. Bounded launch and update recovery

- [ ] 3.1 Add bounded backoff and one same-profile normal-start fallback after proven restore-child exit; targeted tests cover transient failure, timeout, fallback, concurrent tabs and persistent cookie/bookmark preservation.
- [ ] 3.2 Negotiate source revision and authenticate retirement of outdated owned services; targeted tests prove replacement without desktop restart, unsafe process cleanup or action replay.
- [ ] 3.3 Return bounded allowlisted launch status and cause facts; tests distinguish dependency presence from actual launch and coordinate the additive payload with PR 184.
- [ ] 3.4 Align service/view budgets and document session-only-cookie limits; disposable actual-browser proof stops all owned processes before reporting.
