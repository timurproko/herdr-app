# Proposal

## Why

The Herdr upstream sync runs nightly but opens no proposal while publication is not activated, and the repository-local `🤖 Skip` label lets a closed proposal silently suppress a release. Every new Herdr version should reach a proposal, and a closed proposal should be proposed again rather than skipped.

## What Changes

- Remove the `🤖 Skip` label: its creation, its reading in the publisher and report modules, the skipped reuse action and the manual-override branch that existed only for it.
- A migration proposal closed without a merge is reopened by the next scheduled run on its existing branch, unless a newer App or Core release has its own proposal. Reopening never creates a duplicate.
- Remove the `EXACT_VERSION_OVERRIDE` workflow variable; its only reader was the removed manual branch. The `app_version` and `core_version` inputs still evaluate an exact version.
- Update the proposal documentation and the herdr-release-migrations requirement for freeze and closed-proposal controls.

## Capabilities

### Modified Capabilities

- `herdr-release-migrations`: the skip-label requirement becomes a freeze and closed-proposal requirement.

## Impact

- `tools/publish-herdr-upgrade.mjs`, `tools/herdr-upgrade-report.mjs`, `.github/workflows/herdr-upstream-sync.yml`, their tests and `docs/HERDR-UPGRADES.md`.
- Hosted activation: the no-write probe proves the workflow revision, so it must run again after this change merges, before `HERDR_UPGRADE_PROBE_RUN_ID` and `HERDR_UPGRADE_PROPOSALS_ENABLED` are set.
- Freeze variable `HERDR_UPGRADE_FREEZE_UNTIL` is unchanged.
