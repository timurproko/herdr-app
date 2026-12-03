# Tasks

## 1. Read-only startup-policy diagnostics and workflow regressions

- [x] 1.1 Add an importable event-policy comparison plus an opt-in GET-only gh-axi diagnostic for herdr-app; verify blocked, allowed and unknown verdicts through focused script tests with mocked API responses.
- [x] 1.2 Extend scripts/ci-required.test.mjs to derive caller events and compare declared authorization, retaining advisory isolation and actual producer-name assertions; verify with node --test scripts/ci-required.test.mjs.
- [x] 1.3 Add fixtures for the observed restrictive policy, repaired policy, unrelated paths, empty policies, exclusions, multiple policies, pagination and unreadable/malformed policy evidence; verify all focused diagnostic tests pass without network access.
- [x] 1.4 Document the diagnostic's command, read-only scope and static-versus-live coverage in docs/TESTING.md; verify the live read-only diagnostic reports the known denial rather than claiming success before repair.

## 2. Narrow authorized policy repair and no-push recovery

- [x] 2.1 Obtain explicit authorization for timurproko/herdr-app policy 16750's five event additions; after fresh drift inspection, preserve the two existing allowed events, workflow paths and every other setting while applying only the authorized policy update; verify the final GET and diagnostic show all subscribed events allowed. Stay blocked if authorization is absent.
- [x] 2.2 Document the exact root-cause annotation, unchanged caller/template/reusable workflow, crew/MyConfigs distinction and maintainer-only no-push rerun procedure in docs/TESTING.md; verify the documented recovery selects an existing affected-PR Review labels run with jobs without performing any rerun or PR mutation.
