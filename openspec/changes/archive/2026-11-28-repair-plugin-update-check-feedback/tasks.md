# Tasks

## 1. Plugin checks complete truthfully across connected machines

- [x] 1.1 Reproduce the reported check using the existing read-only inventory and Crew/Trello provider paths; record the failing boundary and sanitized evidence in the task report without installing or updating anything.
- [x] 1.2 Add a regression using the observed Trello Node exit-1 missing-transport response; preserve checked providers' current/available results and completion time with named unchecked provider/machine notices, failing overall only when nothing can be checked.
- [x] 1.3 Cover missing tools, partial/failed reads, captured machine routes, retained pending evidence and obsolete/expired scans in the directly affected controller/provider fixtures; update relevant testing guidance with the actual reproduction and coverage limits.

## 2. Plugins row shows verified revision and stable status wording

- [x] 2.1 Project the verified installed bundle revision into the plugins row title, updating package mappings only if required; cover known, missing and invalidated provenance in focused row/Settings fixtures.
- [x] 2.2 Preserve the previous description during a check and publish truthful current, available and failure descriptions at completion; cover first check, repeated current checks, retained failures and pending updates in row fixtures.
- [x] 2.3 Document the installed bundle revision and description behavior in README and relevant testing guidance; demonstrate the rendered four-row Settings body still has the unchanged explanation and notification markers.

## 3. All four rows share completion-based check-button feedback

- [x] 3.1 Refine the existing shared feedback helper and its Settings channels to arm the same three-second confirmation only from a successful explicit current check; cover fast and slow completions, exact expiry, background checks, failures and obsolete replies with a fake clock.
- [x] 3.2 Integrate shared feedback consistently in native App/Core, Custom and Plugins check slots while preserving shared native command behavior and independent custom channels; cover duplicate retained callbacks and available-update transitions in targeted Settings/row fixtures.
- [x] 3.3 Update README and testing guidance for the common feedback lifecycle and run only affected fixtures, including tests/plugin-updates.test.mjs, tests/plugin-update-row.test.mjs, tests/update-row.test.mjs and tests/update-markers.test.mjs plus any provider fixture changed by outcome 1; list commands and results in the implementation report.
