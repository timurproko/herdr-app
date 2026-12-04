# Tasks

## 1. Persistent and disposable profiles with cache limits

- [ ] 1.1 Add owned profile policy/helper metadata, preserve the existing data/browser/profile directory and default on, and register helper packaging; profile fixtures cover recognized-layout adoption, unsafe links, unknown versions and unchanged durable markers across a rebuilt deployment.
- [ ] 1.2 Add session-shared disposable off-mode directories, safe dead-owner cleanup and engine-family compatibility checks; targeted fixtures cover off-session isolation, saved-profile preservation, missing engine and uncertain ownership refusals.
- [ ] 1.3 Apply 128 MiB disk/32 MiB media cache budgets without total-site-storage eviction; argument tests establish the caps, private pipe and absence of incognito or spoofing flags in persistent mode.
- [ ] 1.4 Add a disposable real-browser/local-server fixture proving persistent HttpOnly cookie and localStorage sharing across tab close/open, last-tab shutdown and worker/process restart; run it only against owned test data and record browser-exit/server-stop receipts.
- [ ] 1.5 Update docs/BROWSER.md and docs/TESTING.md with the already-persistent baseline, on/off semantics, app-home storage, engine policy, cache-versus-profile growth and targeted fixture command; inspect that no CAPTCHA/site-acceptance guarantee or remote-cookie transfer is claimed.

## 2. Shared companion ownership across windows and crashes

- [ ] 2.1 Implement client-scoped registration, membership/lease renewal and the aggregate eight-page bound, touching Browser view startup only for the handshake; lifecycle/service fixtures prove one window cannot release another's hidden pages and expiry retires only its own pages.
- [ ] 2.2 Serialize starts and maintenance under exact ownership with protocol/policy epochs, atomic metadata and conservative live/PID-reuse refusal; targeted startup/upgrade/race fixtures prove one profile writer and stale-client rejection without profile-lock removal or foreign process adoption.
- [ ] 2.3 Add bounded graceful profile-flush shutdown before exact-owner escalation and retain evidence when exit is uncertain; crash/restart fixtures prove durable markers survive and only proven-owned disposable remnants are removed.
- [ ] 2.4 Update ownership/recovery documentation alongside these changes and run only relevant service/start/lifecycle/upgrade tests; demonstrate a remaining client keeps the shared process alive and global last-page shutdown stops it.

## 3. Confirmed Settings privacy controls and safe browsing-data reset

- [ ] 3.1 Add narrow generic declaration/rendering support for Settings operational actions and confirmed live-toggle changes using shared confirmation/busy/retired-context guards; contract/render tests prove no Browser-specific renderer branch and docs/PLUGIN-UI.md describes the reusable API.
- [ ] 3.2 Declare Keep cookies and site data and Clear browsing data beside Default search engine; Settings fixtures cover default on, acknowledged switch value, confirmation/Cancel/Escape, duplicate/stale clicks, disabled contexts and GUI-local behavior under a remote machine selection.
- [ ] 3.3 Implement revision-bound maintenance that blocks acquisitions, retires all Browser pages across windows, proves owned exit and then commits mode or clears owned profiles through guarded tombstones; targeted tests cover concurrent opens, unknown siblings, path/link refusal, interrupted cleanup and uncertain-result explicit retry without action replay.
- [ ] 3.4 Extend the real local-server fixture to prove clear removes cookie/localStorage, cancellation preserves them, off shares only the current session, on restores an uncleared saved profile and clear preserves mode/search/display choices; stop and receipt every disposable process/server.
- [ ] 3.5 Coordinate foreground time directly with concurrent native workers, then exercise the actual Settings confirmation/switch and two-window lifetime in a disposable app; keep proof outside the checkout, stop all started instances and document any unavailable proof rather than claiming success.
- [ ] 3.6 Update Browser/privacy/testing documentation with all-window closure, dormant saved data when off, clear scope and non-secure-erase limits; run pinned change/body validation and publish the completed outcomes with actual targeted commands/results and known gaps.
