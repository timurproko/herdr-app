# Design

## Delivered scope (revision after review)

Stage one delivered a narrower boundary than decisions 1 and 3 below describe, and this needs the person's acceptance: same-folder retention of the committed, painted list and pin through footer and older-PR reads; one discovery lookup per folder in waves of two on the shared admission; one explicitly passed identity snapshot per ordinary render with no ambient render state; and background agent discovery dispatched from a post-render turn rather than during render. Not delivered: separate repository/selection controller classes, immutable repository/selection publications consumed by pure builders, and moving identity synchronisation, page/targeted/webhook read demand, retiming and notice presentation out of render; those set state the same frame shows, so moving them needs the publication boundary first to keep the UI unchanged. Those remain proposed follow-up work.

## Context

See `proposal.md` for scope and `docs/UI-ARCHITECTURE-REVIEW.md` for findings, baseline source/line evidence, native measurements, cross-panel inventory and the five-PR roadmap. This change implements only stage one after approval and the named prerequisite merges. The review baseline is main `5219874`, re-checked against `36f2766` (PRs 111-124); implementation's visual oracle must be the merged head on implementation day. PR 124 added the shared execution admission this design builds on.

The existing `Publication`, bounded presentation memory, PR row builder, geometry caches, native handles, header kit and action checks are useful pieces. The issue is their ownership and orchestration: ordinary render repeatedly resolves selection and schedules reads, selection admission can mask an intact list, folder changes can reset it, and Git offers one discovery read per agent worktree that, under PR 124's FIFO admission, queues ahead of the selected agent's footer read.

## Goals / Non-Goals

**Goals:**

- Make repository state independent of selected-agent state and geometry; publish atomic immutable presentation.
- Preserve the previous coherent same-qualified-repository list during association/root/page uncertainty and read refusal, committing only the final destination layout.
- Make full ordinary/coordinator render cost bounded independently of unrelated agent population, with fresh dispatch/publication/action checks outside presentation.
- Keep Git's demand on PR 124's shared admission small and ordered: one discovery lookup per qualified folder, bounded background waves, selection reads first; retain existing cadence, exact routing, cooldowns, collapsed-group gating and diagnostics.

**Non-Goals:**

- No second admission queue and no change to `exec-admission.js` or its eight-slot limit.
- No new UI framework, redesigned kit, layout/style/text/interaction change, preference migration, host patch or watchdog change.
- No virtualization, guessed widths, extra per-row probes, cached native trees, new background polling or transcript-wide discovery.
- No Files/Usage/Settings/Spaces rewrite in this PR. No secret payloads, private action replay or generic cross-plugin authority service.

## Decisions

### 1. Split repository, selection and publication ownership

Extract a Git repository controller for qualified facts/pages/cursors and a selection controller for footer/role/branch admission. Both publish to the existing bounded presentation boundary. A prepared topology/role index is a revision-scoped input, not a callback-bearing native tree. Normalize and freeze owned values at publication; do not deep-clone the entire inventory each frame.

Repository identity includes machine, canonical owner/repository, effective credential/read route, inventory provenance and enable generation. Agent selection is a separate revision. Native geometry is separate again. A change in selection alone cannot reset repository facts or pagination. A new folder needs canonical proof; an unverified label/branch is not that proof.

Keep the last committed same-scope source layout while an association resolves, including when geometry refuses motion or keyboard navigation has no press bounds. Once verified, publish the final pin/list layout once. This avoids both cold Loading and an intermediate unpinned target. Existing cold-only renderer tests can still exercise Loading when no committed presentation exists; controller tests must exercise a committed source, not weaken the existing geometry assertions.

Alternative rejected: extend click-motion retention as the cache. Its bounded animation lifetime, pointer geometry and cancellation semantics are intentionally different from repository lifetime.

### 2. Shape Git demand before the shared admission

PR 124 already gives every mod one cross-mod ledger: eight soft reservations, 256 waiting tickets, coalescing of identical in-flight reads, per-consumer retirement, silent capped retry on proven pre-start refusal and no action replay. Stage one uses it unchanged.

AgentLinks deduplicates config/canonical discovery by machine, normalized cwd, effective routing fingerprint and generation for every target kind, removing the `crewPr` branch that skips the shared `folders` map. A due sweep keeps its targets in a Git-local list and submits at most two discovery reads to the shared admission at a time per Git consumer; targets that become obsolete while waiting in that list are dropped without taking a ticket. When a render both changes selection and makes a sweep due, the footer read is submitted first and the sweep waits until the selection resolves or fails. Root/branch, page, target and explicit Refresh reads are submitted directly as today.

