# Proposal

## Why

A freshly verified coordinator without a child, remembered display or task PR loses its Git task context and falls back to ordinary folder Git. Its authoritative empty inventory must instead show `No open pull requests`, even while another connected machine has task PRs.

## What Changes

- Preserve the verified empty coordinator task context instead of treating absent inventory as absent scope.
- Keep existing machine, owner/home, native-membership and task-verification checks unchanged.
- Add production-path two-host regressions for empty inventory, coordinator/worker selection, Current/All transitions, pending verification, obsolete replies and explicit holds.
- Preserve ordinary worker Git, All scopes policy, scope preferences and panel layout.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Make authoritative empty coordinator PR scope explicit, including simultaneous-host regressions.

## Impact

The runtime correction is confined to `src/plugins/crew/fleet.js`. Tests update the former no-fleet fallback assertion and add `tests/git-panel-machine-scope.test.mjs`; `docs/FLEET-STATUS.md` records the contract. Git panel controller/rendering files being refactored in PR 192 remain untouched.

The independently reported pc2 task-list leak was not reproduced in the two-host fixture and is not claimed fixed by this change. Its original investigation tasks 1.1–1.2 are moved to the documented follow-up `docs/GIT-SCOPE-FOLLOWUP.md`, pending an owner's native selection/status snapshot. That investigation is outside this PR's completion criteria, as explicitly approved by the coordinator. No native window is available; validation uses targeted tests only.
