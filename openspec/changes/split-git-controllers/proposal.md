# Proposal

## Why

PR #120 delivered navigation retention, discovery waves and explicit frame identity capture, but deliberately left repository/selection ownership and read demand inside Git's roughly 2,100-line view. Complete that boundary as a Git-only refactor: drawing a frame must not advance controllers, and moving reads must not expose an idle Refresh frame during context changes. Native render keeps its existing frame-recovery instrumentation and may additionally request one coalesced controller turn on identity mismatch; pure catch-up projection covers the frame until that turn publishes. These are the only two named effect categories; neither admits controller work.

## What Changes

- Introduce independent repository and selection controllers publishing immutable, identity-qualified value snapshots, with an atomic admission/publication barrier that preserves existing busy feedback before deferred transport starts.
- Move root/page/targeted/webhook/check demand, notice synchronization, retiming and coordinator preparation out of Git rendering into lifecycle/effect owners; preserve shared execution admission, quiet folds, discovery waves and all current cadences.
- Split ordinary/coordinator list builders, PR-row builders, geometry/motion and guarded actions by responsibility. Reduce `main.js` to lifetime/composition wiring, rather than transferring its methods wholesale to another large controller.
- Keep every existing visible and interaction policy, including same-folder painted-pin retention, the current unknown-new-worktree Loading rule, disabled static Refresh and native motion. No new UX, framework, queue, poller, watchdog override or persistent schema.
- Include the two review follow-ups: reuse captured machine availability for synchronous remote webhook eligibility, and explicitly correct the historical 100% timing attribution while reporting new exact-head before/after evidence.
- Deliver one PR in five ordered, independently reviewable implementation outcomes. This PR is not complete after extraction alone: the pure-consumer switch and native gates are mandatory. No implementation is authorized by this planning commit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: strengthen Git's publication-consumption contract: coherent read-admission feedback, effect-free repeated frame consumption, and stable immutable publications that never confer action authority. Existing visual/navigation/disclosure requirements remain unchanged.

## Impact

- Authored Git modules under `src/plugins/git/mod/`, their existing aggregate/AgentLinks/notices/webhook adapters, packaging declarations as needed, targeted test support, and Git ownership/testing/render-budget documentation.
- Existing `Publication`, `PresentationMemory`, `RowPresentations`, `PinSwap`, `SidebarScrollState`, `AggregatePulls`, `GitReads` and the shared host facade remain foundations, not replacements with parallel state stores.
- New controller contract tests and full-frame guards complement unchanged interaction/geometry suites. `tests/sidebar-refresh.test.mjs` remains byte-for-byte unchanged.
- Synthetic native fixtures at 100% and 130% provide fresh before/after measurements and visual/input evidence; all accepted matrix cells require p95 <=20ms, max <=35ms and no interrupted frames. No full local suite or live desktop/account/terminal mutation.
- No changes to `exec-admission.js`, its eight shared reservations, Core/App binaries, other panel designs, saved preferences or private authentication/runtime state.
