# Design

## Context

The person withdrew the multi-indicator design in PR 169 and explicitly requested one bulb. Main's header reduces members through `RANK` (`blocked > done > working > idle`), causing Done to conceal Working. Priority sorting legitimately uses that rank and must not change. The earlier implementation's repeated slots and shortened name width are withdrawn too.

## Goals / Non-Goals

**Goal:** A single truthful header indicator with Needs you above Working above Done, retaining main's original geometry and all approved Pinned/remote/nested coverage.

**Non-goals:** Multiple indicators, a new layout, changing Priority ordering or held-Done behavior, showing Idle, changing the Needs you tile, native/session operations, new timers or shared UI changes.

## Decisions

### Separate header precedence from Priority rank

Collect actual member states and existing normalized live descendant states into a set. Find the first present value in `blocked, working, done`; never use this sequence to sort agent rows. Thus Blocked always selects the existing attention tile; otherwise any Working selects one blue bulb; otherwise at least one Done selects green. Done+Idle remains green, Idle-only and unknown-only groups remain silent. Children keep `kidStatus` normalization: Error becomes Blocked; child Done becomes Idle. Parent folds do not erase hidden running states, and counts retain their original root-member meaning.

This applies only to collapsed Space/Pinned headers. Keep the existing Priority-header and expanded-header suppression. Exact-name groups combine machines as before, and remote rows retain their existing machine labels.

### Restore the exact one-slot renderer

Render `statusSlot(t, {status: top}, true)` once with the original `agent-group-status-<group>` identity. Remove the multi-slot wrapper and status-qualified slot IDs. This retains the 14px Needs you tile or shared 7px bulb centered in one 16px by 20px nonshrinking rail. The existing metadata row has exactly status/count/chevron, with shared `TRAILING.gap = 4`; count/chevron each remain 24px. Name width, truncation, inset, hover, whole-row activation and 28px height return to main's geometry. No slot growth or additional reservation remains.

Working still delegates through the unchanged shared bulb: native 1100ms ease-in-out opacity 0.25 to 1, without new timers or motion-policy overrides. Spaces uses a separate machine-connection renderer and remains untouched.

### Regressions and native proof

Update `agents-grouping` to cover permutations and repeated states for Working+Done, all Done, Done+Idle, Blocked with Working/Done, Idle-only/unknown, Pinned, remote/merged membership and normalized descendants under parent folds. `agents-dot-column` asserts one indicator only, exact original 16px slot and name width, no wrapper expansion, original count/chevron rails, retained tile styling and native pulse at 100%/130%. `header-trailing-column` retains whole-renderer comparison with Spaces and shared-inset/gap mutation.

Re-run the same ten affected source entries from `ciTestPlan('win32')` with CI VM flags and isolated home/temp: agent-rename, agents-dot-column, agents-grouping, empty-state, git-tab-typography, header-trailing-column, plugin-ui-contract, sidebar-compact-items, sidebar-options and spaces-worktree-layout. The searched Agents mock/import inventory remains applicable; no new shared exports are introduced.

Update `tests/features/agents-dot-native.mjs` so baseline and current render the same snapshots and both assert the original one-slot geometry. Add explicit all-Done and Done+Idle groups and a nested Working phase. Capture before/after at 100%/130% for Working+Done (green before, one pulsing blue bulb after), all Done, Needs you cases, Idle-only, long names, Pinned, remote/merged members, nested children and expanded neighbors. Observe native slot/count/chevron bounds and screenshots; compare long-name width with main's layout. Retain all pictures, pixel samples, logs and receipts in the crew task folder outside the checkout. Verify App/Core shutdown for every run. Do not claim an OS reduced-motion-setting test unless actually exercised.

## Risks / Trade-offs

- Reusing `RANK` would move Done back above Working or change Priority sorting → a separate header-only priority sequence and state-order permutations.
- Remaining multi-slot nodes could steal name width even with one visible bulb → exact child-count, 16px slot and equal-name-width assertions plus before/after native bounds.
- Existing archived acceptance still describes the withdrawn design → leave its digests bot-owned, validate re-finalization through the trusted read-only path and let delivery regenerate acceptance/canonical specs after the single publication push.

## Migration Plan

No preference or data migration. Publish the correction on top of the existing finalization commit, not by reverting it. The delivery bot re-finalizes the updated archive and regenerates canonical specs/acceptance. Keep the earlier multi-indicator proof as superseded history; the new report points only to current single-indicator proof. Never merge as part of this task.
