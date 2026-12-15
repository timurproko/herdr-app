# Proposal

## Why

The coordinator's own colour menu writes only the coordinator's preference, but currently refuses the choice while Crew is reconciling its workers. People should be able to recolour an existing space from its own palette without waiting for unrelated fleet verification.

## What Changes

- Accept a direct swatch or Automatic choice against the menu's captured native space ID and machine while that space still exists there, even when workers come or go.
- Keep fresh verification and stale-menu refusal when an attached child's palette would write to the captured coordinator. Never redirect an open palette to a different target.
- Keep attached children visually inheriting the coordinator's badge colour, without changing their saved colours or Automatic settings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Distinguish direct colour choices from retargeted choices and specify the live source identity check.
- `plugin-integrations`: Clarify that remembered attachment cannot authorize a colour write to a different space; direct colour is independent of remembered Crew identity.

## Impact

The existing Custom space menu, focused synthetic menu and badge regressions, and the documentation of fleet colour behaviour. No new host APIs, Crew status contracts, persistence formats, deployment or native changes.
