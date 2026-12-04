# Design

## Context

See proposal.md for motivation. `GROUP_PRIORITY` in `src/features/agents/main.js` currently contains blocked, working and done. The header computes recognized states from group members and normalized live descendants, then routes the winner through the existing `statusSlot`. Idle row rendering already exists. The canonical workspace spec explicitly excludes Idle and keeps Priority headers indicator-free; this change replaces only the former rule.

## Goals / Non-Goals

**Goals:** Add Idle as the final recognized fallback without adding a rendering branch, slot, token or timer. Preserve PR 169's single-summary geometry and nested/remote coverage.

**Non-Goals:** Changing Priority sorting (`RANK`), Priority headers, child-state normalization, group membership, preferences, count/chevron axes, Spaces or expanded/compact row rendering.

## Decisions

1. Append idle to the header-only precedence list and update its explanatory comments. Reuse `statusSlot` and shared row visuals instead of constructing a new grey-dot implementation. Unknown values remain outside the list. Done+Idle therefore stays green; only lower-priority membership resolves to grey.
2. Keep the existing Priority/expanded suppression. The spec explicitly excludes Priority headers, including Pinned while grouped by Priority, so mirroring Space headers there would be an unrelated behavior change.
3. Extend `agents-grouping` permutations to cover Idle-only, Idle+unknown, unknown-only, Pinned, remote and normalized child Done-to-Idle membership; preserve empty-list behavior. Extend `agents-dot-column` to compare header and row Idle attributes, one-slot structure and fixed count/chevron columns across existing widths/zooms. Retain `header-trailing-column` coverage.
4. Update `tests/features/agents-dot-native.mjs` so current Idle-only groups expect a status slot while a baseline from the parent revision still expects none. Include explicit unknown-only coverage and static grey Idle versus pulsing blue Working at 100%/130%. Preserve synthetic topology and isolated app/Core shutdown in finally; do not touch the live installed desktop.
5. Update README and `docs/TESTING.md` to describe the fourth precedence state and new fixture expectations without rewriting historical proof as if rerun.

## Risks / Trade-offs

- Idle margins differ from Working → reuse `statusSlot`, assert real shared-helper geometry and compare Idle styling directly with rows.
- Newly visible Idle reduces available label width relative to the old idle-only no-slot header → this is the intended existing single-slot reservation; count/chevron axes must not move.
- Baseline proof previously assumes all Idle-only rows are silent → condition native assertions on baseline versus current source rather than dropping the assertion.
- Native screen contention → coordinate directly with other workers before any native run, never via the coordinator terminal. Keep proof/scratch under the crew task folder and stop disposable app/Core instances before reporting.

## Migration Plan

No state or preference migration. Implement only after plan approval; then run the affected targeted CI-plan entries (at least agents-grouping, agents-dot-column and header-trailing-column), the native fixture at 100%/130% with proof outside the checkout, and pinned spec/body validation. No full local suite. Publish through the repository's existing publication path and report immediately without waiting for CI, marking ready or merging. Reverting the isolated precedence change restores prior behavior.
