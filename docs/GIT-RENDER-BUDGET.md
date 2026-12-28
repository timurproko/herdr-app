# Coordinator Git mounted-render budget

## Correctness before virtualization

Herdr's native scrollbar can drag or track-click without delivering a JavaScript
scroll notification. A spacer window can therefore expose blank space. Coordinator
Git no longer virtualizes: every revealed row in an unfolded section stays mounted.
Wheel, thumb drag, track click and keyboard scroll always traverse real content.

The list reveals ten presentation items initially, then ten more on a received
near-bottom wheel, pointer-over-list or size event. An unfolded boundary header
waits for its first row or visible notice on the next reveal; empty sections never
consume a presentation slot. Intentional folds keep their eligible headers. A guarded one-shot post-batch
layout check fills a viewport that still does not overflow; it is not polling.
Consumed native scrollbar input can delay reveal until the next received event.

## Measured safe cap

The rich fixture includes two repositories, a notice, 74px Closed rows, robots,
tasks, checks, two labels and review decisions. Uncapped native measurements show
27.8ms cold / 24.4ms warm at 100 mounted rows. **The below-20ms target at 100
mounted rows was not met.** Cold 200 rows interrupted in all five attempts;
warm 200 rows averaged 45.8ms. Complete current samples (milliseconds):

| Mounted PRs | Cold samples | Warm pure-cache samples |
| --- | --- | --- |
| 30 | 7, 9, 8, 8, 9 (mean 8.2) | 7, 8, 8, 7, 5 (mean 7.0) |
| 60 | 15, 16, 15, 14, 14 (mean 14.8) | 15, 14, 16, 15, 13 (mean 14.6) |
| 100 | 27, 31, 28, 27, 26 (mean 27.8) | 27, 24, 24, 24, 23 (mean 24.4) |
| 200 | interrupted ×5 (no complete sample) | 47, 46, 48, 43, 45 (mean 45.8) |

Pretending that a window solves the host notification gap is not acceptable.

The measured safe fallback is **60 mounted PR rows**, with an additional
**100-presentation-item** ceiling for header/notice-heavy inventories. Native
60-row builds are 13–16ms (14.8ms cold / 14.6ms warm means). The actual capped
200-inventory/60-mounted workload completes in 16, 15, 16, 16, 17ms (mean 16.0),
including its Show more row. At the cap, the only paging control is a
quiet **Show more** row at the list end. It replaces the mounted batch with the
next batch, initially revealing ten items there. The last batch's same control
cycles back to the first batch, so earlier rows remain reachable without a page
counter, Previous button or separate footer. This intentional batch change starts
at the top; refreshes and appends within a batch keep native scroll/row anchors.
Whole-inventory counts and enrollment are independent of the batch. Safety
selection has a separate identity generation: geometry-only projection rebuilds
retain held reads, while reveal, fold clicks (even away-and-back before render),
tab/home changes and changed revealed identities reject obsolete replies. At a full row
cap, excess new arrivals wait for a freed slot or an explicit batch cycle instead
of evicting already revealed PRs. Deleted tails retain the last surviving anchor.

`tools/measure-git-render.mjs current` deliberately bypasses the runtime cap to
measure complete 30/60/100/200-row renders. `GIT_NATIVE_WARM=1` first builds an
untimed snapshot to warm pure fact/style/layout caches; native width probes remain
pending unless the native host has acknowledged them. Both modes create fresh
native trees/callbacks. `GIT_NATIVE_CAPPED=1` separately measures 200 known PRs
with the real runtime cap and end control. A 200-row native interruption is recorded as such, never
reported as a successful full build. Raw series are under
`.artifacts/git-render-native/mounted-{cold,warm}-results.json` with individual logs.
Timings use native Date.now at 1ms resolution and include the complete JS/native
builder render, not later layout/paint or live input latency. No watchdog is changed.

## Cache ownership and deterministic regression

- `RowPresentations` weakly memoizes pure row facts, formatted text, accessibility
  strings, label names/keys and semantic IDs, with mutable-fixture invalidation.
  Palette-dependent label styles and measured metadata layout decisions have
  bounded caches. Native interactive elements and event handlers are never cached.
- #45's bounded distinct-string native widths and immutable label presentation
  stay intact. At most three coordinator pills render; full names remain in
  tooltips. Empty probe containers are omitted. Fixed h/flex-none boxes retain
  geometry without redundant min/max refinements.
