# Proposal

## Why

Git's entrypoint contains 2,155 lines / 154,019 bytes combining domain orchestration, presentation, native geometry,
reads and actions in one class. That makes every Git panel change risky and makes an intermittent view error hard to
locate, because a render failure is reported only as the whole panel.

The approved plan put a native reproduction of that error first. This worker has only Herdr Core, so no App window
can open (`cannot open windows while headless`). The owner decided to skip the reproduction and deliver the refactor
now, ordering modularization first and recording the view-error work as unverified on a real window.

## What Changes

- Move row, stage and metadata builders out of `main.js` into focused sibling modules that take the View explicitly.
- Move the ordinary list, coordinator list, panel chrome, disclosure and their native geometry into focused modules.
- Move targeted, pending-check, webhook and coordinator reads and frame input capture into focused lifecycle modules.
- Keep `main.js` to lifecycle, owner composition and one-line delegates so existing callers and tests keep working.
- Wrap each panel part in a named render boundary so a failure logs which part failed. Recovery is unchanged: the same
  rethrow, row fallback and single deferred retry. This adds diagnostics; it is not a verified fix.
- Behaviour, native IDs, request counts, labels and settings stay unchanged; existing tests are the parity oracle.

## Capabilities

### New Capabilities

None. This is a behaviour-preserving implementation refactor.

### Modified Capabilities

None. `plugin-integrations` already specifies preserved UI during architectural extraction, diagnosable failures and
bounded rendering. `.openspec.yaml` explicitly skips spec deltas rather than inventing product behaviour.

## Impact

- Primary: `src/plugins/git/mod/main.js` and new siblings under `src/plugins/git/mod/`. The build packages every file
  in that folder into `custom-changes`; no mapping change is needed.
- Tests: hand-linked test VMs (`tests/support/git-scroll-modules.mjs`) load the new modules from source. Source-text
  guards that read `main.js` also read the extracted modules.
- No new dependency, transport, polling loop, host patch, deployment, relay or Core change.
- Label filtering belongs to `git-panel-workflow-labels` and stays out of scope.
- Deferred to follow-up work: the immutable-publication lifecycle, the `pulls.js` split, revision-keyed projections,
  and native before/after timings and screenshots. All of these need a native App window or a larger behavioural change.