A refused read is retried by PR 124; a timeout, failed transport or obsolete reply keeps the last coherent same-repository presentation. GitHub rate cooldowns, `GitReads` per-repository ordering, one-shot manual credit and PR 119's fold-gated admission are unchanged.

Alternatives rejected: a second Git queue (duplicates PR 124), raising the shared limit (moves contention to Core), a priority lane inside the shared admission (changes `host-execution` for every mod; offered to the person as a separate decision), and turning execution saturation into GitHub cooldown.

### 3. Pure cheap render from a committed snapshot

Move controller synchronization, retiming, provider projection, association/feedback derivation, read demand and diagnostics out of render. A renderer receives immutable row/header/work/error/pin facts plus read-only geometry. One top-level theme/zoom/native scroll-handle sampling adapter is acceptable; no native identity lookup per row, provider query, transport, persistence or notification is allowed in the builder.

First preserve the existing row/header element shapes, IDs and callback hit targets. Extract compositions only where necessary to consume the snapshot. Keep `RowPresentations`, current width probes and post-layout changed-only cache updates. Geometry retains the native element lifetime, activation/zoom/style/text keys and stale-callback rejection; repository data refresh cannot discard unchanged native size evidence.

Alternative rejected: pure renderer wrappers that still invoke provider/location helpers internally. The complete-controller counter tests, not function names, enforce the boundary.

### 4. Separate action authority from retained presentation

Render creates inert intent bindings. Activation resolves current terminal/machine/repository/role/verdict and same-home membership, then rechecks after any asynchronous yield. A retained source, session cache or frame topology is never read/focus/write authority. Header holds, coordinator identity, source generations, exact remote routing, quiet obsolete reads and row-local diagnostics remain authoritative.

Keep the watchdog, component markers, real native fallback and one deferred retry. Unexpected failures remain visible and diagnosable; performance work must not make render exceptions quiet.

### 5. Budget and parity are delivery gates

For 9–15 rich rows: warm median target ≤10ms, p95 ≤20ms; every sampled cold/warm/growth complete frame ≤35ms. Existing larger capped coordinator batches target p95 ≤25ms, max ≤35ms. Keep the 50ms watchdog, 60-PR/100-item coordinator cap, ordinary paging and frozen row/probe/operation budgets unchanged. Report every failing sample and nominal margin; completed construction is not native paint latency.

Use unchanged geometry/interaction tests plus new full-controller read/admission/publication tests. Run the review's native ordinary/coordinator/navigation/refusal/growth matrix three serial repetitions per cell at 100/130%, with real production location/provider helpers. Separate instrumented profiling from uninstrumented acceptance. Before/after captures use identical synthetic data and merged-baseline style/motion, including hover/focus and native input where applicable. No full local suite.

## Risks / Trade-offs

- **Stale presentation becomes stale authority** → independently validate each dispatch, result consumer and action after yields; tests revoke identity during held reads.
- **Waves delay discovery** → background labels may resolve a little later than today under load; selection and explicit reads wait less. Counted tests through the real admission prove both bounds.
- **Holding layout shows a prior pin briefly** → retain the coherent source, not a falsely resolved destination; publish the final layout atomically and preserve existing acknowledgement/motion guards.
- **More abstraction increases code** → each extracted owner replaces old mutable branches/helpers; no permanent old/new controller switch.
- **Geometry extraction changes tooltips or scroll anchors** → retain native IDs/lifetimes and frozen probes; run unchanged size-change-only/zoom/anchor suites and paired native captures.
- **Desktop noise or profiler changes timing** → keep raw failures, separate profile/acceptance, repeat both zooms and report margins rather than selected medians.
- **Unmerged UI work changes the oracle** → implement only after the named merges; reconcile overlapping #119 and take fresh baseline hashes/captures without restoring planning-head visuals.

## Migration Plan

1. After approval and prerequisite merges, record the new exact baseline and reproduce both symptoms with the retained external drivers and targeted current fixtures.
2. Extract repository/selection/publication ownership behind existing controller interfaces, with retained-source and stale-result tests/docs in the same outcome.
3. Add per-folder discovery deduplication, bounded waves and selection-first ordering on top of PR 124's admission; delete the `crewPr` per-agent discovery branch after counted tests through the real admission pass.
4. Switch ordinary/coordinator rendering to prepared snapshots; remove old render orchestration/repeated projections and preserve row/geometry/action interfaces. Complete unchanged parity tests and the native matrix.
5. Ship only this stage. Later component-kit/other-panel work gets independent PRs/plans using the review roadmap. Roll back a stage via its source/package commit; no saved-value/schema migration or runtime inventory needs undoing.