- The mounted regression traverses 100 inventory rows across capped batches,
  proves every revealed row remains present independent of scroll offset, and
  enforces the measured row/item cap, bounded per-row elements and a batch-sized
  operation/element ceiling. The obsolete 1,200-element viewport-window ceiling
  does not describe a mounted 60-row tree. The current 100-inventory-row traversal
  peaks at 13,767/20,000 builder operations and 1,696/8,000 elements; each PR stays
  below 125 elements.

## Informative-tooltip delta against merged main

After merging #56/#59/#70, #61 takes main's renderer for all non-tooltip behavior.
Its earlier measurement scheduler/cache work is removed. Tooltip eligibility reads
main's existing full/compact/clipped decisions and adds **zero intrinsic probes or
native elements**. Main's dot +1px, icon +1px, reveal/caps, fades and quiet/batched
read paths are unchanged. Titles retain native truncation and full-title hover.

`tools/measure-git-row-budget.mjs --run` compares main `f3fe341a3d1bf9fdeffea66c13adca91f7549e9a`
with the merged tooltip code on Windows App 0.1.18. Five fresh cold samples per
cell alternate main/current order. The coordinator uses real `taskSections`,
`revealMore` and `renderAggregate`, not a manually constructed row subtree: all
30/60 requested rows are revealed and actually mounted, within the unchanged
production cap. Ordinary uses real `renderPulls`. Every sample completed.

| Fully mounted mode/rows | Main samples, ms | Tooltip samples, ms | Median delta |
| --- | --- | --- | ---: |
| Ordinary 30 | 10, 11, 10, 11, 10 | 11, 12, 9, 11, 11 | +1 ms |
| Ordinary 60 | 21, 21, 21, 24, 21 | 21, 20, 22, 21, 21 | 0 ms |
| Coordinator 30 | 7, 8, 7, 7, 7 | 8, 8, 9, 8, 7 | +1 ms |
| Coordinator 60 | 17, 14, 17, 15, 15 | 16, 16, 18, 15, 16 | +1 ms |

Every paired current sample and every median is at most main +2ms. This times
cold JS/native-element tree construction at 1ms resolution, not subsequent
layout/paint or live input latency. Results and logs are under
`.artifacts/git-row-render-budget/main-mounted-results.json`. No watchdog,
production row cap or reveal behavior is changed to satisfy the comparison.

`tests/git-row-render-budget.test.mjs` covers both tabs and 100%/130% zoom using
actual ordinary/coordinator rendering. Frozen main counts in
`tests/fixtures/git-row-budget-baseline.json` require equal elements/probes and
at most two additional decoration operations per row. 100/200 coordinator
inventories must still mount only main's 60-row safe batch. The fixture does not
claim a capped batch is a fully mounted 100/200-row measurement. Mutation controls
reject a new subtree or measurement probe. The existing mounted/reveal regression
above remains the authority for scrolling and cap correctness.

## Native geometry and derived fades

`SidebarScrollState.setMetrics` atomically replaces a private frozen snapshot
computed by the pure `scrollMetrics` function. Geometry/extent/fade fields are
getter-only. Rendering reads the actual native handle's logical offset, viewport
and content sizes and projects them into the shared passive 40px fades. No
render-time notify/focus allocation or new observer is introduced.

A consumed scrollbar event can move native content without invalidating the JS
snapshot. Fades may therefore lag until the next render or received wheel/pointer/
size event. Real rows remain visible throughout. Hosts without the position-query
methods retain the existing event-bounds hint fallback; no observer is invented. Native scrollbar-to-bottom reveal
happens on that next received event; it is not claimed to occur while the host is
silently consuming the drag.

An accepted anchor correction queues `scroll_to_item` and requests a repaint
unconditionally, not only when an edge changes. Equal-height refreshes in the
middle and at the bottom have size-change-only regressions; stale scopes reject
queued requests. A one-pixel marker preserves anchors and never replaces content.

## Four-PR background interruption investigation

The reported coordinator interrupted-render banner was **not reproduced** with
four rich Open PRs across three synthetic repositories on release App 0.1.18.
`tests/features/git-loading-native.mjs --run --stress --zoom 1|1.3 --output <outside>`
verifies the supplied release archive and executable and mounts shipping renderers
in a disposable home/Core session. A sibling view repaints every 33ms while 240
controller updates at 40ms intervals replace PR titles, 13 check contexts and
membership; folding and Closed-tab transitions provide controls. There is no
forced loop, watchdog override, live account, terminal or GitHub operation.

