# Design

## Context

See proposal.md for motivation and the two spec deltas for behavior. This checkout includes the merged quiet-collapse work from PR 129. `main.js` maps saved canonical folds to repository-specific admission epochs, and `aggregate.js` freezes folded presentation while admitting expanded repository batches. Cold publication, pending/fallback latches and the native shown-panel lifecycle interact; inspecting a fold predicate alone is not a reproduction.

Existing `tests/git-quiet-collapsed.test.mjs` already tests direct aggregate calls with mixed repositories, but its saved-fold startup assertions deliberately expect no first-page read or header. Those assertions encode the prior contract and must change. New regressions need the actual shown panel lifecycle, safety/event scheduling and completed mutable facts, not only calls to aggregate.pump.

`main.js` currently passes busy state to the shared Refresh control and independently rejects coordinator clicks while aggregate.busy. The row label group uses `.pr(TRAILING.slot/2)` in pullRow; shared `src/ui/ui.js` defines TRAILING as slot 24, inset 8 and gap 4. Header tools, sidebar section headers, pane/modal headers and other shared consumers derive their positions there. Do not change that shared definition for the row-only request.

## Goals / Non-Goals

Goals: retain coherent warm content; scope read eligibility and invalidation to the affected repository; keep first publication live and bounded; reuse shared admission and existing native pulse feedback.

Non-goals: controller extraction, native changes, deployment, new polling loops, cheap optional folded-count reads, changed pagination/reveal caps, or automatic action replay. Keep folded counts last-known after bootstrap rather than adding count-only work.

## Decisions

### 1. Diagnose mixed-fold starvation with lifecycle regression first

Exercise a shown verified coordinator containing one folded and one expanded repository. Drive actual timer/safety, webhook and manual paths; mutate tasks, checks, stage labels, newly linked PRs and merge state in the expanded repository. Record which latch or publication guard prevents progress, then fix that guard at the smallest repository-local boundary. Cover collapse during pending work and prompt expansion too. Existing direct-controller tests are useful but insufficient evidence of the reported whole-panel freeze. The precise failing guard is not yet confirmed; do not label the owner's suspected pullsDue/coordinator predicate as proven.

Reject a broad aggregate reset or treating any fold as panel invisibility: both would interrupt independent readers and risk the open PR 126 refactor.

### 2. Separate remembered presentation from cold bootstrap admission

Use explicit scope/enable-qualified initial readiness, not the presence of a saved fold or a fabricated header. While cold, normal bounded initial discovery/first-page or task-targeted reads bypass only the fold gate; machine, verification, plugin, route, retry and shared capacity guards stay intact. Retain coherent cold staging. Once initial work settles, publish real nonempty sections/counts with saved folds already applied, or publish the normal empty/error result, and enable bulk disclosure. Keep saved storage unchanged during bootstrap. Restore compatible already-initialized session presentations without unnecessary cold reloading.

Disable both pointer and keyboard disclosure activation during first Loading. For each cold lifecycle state, assert a real pending read/verification task or a scheduled eligible retry; settled failure cannot leave an idle Loading latch. Context/enable retirement invalidates bootstrap work. Newly discovered links after initialization obey saved folds rather than repeatedly bypassing them.

Reject persisting PR counts/inventory or rendering guessed zero headers: those would violate existing bounded session-memory and authoritative-empty contracts.

### 3. One latest fresh manual replacement

Separate Git busy feedback from click admission without changing defaults for other shared Refresh consumers. Retire obsolete queued/subscriber work on a busy click and record one latest replacement demand. Already-dispatched native work may finish; start the fresh replacement after that flight settles rather than creating a concurrent per-click flood. Repeated clicks replace that demand. Revalidate captured scope before dispatch and publication, deliberately bypass equivalent-read coalescing for the replacement where needed, and continue using the facade's shared execution reservations and quiet capacity recovery. The existing native loading pulse remains the working signal, and warm rows remain mounted.

Reject merely removing disabled styling: existing load guards would still ignore clicks, and incrementing generations without a settling latch could flood native processes.

### 4. Git-row-only reduced trailing gap

Measure the complete row's current stage-to-row-right-edge gap, including nested gutters and padding. Derive half that gap in one localized Git row value; the existing label-strip TRAILING.slot/2 padding is the starting point, not a reason to change TRAILING.inset or slot globally. All row variants share pullRow, so pinned, ordinary, coordinator and motion-preview rows use the same derivation. Retain common measured chip width and 18px/74px geometry. State in the implementation report exactly where the final value lives and whether the shared label strip also moves unmanaged pills. Preserve all header and fallback-robot positions.

## Risks / Trade-offs

- Cold bootstrap reads repositories that were previously intentionally deferred → keep it bounded to normal first-load limits, once per cold scope; restore quiet fold gating immediately afterward.
- A retired dispatched native read cannot be cancelled reliably → serialize one replacement, retain shared reservations and reject stale publication.
- Existing tests assert the old folded cold-start policy → change those expectations explicitly and preserve unrelated pin, authority, pagination and cancellation assertions.
- Stage padding is shared with label-strip rendering → use complete-renderer geometry assertions at 100%/130% and report the exact affected consumers; no global header movement.
- Minimal edits may still overlap PR 126 → no controller split or cleanup; keep changes localized and report conflicts rather than bundling that refactor.

## Migration Plan

No persisted schema change or preference rewrite. After approval, push the first two outcomes (mixed-fold progress and cold bootstrap) as soon as their targeted regressions pass; then deliver busy Refresh and spacing in the same draft PR. Update README and applicable architecture/testing guidance with each corresponding outcome. Rollback restores source behavior without removing saved folds. No deployment or live-session mutation is part of this task.
