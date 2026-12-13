# Proposal

## Why

Git's entrypoint still contains 2,155 lines / 154,019 bytes combining domain orchestration, presentation, native geometry and actions after the earlier repository/selection extraction. Intermittent view failures need an evidence-backed root-cause correction, not another retry or banner suppression, while finishing the deferred lifecycle/render separation without changing the panel.

## What Changes

- Establish a current-head error reproduction and regression, distinguishing caught JavaScript exceptions, uncatchable native render interruptions and abandoned asynchronous reads. Preserve genuine failure diagnostics and the existing bounded recovery.
- Finish the independent lifecycle boundary: coordinator/provider preparation, notices, target/webhook/safety demand, disclosure and completion-driven publication leave tree construction. Keep existing repository, selection, aggregate and All-page owners, shared execution admission and read cadence.
- Extract small value-driven panel, list, row and metadata builders, separate geometry lifetimes and captured action adapters. Reduce `main.js` to composition, not a renamed monolith or prototype mixin collection.
- Separate `pulls.js`'s read policy, reader, queries, fact ordering, safety scheduler and pure row model behind a temporary re-export-only compatibility surface.
- Reuse stable value projections and changed-only publication to avoid repeated inventory scans, unnecessary rerenders and refetches; retain fresh post-yield and action-time authorization.
- Record exact before/after source sizes, native complete-turn and builder timings, native collection/request counts and visual/input parity at 100% and 130%.

## Capabilities

### New Capabilities

None. This is a behavior-preserving implementation refactor and restoration of existing error-free refresh requirements.

### Modified Capabilities

None. `plugin-integrations` already specifies preserved UI during architectural extraction, routine refresh without interrupted-render fallback, diagnosable failures, independent publications, bounded rendering and read/authority rules. These remain the acceptance contract; `.openspec.yaml` explicitly skips new spec deltas rather than inventing product behavior.

## Impact

- Primary: `src/plugins/git/mod/main.js`, `pulls.js` and new focused siblings; composition with existing controllers, `TaskReveal`, `PinSwap`, `PaintedLayout`, notices and registry provider contributions.
- Packaging: existing Git panel/build mappings and targeted harness import maps as needed; stable `custom-changes`, native element IDs, shared keys and preference formats remain.
- Coverage: focused error/lifecycle/publication/geometry/read-budget fixtures, dependency-boundary guards and disposable native refresh/entry/render fixtures. Details, baseline inventory and evidence limitations are in `design.md`.
- No new dependency, transport queue, polling loop, host patch, deployment, account/credential operation, relay change or Core automation change.
- Label filtering belongs exclusively to `git-panel-workflow-labels`. If that task lands first, incorporate its approved result before implementation and use it as the behavior/parity baseline; do not edit or revert its filtering decisions here.

Planning only: publish this complete draft plan and stop for approval. No implementation or native performance improvement is claimed by this proposal.