The final 100% run recorded 246 stress builds at 1–10ms (median 3ms); the 130%
run recorded 247 at 0–9ms (median 3ms). Both native logs and final status were
error-free; inspected screenshots had no fallback banner. These are synchronous
JS/native-tree construction samples, not layout/paint, a live fleet workload or
proof that the original interruption cannot recur. No speculative production
render recovery change is made. Existing component diagnostics and once-only
retry remain intact. All owned app/Core processes stopped in finally.

`tests/git-background-render.test.mjs` adds 480 deterministic four-PR frames at
100%/130%, checking coherent warm feedback, complete render markers, fold/tab/
membership changes and bounded native trees (219 elements maximum in this fixture).
The mounted-row budget retains its frozen PR/probe baseline and caps; only the
six removed coordinator tab-badge chrome nodes are deducted from its element
expectation. Ordinary budget measurements render the list body without tabs.

## Reproduced provider fan-out during coordinator refresh

`tests/features/git-refresh-native.mjs --run --zoom 1|1.3 --workers 4
--unrelated 120 --cycles 120 --output <outside>` exercises the production Git
controller, Crew provider and AgentLinks rather than the earlier four-row
renderer-only stress. Four PRs load first; unrelated synthetic agents/spaces
appear after tick 10. No infinite loop or watchdog override is injected.

Before the fix, `AgentLinks.refresh` called its admission predicate for every
candidate. The coordinator predicate rebuilt verified Crew context, including
native topology and `bindFleet`, for every unrelated agent during render. The
real 50ms watchdog interrupted those frames: paired 100%/130% runs retained the
last-good update-9 list beneath the actual interrupted-render banner (42/44
incomplete markers). The screenshot stack also identifies `fleetContexts` /
`bindFleet`; the preceding completed component was coordinator-context.

Enumeration now uses one frame-local verified membership set and the existing
native presentation snapshot. The separate admission callback still resolves
fresh provider context after every asynchronous yield; stale membership cannot
start IO or publish an association. Action-time navigation remains uncached.
No render diagnostics, retries, row caps or watchdog settings were changed.

The paired corrected runs completed 120 update ticks, 169/176 render builds,
with zero native errors or incomplete markers. Final build ranges were 2–28ms / 2–29ms
at 100%/130%, including first load and provider/controller work, not later paint
or live-network latency. All owned App/Core instances stopped. Pictures, source
hashes and receipts are in the crew task's external `gr-*` evidence folders.
The failed exploratory cold run is not a successful loaded-list proof; the
paired warm replays above are. `pr-agent-links.test.mjs` independently bounds
provider/native collection reads during enumeration and revokes verification
before queued continuations to prove fresh read authority remains required.

## Complete-controller review correction

The four-worker result above was insufficient. Review reproduced interruptions
while one Crew child grew from four to fourteen alternating ship/review workers,
with three PR repositories. The row/section abort marker identifies where the
budget ran out, not where the preceding time was spent.

The complete-controller profile found repeated work ahead of and inside the rows:
five provider binds per frame, enumeration resolving unrelated agent directories
before filtering, repeated terminal reads while retaining branch explanations,
per-row scans of the entire role population, and about 120 settings reads for a
fourteen-row frame. A further blind spot was the fixture's stubbed `location()`:
stage and agent controls actually repeated complete native collection/directory
walks per row. The fixture now runs the production helper. On the exact old
source, a buffered, fully mounted fourteen-row / 120-unrelated profile reproduced
40 interruption markers and 24 aborted profiles; complete samples measured 45ms
median / 52ms p95 / 55ms maximum. Batched read continuations also rebound provider
identity several times per alias.

The correction uses one strict provider context for the synchronous frame and its
presentation, one native settings snapshot, early candidate selection and a pure
frame-local role index. `location(snapshot)` shares pure selection/directory facts
from those same frame collections; callers outside render omit the snapshot and
remain fresh. A live bound Crew child no longer triggers an unused
second remembered-display/native-model lookup. The provider refresh hint's
witness/proof work yields out of rendering. Repository ordering and safety-job
scheduling reuse frame collections, but no timer, read or action retains that
frame as authority. A completed read obtains fresh membership once for its
synchronous alias commit and renews it after any awaited error path; native
identity, generation, pending-token and entry checks remain. No native element,
callback tree, watchdog setting, row cap or diagnostic is cached or suppressed.

