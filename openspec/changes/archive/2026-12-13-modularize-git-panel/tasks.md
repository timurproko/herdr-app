# Tasks

Revised after approval (owner decision, 2026-12-13): the native reproduction gate is skipped because this worker
has only Herdr Core and cannot open an App window. Modularization comes first; the view-error work comes last, is
limited to diagnostics boundaries, and is recorded as unverified on a real window. Groups match the draft PR's four
Implementation outcomes in order.

## 1. Row, stage and metadata builders in focused modules

- [x] 1.1 Move the pull-row, lower-line, task/check widget and label-pill builders into `pull-row-view.js` with explicit View input; keep native IDs, caches and the row-local fallback unchanged.
- [x] 1.2 Move stage/verdict chips, the stage-width probe and guarded related-agent commands into `stage-controls.js`; actions keep re-resolving live targets when invoked.
- [x] 1.3 Move shared module-level constants and helpers into `view-shared.js` so the entrypoint and extracted modules share one definition and the same symbol identities.
- [x] 1.4 Run the row, stage, geometry, budget and context-menu tests unchanged; hand-linked test VMs load the new modules from source.

## 2. List, coordinator, panel chrome and disclosure in focused modules

- [x] 2.1 Move the ordinary selection projection into `pull-selection.js` and native scroll geometry into `ordinary-scroll.js`.
- [x] 2.2 Move the ordinary list body, messages and read-notice footer into `ordinary-list-view.js`, and repository headers/display names/paging into `repository-header-view.js`.
- [x] 2.3 Move the coordinator window/reveal/anchor geometry into `coordinator-viewport.js` and the coordinator tree, enrollment and setup footers into `coordinator-view.js`.
- [x] 2.4 Move ordinary panel chrome and PR menu into `panel-view.js`, and repository disclosure tokens/options into `disclosure-controller.js`.
- [x] 2.5 Run the ordinary/coordinator list, scroll, reveal, disclosure, options, enrollment, empty-state and UI-contract tests unchanged.

## 3. Read lifecycles in focused modules

- [x] 3.1 Move the selected-PR targeted read and pending-check fallback into `targeted-reads.js`.
- [x] 3.2 Move webhook subscription and dirty/catch-up refresh into `webhook-reads.js`.
- [x] 3.3 Move coordinator reconciliation/loading projections into `coordinator-sync.js` and frame input capture/entry projection into `panel-input.js`.
- [x] 3.4 Add a module guard: extracted modules never import the native `herdr` module directly, each stays within 400 lines/30KB, and `main.js` keeps only lifecycle, owners and one-line delegates.
- [x] 3.5 Run the refresh, entry, webhook, safety-paging, request-budget, fleet and pinned-refresh tests unchanged; record before/after source sizes in `docs/GIT-RENDER-BUDGET.md`.

## 4. Named render boundaries (view error unverified on a real window)

- [x] 4.1 Render the ordinary header, Open/Closed strip, list region and coordinator list inside named `framePart` boundaries, so a render failure logs the failing part without changing rethrow, row fallback or the single deferred retry.
- [x] 4.2 Add a regression that injects a failure into each named part and asserts the logged component and unchanged recovery.
- [x] 4.3 Record in `docs/GIT-RENDER-BUDGET.md` and the PR that the intermittent view error was not reproduced, that this change only improves its diagnostics, and what to check on a real App window.
