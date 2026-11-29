# Proposal

## Why

Settings Updates still exposes a stale host-context exception for Crew after PRs 121 and 124. The row must finish real provider checks safely, report failures quietly, distinguish a missing Trello runtime, and offer Update only from verified availability.

## What Changes

- Repair callback-context ownership throughout plugin discovery, update preflight/action/recheck and passive check scheduling; preserve captured machine identity without retaining a synchronous host context.
- Replace row-level raw errors with short provider/machine sentences, including `Could not check Crew on This computer.` and `Trello is not set up on pc2.` for a positively identified missing runtime.
- Keep Update tied to verified pending evidence, including retained previously confirmed availability, never to a failed or unknown check alone.
- Add strict context-lifetime regressions for local and remote providers, repeated checks, passive checks after an hour, and explicit update failures.
- Preserve verified installed revision suffixes, unchanged descriptions while checking, completion-based Up to date feedback and current scheduling.
- Rename the user-facing labels `herdr-app-custom` to `herdr-custom` and `herdr-app-plugins` to `herdr-plugins` throughout Settings rows, corner update notifications, What's new/tooltips, current docs and tests. Keep revision/commit suffixes unchanged; do not rename repositories, packages, storage keys, update sources or runtime paths.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: Specify quiet plugin failure sentences, missing-runtime wording, callback-safe checks, evidence-only Update availability and consistent display-only update labels.

## Impact

Primary scope: `src/shared/plugins-updates.js`, `plugins-operations.js`, `plugins-update-model.js`, the Settings and workspace-chrome check entrypoints, and Trello runtime-result classification if necessary. Audit the shared execution clock introduced by PR 124 as a possible adjacent contributor, but change it only if the update-path regression establishes a defect there. Extend targeted update/provider/feedback tests and relevant documentation. Include `src/shared/customization-update-model.js`, all current user-facing update label consumers, README.md and label assertions in the display-only rename; do not rewrite historical archived changes. No new dependencies, native patches, deployment, provider installation or automatic write replay.

Real-host reproduction is a prerequisite to implementation validation, not a claim of this plan: this session has no running Herdr desktop, no desktop executable at the documented installation path, and `hc machine ls --json` returns an empty inventory. The supplied screenshot is available, but native reproduction with Crew and pc2 requires access to that desktop/Core environment. No app or server was started during planning.