After preserving the published branch's natural-caption sizing change and
re-finalization, buffered profiles of 4-to-14 growth at 130% measured 8ms median /
11ms p95 with 20 unrelated agents and 10ms / 14ms with 120. Each
explicit frame provider bind, settings read and selected-location/focus resolution
is exactly one. The old completed fourteen-row frame made 39/33/47 space/pane/
terminal collection reads, versus 3/2/2 now (including provider work). The native
fixture buffers samples and flushes one per existing controller tick, outside
render: synchronous tracing IO in the old per-component probe could itself
consume the measured deadline. Production failure diagnostics remain unchanged.

The final combined revision passed all twelve native growth replays: three at
each zoom and each 20/120-unrelated population. Every replay fully mounted fourteen
rows, completed, and had zero interruptions or continuation errors. Maximum full
builds were 25/22/27ms at 100% and 22/22/15ms at 130% with 20 unrelated agents;
with 120 they were 15/17/16ms and 17/21/30ms. All passed the unchanged new 35ms
margin guard below the native 50ms deadline. Two earlier pre-integration runs had
36/40ms samples and failed that guard; those receipts remain in the task report,
not silently replaced or accepted. No native watchdog, frozen row budget or
diagnostic was weakened. These are bounded synthetic native samples, not a
universal latency guarantee.

`git-refresh-frame.test.mjs` proves one same-frame bind, deferred proof hints,
fresh post-yield dispatch, a bounded fourteen-alias commit, and revocation after
both a held read and an awaited error diagnosis. `pr-agent-links.test.mjs` rejects
unrelated directory resolution and repeated native settings/terminal reads while
retaining its existing fresh action-time identity matrix. `git-location.test.mjs`
proves repeated frame projections do not reread collections/focus, while an
unframed call immediately observes changed live cwd. The frozen mounted-row
budget still passes without new PR elements or intrinsic probes.

## Ordinary-panel frame snapshot

The ordinary panel now uses the same rule as the coordinator: one native identity
snapshot per render. `renderPanel()` captures it once as `f` and passes it explicitly
to every synchronous `location(f)`, settings, machine and AgentLinks cached
repository/association/label lookup. No helper reads it ambiently: callbacks, timers
and async guards call the same helpers without a frame and resolve live state. A
native deadline abort skips render's cleanup, so ambient render state would outlive
the frame; `tests/git-navigation-retention.test.mjs` aborts a render with an
uncatchable VM timeout and proves later `syncAgent`, `pinNumber` and `refresh` follow
the live selection and folder.

Background agent discovery is not dispatched while a frame is built.
`scheduleDiscovery()` registers one turn after each ordinary render; only the latest
turn runs, against live state. The test asserts render itself starts no discovery,
the turn does, and in steady state the turn requests no further frame. Page,
targeted, webhook and disclosure reads stay in render: starting them sets the busy
state that the same frame shows (Refresh disabled, activity line), and deferring them
by one turn painted one frame with an enabled Refresh first (`sidebar-refresh`).

`tests/git-frame-lookups.test.mjs` renders complete frames through the real
`location.js` and `agent-links.js`. Each of `spaces`, `panes`, `terminals`, `agents`,
`focused` and `machines` is read at most once per frame, for 9 rows/20 agents and
15 rows/40 agents alike, at 100% and 130%. On the previous head the same 9/20 frame
read `spaces()` 31 times. No exec or hc is dispatched synchronously during render.
Identity synchronisation (`refresh`'s folder switch, `syncAgent`'s label/cache
resolution), row retiming and notice presentation still run inside render because
they decide what this frame shows; their IO still starts only after a yield.

Native before/after, Windows App 0.1.18, disposable homes, synthetic topology and rich
rows (tasks, 13 checks, Build/Review), agents growing while open, three serial runs per
cell, no method instrumentation. Complete synchronous construction in ms, not paint:

| Rows / agents | Zoom | Before p50 / p95 / max | After p50 / p95 / max | Interrupted frames |
| --- | --- | --- | --- | --- |
| 9 / 20 | 100% | 12 / 16 / 18 | 7 / 10 / 13 | 0 / 0 |
| 9 / 20 | 130% | 12 / 17 / 22 | 7 / 10 / 12 | 0 / 0 |
| 15 / 40 | 100% | 19 / 26 / 31 | 10 / 16 / 22 | 0 / 0 |
| 15 / 40 | 130% | 19 / 24 / 32 | 10 / 14 / 19 | 0 / 0 |

