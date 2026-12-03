# Proposal

## Why

Git currently invents a neutral Build chip for an unlabelled PR when a verified live ship/fix owner exists. The person wants GitHub's assigned managed labels to be the only source of stage chips; the existing specification explicitly requires the unwanted fallback, so this is a planned specification change.

## What Changes

- Remove the displayed no-managed-label Build fallback for every PR state and row variant, including Draft plans, pinned/held views, coordinator rows, motion previews and cached rows.
- Preserve managed Build/Review/Approved/Ready names, documented aliases, current Build rounds, guarded owner/reviewer navigation and neutral colours for real managed labels whose colour is missing or invalid.
- Keep existing guarded related-agent robot navigation available without synthesizing a stage. No eligible agent means no robot or reservation.
- Keep fixed row heights and shared trailing alignment: ordinary-only label groups retain their icon-axis edge, managed stages retain their reduced gap, and label-free metadata has no empty placeholder.
- Update affected tests, native fixtures and owner documentation, including a no-managed-label regression and disposable before/after screenshots at 100% and 130%.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Make managed stage projection depend solely on assigned labels and constrain round metadata to captions of an assigned Build stage.

## Impact

The primary implementation boundary is `src/plugins/git/mod/main.js` (`stageDescriptor`, row presentation and shared interactions), with the existing aggregate target/row presentation caches and robot path audited for fallback dependencies. Affected coverage includes `tests/git-stage-chips.test.mjs`, related geometry/colour/tooltip/navigation/cache tests, and `tests/features/pr-stage-native.mjs` plus its contract tests. README and relevant testing/architecture guidance must agree with the new contract. No GitHub writes, new requests, dependency changes, native host patches or live desktop deployment are proposed.
