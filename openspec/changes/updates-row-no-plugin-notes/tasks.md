# Tasks

## 1. Plain plugin update results without optional-setup attention

- [x] 1.1 Replace plugin/machine-specific description composition in the shared update model with plain sibling-style result wording; extend `tests/plugin-update-row.test.mjs` with exact checked-at text for local and pc2 not-installed/not-set-up states, real check/update failure, unknown outcome and legacy-error cases.
- [x] 1.2 Reconcile structured target-bound ordinary absence with discovery completion and pending evidence without treating unbound runtime failures as absence; extend the partial/evidence/controller fixtures with all-absent success, remote identity refusals, retained verified availability and uncertain-write safeguards.
- [x] 1.3 Audit existing corner-notification and footer/menu/Updates marker consumers for equivalent plugin notes; remove any shared note source and extend `tests/update-markers.test.mjs` to assert ordinary absence alone changes neither buttons nor markers while real pending native/Custom/plugin evidence still works.
- [x] 1.4 Update the row-result sections in `README.md`, `docs/COMMANDS.md`, `docs/PLUGIN-UI.md` and `docs/TESTING.md`; run only the affected row/discovery/evidence/marker fixtures and record their commands/results, leaving the separate Custom Trello-skip backlog item open.

## 2. Cached Updates entry with background and explicit discovery only

- [x] 2.1 Remove forced plugins discovery from Settings initialization and Updates navigation without substituting a freshness-triggered entry check; extend the real Settings harness for direct open, reopen, page re-entry and local/pc2 selector changes with old cached current results, enabled Check now and zero entry-triggered discovery calls.
- [x] 2.2 Preserve the existing mounted-chrome scheduling callback and explicit forced Check now path; extend scheduling/context and row fixtures to show each starts one guarded check, preserves captured per-machine routing, displays Checking only during active work and leaves background completion outside manual confirmation.
- [x] 2.3 Cover empty-cache entry, cached failure, an already-running scheduled scan and scan expiry in the targeted Settings/row fixtures; assert no invented success, duplicate work or navigation-driven cancellation.
- [x] 2.4 Update entry/scheduling documentation in the affected README/command/plugin/testing sections and run only the touched Settings, scheduling, context, feedback and marker fixtures, recording results and stopping any disposable app/server before reporting.