"After" is the final code with explicit frame passing and post-render discovery
(main.js sha256 prefix `0e991864`); "before" is origin/main (`c034d884`). Every after
cell meets the 20ms p95 and 35ms maximum targets with at least 28ms nominal margin to
the unchanged 50ms watchdog. Workstation measurements, not a latency guarantee.

The settled screenshot (2560×1640) of every after run was compared pixel by pixel
with the before run of the same cell and repetition. All differences fall inside one
box of at most 40×23 pixels at the same position; serial before-vs-before repetitions
differ in that same box, so it is changing time text, not a rendering change. Outside
it the frames are identical. Settled frames only: hover, focus and motion phases were
not captured natively.

## Whole-window responsiveness: first pass

Each Git turn captures visibility, selected/held source, the enable generation and
native topology once for synchronous rendering and reconciliation. The options
and pin controls reuse those captured facts, but validate a fresh live target on
activation. Crew can bind that same native collection snapshot in the synchronous
frame; a proof hint on already-witnessed status no longer rebuilds the topology.
Neither the presentation frame nor the hint grants authority to a later read or
action. The coordinator shares one notice configuration and one mounted-slot
projection with the check scheduler. Unchanged sections reuse pure reveal slots
and geometry, never callback-bearing elements. A real fold, list, zoom or notice
measurement change still rebuilds the relevant slots.

Windows App 0.1.21, disposable App/Core, twelve synthetic workers, four repositories
and a streaming terminal. One 21-second serial replay per cell after #214/#217
landed (main `c1cd7bde`); scripted refresh uses the existing manual read path. Metrics
are CPU frame cost and main-thread callback gaps, not compositor presents or
key-to-paint. Neither the native pulse nor the refresh cadence was changed.

| Metric | Closed | Idle before → after | Refreshing before → after |
| --- | ---: | ---: | ---: |
| Mean native CPU frame cost | 5.0 ms | 15.9 → 11.9 ms | 21.5 → 17.7 ms |
| Native window draws/sec | 31.1 | 24.6 → 28.3 | 18.0 → 22.3 |
| UI callback gap p95 | 40 ms | 77 → 60 ms | 119 → 91 ms |
| Git host wrapper calls/sec | 0 | 1,847 → 866 | 7,233 → 5,316 |
| Median Git synchronous build | — | 18 → 12 ms | 16 → 9 ms |

This reduces work per redraw, not the number of native invalidations. Some input
samples remain variable and the panel-closed target has not been reached. Native
Git options, scope, bulk disclosure and refresh passed with the real ordinary and
coordinator trees at 100% and 130%; 16 of 19 paired 100% captures are byte-identical.
The other snapshots caught different hover or in-progress refresh frames. See
`git-frame-lookups`, `git-panel-progress`, `git-refresh-frame`, `git-scroll-window`,
`panel-pin-ui` and Crew's `fleet-transport` for deterministic work-count, geometry
and live-guard regressions; no wall-clock limit was added to CI.

## Whole-window responsiveness: shared invalidations and check traffic

The Tabs Start-page receiver was publishing a changed lease timestamp every 250 ms
with no space creation pending. It now reuses the unexpired lease until its renewal
margin; the two-second expiry, lifecycle tick and actual request publications remain.
Git keeps diagnostics for active read stages in memory, batches the diagnostic of a
composed safety read, and skips identical settled evidence. The checks scheduler
resolves one fresh scope projection per guard, not two. No Git interval, native
pulse, execution reservation, check read gate or UI wording changed.

Serial disposable Windows App 0.1.21 follow-up, measured against the first pass:

| Workload | Mean native CPU frame cost before → after | UI gap p95 / max before → after | Git builds/sec before → after |
| --- | ---: | ---: | ---: |
| Closed control (after) | 4.1 ms | 34 / 86 ms | 0 |
| Loaded, with scripted window input | 14.4 → 9.1 ms | 66 / 110 → 55 / 134 ms | 6.9 → 3.8 |
| Repeated manual refresh, same input | 28.6 → 26.4 ms | 184 / 321 → 153 / 280 ms | 9.0 → 8.0 |
| Changing checks, twelve open PRs with sixteen jobs each | 10.4 → 8.8 ms | 55 / 133 → 57 / 163 ms | 7.1 → 3.6 |
| Recorded GitHub check statuses, isolated subprocess replay | 12.6 → 9.0 ms | 64 / 247 → 58 / 160 ms | 6.7 → 3.8 |

