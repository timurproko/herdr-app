# Design

## Context

See `proposal.md` for motivation. `src/features/agents/main.js` owns its group-header renderer; it currently reduces `g.members` through `RANK` (`blocked > done > working > idle`) to one `top` value. Its `!open && !byPriority && top !== idle` condition suppresses Priority and Idle summaries. Pinned uses this same header; exact-name Space groups combine machines. Live children are displayed through `tree()` and `kidStatus()`; the current header reduction does not consider them.

Observed geometry in `src/ui/ui.js`: `TRAILING.gap = 4`, `U.icon = 16`, `U.statusSize = 7`, centered count width 24, disclosure target width 24. Group metadata is `flex_none` with the shared 4px gap. Header right padding derives from `trailingInset(U.insetControl, 8)`. An existing single dot is centered in a 16px status slot, not placed directly against the count. The current Working bulb is a native 1100ms ease-in-out opacity loop from 0.25 to 1; Done/Idle are static shared bulbs. Blocked currently uses a compact exclamation tile in the group summary.

Spaces does not call the Agents group-header renderer. `src/features/spaces/main.js` uses `sidebarSectionHeader` for machines, with a connection-ready dot and plus/disclosure controls, not agent-state aggregation. Shared trailing tokens align those controls with Agents; their behavior must not change.

## Goals / Non-Goals

**Goals:** Make all recognized hidden states visible with bounded presentation work (at most four dots), preserving trailing axes and the existing motion path.

**Non-Goals:** Changing status inference, rank/held-Done semantics, grouping, native selection, count semantics, sub-agent folding, Spaces behavior, shared animation primitives, preferences, services or host binaries. No real terminals, credentials or installed-home deployment are needed.

## Decisions

### 1. Separate summary order from priority ranking

Gather a set of actual member statuses plus existing normalized live descendant statuses. Filter a fixed `blocked, working, done, idle` sequence against that set; unknown values add no new state. Do not reuse or reorder `RANK`: priority ordering and hold behavior are independent. Descendants use `kidStatus` as their own rows do, including Error-to-Blocked and Done-to-Idle; parent folds do not erase hidden running states. Counts continue counting the existing top-level group members.

Apply the result to every collapsed group, including Pinned and Priority. This intentionally adds neutral dots to Idle-only headers and summaries to Priority headers, whose old suppression would conflict with the requested uniform rule. Actual Idle remains Idle even if existing priority hold keeps its row in Done. Reject keeping one dominant state because that recreates the reported hidden-running problem; reject one dot per agent because it is unbounded and duplicates information.

### 2. Reuse shared bulbs in fixed rails

Use `statusBulb` directly for header states, centered in nonshrinking `U.icon`-wide, 20px-high slots. Thus Blocked is an attention-coloured 7px bulb, not the agent-row badge. Leave `status()`/`statusSlot()` and ordinary agent/sub-agent/rail rows unchanged. Reuse the native Working loop rather than copying animation constants, introducing view timers or overriding host motion policy.

### 3. Grow the existing trailing cluster to the left

Append the ordered status slots before the existing 24px count and 24px passive chevron in the same `flex_none` metadata row using `TRAILING.gap`. Each additional slot consumes `16 + 4 = 20` logical pixels to the left (26 at 130%); the slot-to-slot edge gap stays 4px (5.2 at 130%), matching existing trailing layout. Painted 7px bulbs remain centered in their original 16px rails, so the visual bulb-to-bulb edge gap is 13px at 100%; do not confuse it with the 4px slot gap. Preserve count/chevron end anchoring, right inset, 28px row height and label `flex_1/min_w(0)/truncate`. No variable-width badge, wrapping cluster or absolute positioning.

Keep the current status-container identity where useful and give individual state slots stable status-qualified IDs. Avoid changing shared UI exports so strict mock fixtures do not acquire a new unrelated dependency.

### 4. Extend the existing render and native fixtures

Production-render-tree coverage belongs in `agents-grouping` (membership, state dedup/order, folds, modes, nested/remote) and `agents-dot-column` (geometry at both zooms, zero/one/many dots, long labels, digit transitions, unchanged single-dot and compact paths). Add shared-token mutation assertions so a hardcoded 4px implementation cannot pass. Compare complete Agents and Spaces trailing axes through `header-trailing-column`, retaining its panel-gutter compensation.

Fixtures referencing Agents found during planning: `tests/agents-grouping.test.mjs`, `agents-dot-column`, `agent-rename`, `empty-state`, `git-tab-typography`, `header-trailing-column`, `plugin-ui-contract`, `sidebar-compact-items`, `sidebar-options`, and `tests/regression/test.mjs`. The grouping fixture partially mocks `ui.js`; check all these loaders before finalizing runtime edits, updating only necessary mocks without weakening assertions.

Select the applicable source/packaged entries from `ciTestPlan('win32')` rather than running the full suite. Planned slice: agents-grouping, agents-dot-column, agent-rename, empty-state, git-tab-typography, header-trailing-column, plugin-ui-contract, sidebar-compact-items, sidebar-options, spaces-worktree-layout, plus the mapped packaged regression entry if its Agents contract is affected. Execute using CI's VM flag, correct packaged/source cwd, rebuild before packaged tests, disposable home/temp isolation and `.artifacts/` prelude. No shared `ui.js` change is intended; if needed, re-evaluate its direct consumer/mock inventory before expanding scope.

Adapt the existing opt-in `tests/features/agents-dot-native.mjs` rather than trusting its current proof: it hardcodes 130%, uses in-checkout output and seeds the retired fold set instead of current `groupFolds`. Add verified executable selection, explicit output/zoom/baseline controls, proper group folds, native measurements and finally-based isolated App/Core shutdown consistent with the newer sidebar native runners. Use production Spaces and Agents side by side or stacked, synthetic local/pc2 topology, no live terminal/workers. Baseline/current use the same synthetic snapshots and fixture logic.

Capture before/after at 100% and 130% for Working+Done, repeated single status, Blocked+Working+Done, four states including Idle, long names, Pinned, Priority, remote merged members and nested children, with expanded/no-summary neighbors and 1/10/100 count columns. Record native count/chevron/status-slot bounds and pulse samples; inspect actual pictures for clipping and earlier name truncation. Preserve host reduced-motion handling through the unchanged shared bulb path and test animation delegation; do not claim a native OS reduced-motion observation unless actually exercised. All pictures, disposable homes, logs and receipts go in `C:/Users/tprokopiev/.crew/tasks/agents-group-status-dots`, outside the checkout. Stop every started App/Core/server before reporting.

## Risks / Trade-offs

- Four dots shorten long labels by up to 60 additional logical pixels relative to one dot → fixed metadata rails and truncation tests at narrow widths; never shrink or wrap the count/chevron.
- Idle and Priority headers previously had no dot, and Blocked used an exclamation tile → explicitly documented uniform-dot compatibility choice for plan approval, without changing ordinary rows.
- Descendant status inclusion must not double-count separately listed children or conflate remote addresses → set deduplication and exact-address existing tree/normalization, with nested/remote fixtures.
- Synthetic render trees cannot prove native placement or pulse visibility → paired disposable-host screenshots and native bounds at both zooms after approval.
- Legacy native fixture has stale isolation/folding assumptions → repair the proof setup, never production preferences or real sessions.

## Migration Plan

No stored format or preferences change. Deliver canonical source and its tests/docs through normal customization packaging after approval. Rollback restores the prior customization revision; existing group and sub-agent disclosure choices remain readable. This planning PR contains no implementation and requires approval before those edits or native proof runs.
