# Proposal

## Why

A folded repository can leave expanded Git sections stale, and remembered collapsed sections can strand a cold panel on Loading without usable section headers. The owner also needs an interruptible manual refresh and a smaller stage-chip trailing gap.

## What Changes

- First reproduce mixed expanded/collapsed refresh starvation and saved-all-collapsed cold startup in controller/render regressions, then fix repository-local demand and cold bootstrap publication.
- During first Loading, disable bulk disclosure and complete bounded initial reads before applying remembered folds to real sections and counts; never leave Loading without active work or a scheduled retry.
- Keep collapsed sections quiet after bootstrap while expanded sections continue normal event, timer and manual refresh; expansion requests fresh facts promptly.
- Keep Git Refresh clickable at normal contrast while working; repeated clicks supersede old demand with one bounded fresh replacement through existing shared admission, retaining the pulse.
- Halve the stage-chip-to-row-edge gap with a Git-row-only derivation, preserving common chip width and all header icon positions.
- Deliver the loading/fold fixes first and push them before the refresh and spacing outcomes in the same PR, after plan approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Cold bootstrap before saved-fold admission, independent expanded-repository updates, busy-refresh replacement and stage trailing spacing.
- `workspace-experience`: Narrow Git stage-spacing exception to the shared header-axis contract; other header consumers remain unchanged.

## Impact

Localized changes in `src/plugins/git/mod/main.js` and, only where necessary, `aggregate.js` and Git refresh presentation helpers. Existing `repository-disclosure.js`, `src/ui/ui.js` trailing definitions and shared execution admission remain authoritative; no controller extraction, new scheduler, native patch, deployment or live account changes. Targeted tests extend the real controller/render harnesses, including `git-quiet-collapsed`, cold-loading, refresh and trailing-geometry coverage. Update affected README/development contract descriptions with implementation because current documentation explicitly prescribes pre-read saved folding, disabled busy Refresh and stage alignment on the icon axis. PR 126's controller refactor is outside scope; minimize edits to reduce conflicts.