The check replays use real delayed subprocesses, a streamed terminal, the safety
scheduler, injected relay hints at the production callback, an ordinary pinned
PR row, and its actual open Details view. The isolated home does not inherit GitHub
credentials; the recorded replay uses sanitized statuses and measured return time,
not live GitHub access. The synthetic changing-checks run saw no abandoned read,
read deadline or task-pressure refusal. These are brief CPU frame and callback-gap
measurements, not compositor frames or input-to-present latency.

In the separate no-input streaming control, the closed/native panel cost 3.2 ms,
versus 7.2 ms with the updated panel idle. Stopping terminal output left about
3.2 full Git builds/sec (3.3 with output). Injecting an unconsumed shared key at
4 writes/sec raised the same loaded panel to 7.0 builds/sec. A disposable retained
child cut Git builds to 0.4/sec, but after a real space switch still displayed the
old coordinator's rows; keeping that stale child is not a fix. App 0.1.21 invalidates
all mod roots on any changed `setShared` value, whereas ordinary snapshot dependencies
are tracked at mod-copy granularity. Its render context exposes no invalidation
reason or cheap revision of the inputs needed to safely skip a build. A retained
child cannot synchronously accept updated props inside its parent's render.

The smallest native change to try is key-specific shared invalidation: track the
`shared(key)` dependencies read while building a view and refresh only the views
that observed a changed key, leaving shared lease/diagnostic access in tasks and
callbacks live but non-reactive. This should let unrelated Tabs heartbeats and
exec-ledger updates stop rebuilding Git, Spaces and Agents. Reprofile before
adding any narrower native topology dependency API. No native changes were made;
closed-panel parity, manual-refresh cost and the 100 ms tail target remain open.

## Small list with a large Crew history

`node --experimental-vm-modules tools/measure-git-panel-render.mjs --check`
replays three mounted Open PRs in two repositories at 130%, with 15 agents,
45 terminals and two machines. It compares 13 and 413 stored Crew tasks with
identical topology. The 400 historical tasks have PR links: the first verified
build still needs to consider unresolved links, and the fixture keeps known
recent Closed history available to the other tab. It does not discard unknown,
still-open or eligible historical PRs to meet the budget.

Against main after #224, three serial Node samples per case gave these medians
(warm p95 over 70 builds per sample). Both versions build 97 elements when warm.

| Work on the 413-task fleet | Before | After |
| --- | ---: | ---: |
| First verified cold build | 14.85 ms | 11.17 ms |
| First warm return with all three rows | 4.72 ms | 2.72 ms |
| Warm p95 | 4.39 ms | 2.53 ms |
| Warm Crew task-state reads | 2,530 | 48 |
| Warm JSON calls / characters | 157 / 36,738 | 68 / 9,842 |
| Warm relay notice checks | 18 | 2 |

Warm after counts for 13 and 413 stored tasks match except for a small
repository-scope JSON suffix. The timing goal of halving cold build and warm
p95 was not met. Applying 4× cost to the cold median gives 44.66 ms, not a
native margin guarantee. A separate `--jitless` run moved the 413-task warm
p95 from 7.43 to 4.03 ms. These are Node/VM timings with a fake host, not evidence
for native topology conversion, QuickJS GC, preemption or presentation latency.
The native banner and 50 ms deadline are unchanged. A VM timeout regression
checks the independent lifecycle's approximately 1/2/4-second replacement
requests, no retry after success and no dependence on successful layout.

### Review delta: settled paints and cross-tab enrollment

The benchmark now covers Current, All and a returned worker, with both closed
history and reported history whose terminals no longer exist. Comparing the
413-reported-task fixture to the first implementation: Current and All task
state reads went from 848 to 48 per warm paint; the worker went from 424 to 24.
Current no longer clones and republishes 203 PR facts on every paint; All no
longer reparses the history URLs for its repository catalog. The worker no
longer copies the retained coordinator seed after settling into its own folder.
The benchmark gates these work counts, not noisy wall-clock timing. PR facts
still needed for aging, paging and cross-tab inventory remain eligible.

