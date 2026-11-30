# Proposal

## Why

Git's always-visible Refresh differs from the other header tools, and the reported bulk fold immediately reverses itself. Coordinators also need an optional repository-wide PR view without losing the existing task-linked default or adding more toolbar buttons.

## What Changes

- Reveal Git Refresh on header hover using the existing panel tools' styling, geometry and animation, retaining the shared manual refresh feedback and real fresh-read demand.
- Replace the standalone bulk-disclosure icon with one three-dots options button and the existing Agents/Spaces menu surface and rows. The menu offers the next Collapse all / Expand all action, plus coordinator-only checkable scope rows.
- Reproduce and fix the fold reversal at its actual event/state boundary; bulk disclosure acts once, survives refresh and retains individual exceptions until the next bulk action.
- Default to **This agent's pull requests**, meaning today's verified coordinator-home task-linked inventory, not a GitHub author filter. Remember **All pull requests** as client-local view state.
- Define **All** as repository-wide Open/Draft and Closed/Merged PRs, regardless of author or Crew task, in the canonical GitHub repositories represented by the verified home's task/worker PR links. Include repositories hidden by the current Open/Closed filter; do not scan unrelated registered idle projects or other homes/machines. Fetch ten per repository for the selected tab, then cursor-page on demand.
- Preserve existing captured-source, fold, visibility, permission, read-backoff, row-rendering and worker-navigation boundaries. Add no robot toolbar button, new information notices, repository shortcuts or automation authority.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: shared Git options menu, durable scope selection, repository-wide coordinator inventory and hover-revealed Refresh while preserving disclosure and read safety.
- `workspace-experience`: the replacement Git options control retains the shared header trailing axis.

## Impact

- `src/plugins/git/mod/main.js`, disclosure persistence and coordinator read/presentation integration; a focused repository-page coordinator owner reuses existing `pulls.js` reads instead of duplicating GitHub queries.
- Existing `src/ui/ui.js` menu/button/reveal primitives and Agents/Spaces menu patterns; `customization.json` / Git `panel.json` only if packaging needs new owned files.
- Targeted Git disclosure, bootstrap, refresh, coordinator, request-budget and geometry regressions; relevant README and architecture/testing/request-budget descriptions during implementation.
- No new dependency, native patch, host/Core write, companion, credential change or deployment is proposed. The all-scope budget is one Open page plus at most one check-detail operation per repository; a cold Closed page needs up to three operations. Full bounds and current filtering evidence are in `design.md`.
