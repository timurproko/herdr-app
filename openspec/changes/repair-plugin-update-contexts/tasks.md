# Tasks

## 1. Callback-safe plugin discovery and update execution

- [ ] 1.1 Reproduce the existing failure with real Crew and Trello providers on this computer and pc2 before code changes; record native host version, provider results and screenshots outside the checkout in the crew task folder, or report the unavailable desktop/peer blocker explicitly.
- [ ] 1.2 Add a strict context-lifetime regression that fails on the original code, with distinct expiring parent/callback contexts, local and remote provider checks, a repeated check, delayed admission and the actual passive scheduler callback after one hour; verify failure before the fix and success afterward.
- [ ] 1.3 Replace every expired-context use found in update discovery, preflight, actions, rechecks and completion with its valid callback/task context; audit the shared execution clock only along that path and verify scan/batch cleanup, captured targets, cancellation and no automatic write replay in focused tests.
- [ ] 1.4 Document the context-lifetime regression and native reproduction limits in docs/TESTING.md; verify the documented targeted command runs without requiring the full suite.

## 2. Quiet provider failures and missing-runtime status

- [ ] 2.1 Carry structured runtime-missing evidence from Trello into aggregate rows and render fixed provider/machine check, update and unknown-outcome sentences; verify Crew's local error wording and Trello's pc2 not-set-up wording without matching arbitrary error strings.
- [ ] 2.2 Add renderer/controller regressions for raw and previously persisted host exceptions, missing-runtime results, generic Trello failures, retained old outcomes and partial provider success; verify no raw diagnostic or duplicate failure sentence reaches the row.
- [ ] 2.3 Document concise failure and missing-runtime wording in docs/COMMANDS.md and the targeted scenarios in docs/TESTING.md; verify the row remains usable while the unavailable provider stays unknown or absent as appropriate.

## 3. Verified-only Update action and preserved row feedback

- [ ] 3.1 Apply consistent verified availability rules to discovery publication, preflight/recheck transitions, action targets and dots; verify failed-first-check, malformed error-plus-update result, missing-runtime-only, genuine pending, retained prior pending, offline and authoritative-current cases in focused tests.
- [ ] 3.2 Extend targeted row/feedback regressions to preserve verified revision titles, exact description retention during checking and three-second explicit Up to date confirmation; verify passive, failed and obsolete checks never arm successful confirmation.
- [ ] 3.3 Document verified pending evidence and legitimate retained Update behavior in docs/COMMANDS.md; verify targeted plugin/controller/model/feedback tests only and repeat read-only native provider checks when the real desktop/pc2 environment is available, recording remaining gaps without deployment or provider updates.

## 4. Consistent display-only update labels

- [ ] 4.1 Rename displayed `herdr-app-custom` to `herdr-custom` and `herdr-app-plugins` to `herdr-plugins` in the models and every existing user-facing consumer, including Settings, corner update notifications, What's new and tooltips; verify the new names appear with unchanged verified version/commit suffixes and unknown provenance adds none.
- [ ] 4.2 Update focused row/model/runner/marker and applicable notification/tooltip tests for the new display labels; verify repository names, package names, storage keys, update sources, runtime paths, update actions and existing notification behavior are unchanged.
- [ ] 4.3 Update README.md and current docs/COMMANDS.md, docs/PLUGIN-UI.md, docs/TESTING.md and any other current display-name documentation; verify a repository search leaves no old user-facing labels outside intentional before/after explanations or historical archives, without renaming actual project identifiers.