Enrollment submits one inventory-wide intent. Newly eligible repositories are
checked after yielding only when demand, setup or configuration changes, even
if the repository has no rows in the selected tab. The retry budget also
follows verified coordinator home identity through a same-terminal replacement;
that transition is covered with a windowless VM timeout and controlled clock.

## Measurement lifetime audit

- Notice measurement IDs include text/width/zoom and owner identity; equal-height
  text replacements remeasure, while returning measured keys retain correct heights.
- Ordinary physical viewport measurements outlive tab/context state. Content
  measurement IDs renew on activation/zoom. Old-activation/zoom replies are rejected.
- Coordinator owners renew measurement IDs on home-away-home; unchanged physical
  frame sizes stay valid through zoom. Render-time actual-handle reads correct
  cached position without relying on another native size event.
- Repository-name available/natural probes renew when a pruned cache reappears;
  stale-owner/zoom callbacks cannot overwrite replacement facts.
- Pin body raw dimensions normalize at the current zoom; unchanged data retains
  geometry identity. A returning pin gets a fresh reveal ID.
- PR line/probe caches retain per-native-ID geometry and keyed zoom/style/text
  widths; requests renew after reset/eviction and reject stale callbacks.
- CI sweep and pin-swap arming already use monotonic IDs/current-object guards.
  Enrollment/choice menus/count badges and label/ring/fade paths do not discard
  native dimension caches requiring an unobservable callback.

## Git View module split (modularize-git-panel)

The Git View's entrypoint was split into view-first function modules. The code moved verbatim (`this` became the
explicit `self` parameter), and `main.js` keeps one-line delegates, so dispatch, native IDs, request counts and the
builder-operation budgets above are unchanged. `tests/git-view-modules.test.mjs` guards the layout: each module is at
most 400 lines / 30KB, holds no module state and never imports the native host, and `main.js` stays at most
600 lines / 36KB.

Source sizes (physical lines / UTF-8 bytes), baseline `313fc3b` against this change:

| File | Lines | Bytes | Responsibility |
| --- | ---: | ---: | --- |
| main.js (before) | 2,155 | 154,019 | Everything below |
| main.js (after) | 565 | 33,845 | View lifecycle, owner adapters, refresh/recovery, render entry, delegates |
| view-shared.js | 32 | 1,977 | Layout constants, context symbols, frame lookups |
| pull-row-view.js | 201 | 13,549 | PR row, lower-line runs/probes, task/check widgets |
| related-agent.js | 95 | 5,451 | Related-agent and reviewer menu actions, agent motion |
| linked-hover.js | 89 | 4,572 | Linked PR/agent hover publishing and row tints |
| pull-selection.js | 120 | 8,719 | Ordinary rows/pin/feedback projection, read notices |
| ordinary-scroll.js | 74 | 3,823 | Ordinary scroll metrics, handles, post-layout motion |
| ordinary-list-view.js | 148 | 11,896 | Ordinary list body, messages, read-notice footer |
| repository-header-view.js | 108 | 7,567 | Repository headers, display names, paging rows |
| coordinator-viewport.js | 144 | 8,784 | Coordinator window, measurement, reveal, anchors |
| coordinator-view.js | 141 | 11,830 | Coordinator tree, enrollment and setup footers |
| panel-view.js | 126 | 7,931 | Ordinary chrome, Open/Closed strip, PR menu |
| disclosure-controller.js | 95 | 5,000 | Fold state, read-admission tokens, options control |
| targeted-reads.js | 228 | 15,320 | Selected-PR read, pending-check fallback |
| webhook-reads.js | 115 | 7,901 | Webhook subscriptions, dirty/catch-up refresh |
| coordinator-sync.js | 57 | 3,992 | Coordinator reconciliation, loading/cold projections |
| panel-input.js | 117 | 10,463 | Frame input capture, ordinary entry projection |

All JavaScript in `src/plugins/git/mod/` grew from 5,498 lines / 393,415 bytes to 5,822 lines / 406,290 bytes
(+324 lines / +12,875 bytes). The growth is module headers, explicit imports and delegates; no implementation is
duplicated. The entrypoint and its modules together are 2,279 lines / 166,894 bytes. The largest file is now
`pulls.js` (868 lines). Splitting it is a deferred follow-up.

### Named render boundaries and the unverified view error

