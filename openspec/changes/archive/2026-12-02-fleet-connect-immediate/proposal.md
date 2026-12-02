# Proposal

## Why

A coordinator's first worker space can paint as a top-level row before later attaching, even with fleet attachment enabled. Existing pending-arrival handling requires a previously saved fleet pair, which does not exist for a coordinator with no children; it also has no bounded fallback for unresolved provisional spaces.

## What Changes

- Recognize a new Crew automatic space for presentation deferral before its first expanded-sidebar paint, including the first worker without saved attachment history.
- Keep combined, per-project and internal self slots machine-qualified; never infer attachment from a display name or grant authority from a provisional candidate.
- Publish successfully verified rows only inside the coordinator block; preserve folds, native indices, selection and compact badges.
- Release unresolved new rows after a three-second arrival budget, without restarting that budget on partial metadata, retries or refreshes. Existing verified children remain attached through uncertainty.
- Use the existing Spaces lifecycle for bounded arrival verification and fallback; preserve attachment-off behavior and normal healthy polling.
- Add actual-renderer regression coverage for local/remote and both placement modes, plus delayed task publication, failure, stale replies and fallback.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Extend coherent connected-child arrival to first workers without display history and add an explicit bounded provisional-row fallback.

## Impact

Primary source: `src/plugins/crew/fleet.js`, existing Crew/registry contribution boundary and `src/features/spaces/main.js`. Extend `tests/spaces-child-arrival.test.mjs` and adjacent focused fleet fixtures; update README and applicable architecture/testing documentation. No native patch, Core document change, new dependency, Crew change, live deployment or session manipulation.

Read-only investigation already reproduced the defect in the full Spaces renderer for local/pc2 combined and per-project first workers. See design.md for source evidence and the Crew publication sequence. This is a plan only; implementation requires approval.
