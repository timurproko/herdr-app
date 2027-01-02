# Proposal

## Why

The Herdr upstream sync publishes only after a successful hosted no-write probe of the current migration workflow and tool files, named by `HERDR_UPGRADE_PROBE_RUN_ID`. Every accepted Herdr migration changes those files, so each such merge stops the nightly sync at its gate until someone runs a new probe and records its run ID. The Herdr 0.1.21 migration did exactly that: the next scheduled run failed at the gate and proposed nothing.

## What Changes

- The gate and the writer accept the newest successful hosted no-write probe of this workflow on the default branch whose migration files match the current ones, manual or scheduled. The recorded run ID stays the manual activation and must still be a valid one.
- When no such probe exists, a scheduled run, or a manual publish run without refresh or version overrides, renews it: it runs the hosted no-write probe instead of an evaluation and publishes nothing. The next run publishes.
- A run with refresh or version overrides cannot renew; it fails and says a plain default-branch run renews the probe.
- Update the proposal documentation and the herdr-release-migrations spec.

## Capabilities

### Modified Capabilities

- `herdr-release-migrations`: adds an activation probe renewal requirement.

## Impact

- `tools/publish-herdr-upgrade.mjs`, `.github/workflows/herdr-upstream-sync.yml`, `tests/herdr-upgrade-publish.test.mjs` and `docs/HERDR-UPGRADES.md`.
- No repository variable changes. `HERDR_UPGRADE_PROPOSALS_ENABLED`, `HERDR_UPGRADE_PROBE_RUN_ID` and `HERDR_UPGRADE_FREEZE_UNTIL` keep their meaning.
- The first run after a merge that changes the migration files publishes nothing; the run after it does.