The ordinary header (`panel-header`), Open/Closed strip (`panel-views`), ordinary list region (`pull-list`) and
coordinator list (`coordinator-list`) each render inside their own `framePart`, as PR rows (`pull-row:*`) and
coordinator sections (`repository-section:*`) already did. A caught failure is logged once, under the innermost
part, and then rethrown. If a native deadline aborts a frame, the surviving `renderComponent` marker names that
part. Recovery is unchanged: the same rethrow, the row-local fallback and the single deferred 64ms retry.
`tests/git-render-boundaries.test.mjs` injects a failure into each part.

**The intermittent view error was not reproduced.** This worker has only Herdr Core, and the native refresh replay
exits with `cannot open windows while headless` before rendering. These boundaries improve the diagnostics for that
error. They are not a verified fix. On a real App window, check:

1. When the error appears, the `[custom-changes] render failed` or `previous render did not complete` log line
   names a part, not just `panel` or `coordinator`. Record that component, the stack and the host version.
2. `node tests/features/git-refresh-native.mjs --run --zoom 1 --workers 14 --unrelated 120 --cycles 60` (and
   `--zoom 1.3`) shows no new interruptions compared with `main`.
3. Ordinary and coordinator panels at 100% and 130% look and respond as on `main`: Refresh, Open/Closed,
   disclosure/options, paging and reveal, the PR menu, related-agent and reviewer navigation, pin motion and scroll
   anchors.

## Plugin-only refresh cost: windowless replay

Three paired 20-second virtual runs compared merged main `1b6816115` with this
change. Node 24 loaded the real Git, Crew, Tabs creation receiver and host facade
against fake native APIs and CLI replies. The fixture used 12 PRs in four repos
with 16 checks each, a scrolled viewport that kept all revealed rows mounted,
and repeated manual Refresh every 1.2 virtual seconds. The Details run verified
that changes reached both the worker's pin and open dialog. Changed shared
writes wake every mounted root in the fixture; it batches wakes on a virtual
16 ms tick. Work counts were identical across repetitions.

| Workload | Sidebar / Details builds | Git host calls, all phases | Changed shared writes | Sidebar build p95 (Node ms) |
| --- | ---: | ---: | ---: | ---: |
| Closed | 0 / 0 → 0 / 0 | 0 → 0 | 32 → 30 | — |
| Quiet open | 59 / 0 → 39 / 0 | 13,753 → 8,633 | 84 → 55 | 2.22 → 2.50 |
| Open with synthetic input | 304 / 0 → 285 / 0 | 37,995 → 23,339 | 91 → 63 | 2.06 → 2.18 |
| Repeated Refresh | 541 / 0 → 466 / 0 | 264,483 → 100,886 | 853 → 447 | 1.96 → 2.08 |
| Refresh with settled checks | 481 / 0 → 416 / 0 | 228,945 → 74,826 | 599 → 321 | 2.01 → 1.86 |
| Refresh, worker pin and Details | 485 / 161 → 455 / 146 | 146,507 → 84,347 | 597 → 468 | 1.73 → 1.55 |
| Refresh with a saturated exec queue | 754 / 0 → 576 / 0 | 202,295 → 96,704 | 1,480 → 759 | 2.02 → 2.01 |

Repeated Refresh reduced Git host calls by 62%, changed shared writes by 48%
and sidebar builds by 14%. Its typical build made 88 → 64 host calls. Targeted PR
reads held at 67 and pending-check reads at 66; canonical routing rediscoveries
fell from 68 to zero. Lease and routine diagnostic chatter was reduced without
suppressing a genuine rate refusal. The open idle run with synthetic input sent
19 → 2 fleet requests. `tests/git-fleet-demand.test.mjs` independently drains five
unchanged paints in Current, All and folder Git and expects zero fleet writes;
it also exercises expired proof recovery without a paint and retention of inert
worker routing during a stale paint. Native layout, mounted rows and the Details
renderer are unchanged.

The p95 column takes the median of the three per-run p95s; refresh and idle build
tails did not improve in every case. The largest timed fake callback batch in
repeated Refresh was 7.86 → 4.75 ms. This measures Custom code, not native frame
cost, input-to-paint or wall-clock UI gaps. The closed-level idle, roughly 10 ms
refresh and no-gap-over-100-ms native goals remain unverified. No native windows
were run for this comparison. The first worker paint may still briefly show an
already-cleared relay setup card; that is a separate presentation follow-up.
