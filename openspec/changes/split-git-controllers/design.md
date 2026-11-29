# Design

## Context

See `proposal.md` for motivation. Planning baseline is `8d17794096b4b3d3203a817eb77cdfcc51ddf98a` (merged #120 on top of #124). Read together with `docs/UI-ARCHITECTURE-REVIEW.md`, its "Stage one as delivered" section, the archived design's "Delivered scope" revision, and both review reports for that work.

Observed seams in `main.js`:

- `refresh`, repository restore/reset, page and targeted reads own qualified inventory, request leases and mutable errors; `syncAgent` owns selection/footer state on the same object.
- `renderPanel` still advances those owners, retimes rows, syncs disclosure/webhooks/notices/check demand and schedules discovery. `renderPulls` also commits painted layout and advances `PinSwap`; `renderAggregate` prepares reveal windows, notices and safety work.
- `Publication` currently holds references without freezing them. A native identity snapshot is not an immutable repository/selection publication.
- Root/page/targeted admission sets `loading`/`pullLoading` before building controls. Deferring just those calls produces the already observed enabled-Refresh frame.
- `syncWebhooks` -> `flushWebhook` drops the explicit frame on synchronous remote eligibility, reading `machines()` twice. Async guards correctly remain live and must stay that way.
- Existing geometry, retained publication memory, `AggregatePulls`, `AgentLinks` and the shared eight-slot exec admission already solve separate problems. Reuse them rather than creating replacement queues or caches.

## Goals / Non-Goals

**Goals**

- Independent repository and selection lifetimes and immutable publications, composed once per input revision.
- Pure Git rendering, not a renamed method that still calls controller advancement or mutates owners through a broad view reference.
- Busy admission, scope changes and retained content committed coherently before the frame can expose them, regardless of deferred transport timing.
- Reviewable removal of old responsibilities and explicit evidence for unchanged UI, authority, demand and native cost.

**Non-Goals**

- Extending retention to unknown association in a different worktree. Keep the currently specified calm Loading rule there.
- Changing transport admission, request priority, cadence, final-fact caches, ordinary pagination, coordinator reveal/caps, fold persistence, geometry/probe counts, animation duration or watchdog behavior.
- General component-kit work or a cross-plugin state framework; live deployment, native patches, accounts or terminal manipulation.

## Decisions

### 1. Prove the publication barrier before the broad extraction

Distinguish read **reservation** from read **dispatch**. An existing lifecycle/event/completion turn captures identity, invalidates incompatible requests, records eligible work, composes the next coherent publication, and only then releases effects to the current shared admission. Reserving work contributes to busy feedback even before an async task reaches `exec` or `hc`. Work is reconciled under the existing single writer; reservations are not a second transport queue and do not change #124.

A presentation carries repository/context, selection, tab, disclosure and enable-generation revisions. A synchronous pure admission projection rejects a publication belonging to a different current input revision: incompatible content cannot paint, and a pending new context cannot project an idle Refresh. That projection reads prepared values and a captured input only; it cannot repair controller state or schedule a read. Same-folder association retains the last successfully shown layout until its replacement is ready. A geometry/presentation acknowledgement, outside the builder, records which coherent layout was actually shown, rather than assuming every attempted render succeeded.

Lifecycle sources are initialization, explicit commands, the existing local-context timer, relay/provider/disclosure/plugin invalidation and read completion. Domain advancement must occur outside the Git renderer. Its only exception is the entry adapter's coalesced context-mismatch wake described below. The composition adapter must arrange publication before notifying the consumer, without assuming sibling-mod render order. No new polling timer or render-driven background read loop is allowed.

**Approved entry-adapter exception (coordinator decision):** the public host has no pre-render selection notification. On entry only, compare the captured live folder/agent/machine/tab identity with published controller context and, on mismatch, request one coalesced controller turn. Two named categories are allowed: (1) unchanged frame-recovery instrumentation (attempt/component/retry markers, success clearing and one deferred incomplete-frame check arming the existing single 64ms retry), and (2) recording that coalesced mismatch request. Instrumentation is not controller work. No read reservation/admission, IO scheduling, notice/retiming/provider demand or other controller mutation runs there. Preserve the recovery suite byte-unchanged; do not treat existing tested frame instrumentation as a new controller exception. The requested turn yields out of render before advancing controllers, reserves work and publishes before notifying. The mismatch frame uses a pure catching-up projection: Refresh is busy/disabled, incompatible rows are withheld, and same-folder last-painted layout follows #120 retention. Builders remain pure. A single-render context change must complete its read without a second render, proving the wake cannot strand pending presentation; duplicate mismatch renders coalesce. `sidebar-refresh` stays byte-unchanged. No native root wrapper may call `advance()` during render, no fixture ticks are added, and no polling/hook is invented.

Rejected: defer current `load*` calls without reserving busy state; rely on a lucky microtask/sibling-render order; put an impure getter behind `snapshot`; call a controller turn during render and call only the final tree builder pure.

### 2. Split owners by invariant, not by moving the whole view

Proposed names are local implementation names, not public APIs. The ownership boundaries are the commitment:

| Owner | Owns | Must not own |
| --- | --- | --- |
| `repository-controller.js` | Canonical machine/repository/read route, root/branch facts, Open/Closed pages/cursors/depth/count uncertainty, fact ordering, reset/restore and qualified repository publication | Selected terminal/footer, native nodes/handles, row drawing, pin geometry |
| `selection-controller.js` | Selected/held identity, label/footer/tab/branch precedence, footer deadline/cache/retry, old-target association status and selected-PR intent, selection publication | Page inventory/cursors, section counts, renderer or native geometry |
| `read-demand.js` | Existing page/target/webhook/check eligibility and reservation reconciliation; calls the established readers, AgentLinks waves and aggregate adapter | Its own exec queue, copied inventory, UI trees, persistent permission |
| `panel-presentation.js` | Pure composition of repository/selection/coordinator publications into rows, sections, pin, notices, busy/cold/warm feedback and inert intent IDs | IO, mutable service objects, live provider calls, native handles |
| `panel-effects.js` | Lifecycle invalidation, narrow subscriptions and cached notice/webhook/provider adapters, completion-to-publication wiring | Full repository/selection state or row/list builders |
| `panel-geometry.js` | Native-ID/activation/zoom measurements, scroll and reveal owners, `PinSwap` integration and post-layout receipts | Repository facts, transport or action authority |
| `pull-row.js` | Existing row/metadata/probe element composition from prepared facts | AgentLinks/provider queries, retiming or controller mutation |
| Ordinary/coordinator list builders | Existing header/list/footer tree composition from panel and geometry snapshots | Demand derivation, notice synchronization, publication commits, motion/reveal advancement |
| `panel-actions.js` | Intent-to-command binding, live verification and post-yield revalidation, menu/navigation/manual refresh entry points | Remembered permission or rendered tree caches |
| `main.js` | Initialization, lifetime, adapter registration, dependency composition and forwarding the current immutable presentation to the pure builder | Domain state, read scheduling policy, row/geometry implementation |

Keep existing `AggregatePulls` as the coordinator domain owner and adapt its prepared publications; do not fold it into a new universal controller. Keep GitNotices/EnrollmentPicker authority and transient state in their existing owners; split any preparation from building rather than calling their stateful `sync`/`render` methods blindly from a pure builder. Read-demand can be divided further along webhook/check adapters if it becomes a second orchestrating god object.

Review guardrails: target `main.js` <=250 authored lines, domain/effect owners <=400 each, and builders/geometry files <=500 each, without compressing lines to game counts. Existing `pulls.js` is outside the extraction, not a destination for view methods. Any target overrun needs a responsibility explanation and further split before completion. Counts are a structural warning, not a substitute for inspecting dependencies. Reject mixins, `Object.assign` method relocation, mutable-view facades and permanent compatibility switches. Temporary migration adapters must be narrow and removed by outcome 4.

### 3. Publish owned immutable values and reuse unchanged branches

Repository publication contains an immutable scope token, root/branch/repository facts, per-tab row values, cursors/depth/count completeness, scoped failures and admitted-work state. Selection publication separately contains its identity/revision, resolution/failure/absence state and resolved number. Panel publication contains the final coherent pin/list/header/work/notice values and prepared stage/agent descriptors; it is not a copy of native topology collections or service instances.

Copy/freeze newly owned records and arrays when publishing; structurally share already owned immutable row values. Never expose mutable Maps/Sets under a shallow `Object.freeze` or freeze host-owned objects. Normalize public collection records to immutable values. Relative-time updates create new values during an existing lifecycle publication, not edits to old rows or a new frame timer. Theme and actual native scroll-handle reads remain read-only boundary inputs; native size events update geometry outside builders. Do not deep-clone all inventory on every draw.

Use the existing four-context/4096-row/256-folder memory and 256-entry footer bound. Identity includes machine, canonical repository, effective route/provenance and enable generation; selection revisions do not reset page inventory. Task seeds keep incomplete-total and source-owner semantics. Old snapshot references must survive subsequent refresh, retiming, webhook and selection updates unchanged. Publications contain no commands, credentials, live native entities or authority-bearing closures.

### 4. Keep presentation, effects, geometry and authority separate

Prepare stage/robot/notice/feedback descriptors and repository order before building. Rendering must neither call `location`/provider services per row nor lazily populate snapshot caches. All render-only helpers take explicit immutable values; no ambient frame state survives an abort. Geometry activation, pin resolution, scroll-owner creation, reveal scheduling, line feedback state and cache eviction move to accepted lifecycle/post-layout turns. During drawing only local construction scratch may change; no controller or geometry-owner mutation is allowed.

Construct native elements and callback bindings anew. Bind inert intent IDs to action handlers; actions freshly resolve target/machine/repository/role/verdict/held-home membership, and recheck after every await. Deferred read guards also use live state, never the capture used for synchronous eligibility. Keep interruption markers, real error logging, fixed-height row fallback and one bounded native recovery retry in the lifetime/diagnostic adapter, not as suppressed failures or a frame-loop mechanism.

Preserve exact element IDs, three-line/74px rows, probe counts, native-handle lifetimes, fade behavior, anchors, activation/zoom rejection, pinned and ghost geometry, 320ms native motion and its existing cancellation policy. Moving geometry does not mean recreating measurements on a repository reset. Continue using `RowPresentations`, `PinSwap`, `TaskReveal` and `SidebarScrollState` rather than parallel caches/animators.

### 5. Keep the existing request policy and fold in the review follow-ups

- All transport continues through the existing `GitReads` and shared facade. Eight shared reservations, quiet capacity backoff, coalescing, per-consumer cancellation and no action replay remain unchanged.
- Discovery retains one lookup per qualified folder, waves of two, selected association first and no ordinary sweep during a pending selected footer. No new prioritizer, worker or queue.
- Group reads remain gated by canonical saved disclosure before dispatch and after yields; only the resolved ordinary pin stays independently live. Preserve filter-hidden folds, cold saved-collapse behavior, expansion/retry, selected-tab event refresh and hidden Closed policy.
- Preserve one writer across list/target/webhook/check snapshots, manual credit lifetime, root/task recovery, final caches, 45/120-second safety behavior and 90-second numeric confirmation policy.
- Pass the captured input explicitly through synchronous webhook eligibility, including machine availability; leave deferred `current` checks live. Extend `git-frame-lookups` with remote-selected local/pc2 cases at both zooms and populations, counting every native identity collection.
- Historical evidence correction: #120's generated acceptance says 15 rows/40 agents at 100% max **19ms**, but the final-code table says p95 **16ms**, max **22ms**; **19ms** is the final 130% maximum. Document that attribution error explicitly in the current render-budget/review evidence, separately from this PR's new baseline and results. Do not hand-edit the old finalized manifest/digests or merged PR. Feed this PR's exact-head measurements into its normal Acceptance/finalization path so new generated acceptance agrees with its evidence. Never reuse the old 19ms figure as this head's measurement.

### 6. Review and acceptance boundaries

One implementation PR with five outcome commits/groups is preferred: (1) repository publication/admission, (2) selection publication/retention, (3) lifecycle/read/notice effects, (4) pure builders and composition, (5) remote eligibility and evidence reconciliation. Each group owns its code, targeted tests and ownership docs. The first is a feasibility gate, not permission to mark the final boundary done early. No merge/ready action is part of this task.

A move-only intermediate commit can retain the old drawing adapter for review, but the delivered PR cannot retain controller mutations behind it. If actual scope cannot remain reviewable, propose a revised multi-PR plan before reordering or splitting approved outcomes; do not ship another silently narrowed "stage one".

## Verification design

### Targeted deterministic checks

Use `node --experimental-vm-modules tests/<name>.test.mjs` for relevant suites, not a full local run. Keep existing assertions/thresholds and `sidebar-refresh` source unchanged. Add reusable contract fixtures that drive real controllers/readers/location/provider/admission with fake host/transport; do not replace the owner under test with a copied controller double.

- Outcome 1: new repository-publication/admission tests; `sidebar-refresh`, `git-refresh-frame`, `git-raced-read`, `git-entry-cache`, `git-association-recovery`, pagination and cancellation cases. Hold root/page independently; verify first changed-folder frame and busy minimum before dispatch; obsolete/absent/failure/cache-seed/count cases.
- Outcome 2: new selection-publication tests; `git-navigation-retention`, `git-agent-entry-layout`, `git-entry-motion`, `git-location`, `pr-agent-links`, panel-held-context cases. Include footer -> held older PR 99 -> success/refusal/failure/absence; named-tab, branch and no-pin source with disagreeing destination footer; root/footer deadlines, replacement and reverse navigation.
- Outcome 3: new demand/lifecycle tests; `git-discovery-waves`, `git-quiet-collapsed`, `git-checks-fallback`, `git-checks-order`, `git-webhooks`, coordinator safety/paging and admission/cancellation regressions selected from the actual test inventory. Real shared admission with fake saturation; no sixteen real jobs.
- Outcome 4: new pure-consumer tests freeze inputs and compare owner revisions/demand/storage/notifications across repeated ordinary/coordinator frames. Include uncatchable VM abort then live read/action checks. Run existing row-render-budget, stage geometry/chips, right-edge/tooltips, scroll/fades/anchors/measurement lifecycle, loading/refresh and render-recovery suites. Harness-only import wiring can follow extracted modules, but no extra controller ticks, altered assertions, relaxed budgets or fake production authority.
- Outcome 5: extend frame-lookups remote coverage; check normal package discovery/build includes each new relative import; run OpenSpec validation and diff checks. Update `docs/ARCHITECTURE.md`, `docs/TESTING.md`, `docs/UI-ARCHITECTURE-REVIEW.md` and `docs/GIT-RENDER-BUDGET.md` incrementally in the owning outcomes.

### Native before/after proof

Before code, record the exact approved implementation baseline, source/binary hashes, existing fixture hashes and `sidebar-refresh` hash. Use production location/provider/controller/read paths, synthetic topology/transport, disposable App/Core homes, serial runs, no method instrumentation in acceptance. Adapt the preserved ordinary/growth drivers rather than replacing them with constant-location or row-only timings.

At 100% and 130%, three serial repetitions per acceptance cell:

- Ordinary 9/20 and 15/40 rich rows/agents over five spaces/two machines, selected local and ready remote, known and held/failed/absent Claude/A1 footer, checks/tasks/stages/long labels.
- Coordinator return, cold/warm/partial/failure, multiple repos, 4->14 growth and 20/40 agents; retain existing 120-unrelated-agent and 30/60 mounted/100/200 inventory/cap stress controls. No additional capping/virtualization to make timing pass.
- Same-folder/different-worktree navigation; source pin/no pin; pointer and keyboard stage/robot/tab/sidebar entry; cold geometry, repeat/reverse/no-PR changes and header hold.
- Root/page/older-target/footer independently held; manual/webhook/safety overlap, obsolete replies, quiet refusal, collapse/expand/filter-hidden, hide/disable/generation and remote disconnect/reconnect.

Report complete **controller/admission + publication + builder** cost as well as builder-only cost, p50/p95/max, actual mounted counts, cold/warm/growth subsets, incomplete/abort counts and nominal `50-max` watchdog margin. Moving work out of the builder cannot hide its cost. Every acceptance cell requires p95 <=20ms, max <=35ms and no interrupted frames; failures remain failures. Construction is not layout/paint or input latency. Keep all samples, not only good runs.

Capture paired settled, hover, keyboard-focus, loading and motion-phase frames, scroll/zoom/folds/ghosts and applicable disposable-window native input. Compare against the same baseline/data/phase; isolate genuinely changing time labels rather than masking broad regions. Inspect native logs and screenshots for the real last-frame banner; `status.errors` alone is insufficient. Existing row/probe/operation budgets remain unchanged.

Proof pictures, receipts, logs, raw timings and scratch stay under `C:/Users/tprokopiev/.crew/tasks/git-controller-split`, never in source output. Stop every App/Core/server started by this task in `finally` and retain shutdown receipts before reporting.

## Risks / Trade-offs

- **The host only reveals selection changes at render entry** -> use the explicitly approved single coalesced-wake exception and pure mismatch projection, testing one-render eventual completion and duplicate coalescing; no other render effects beyond the unchanged frame-recovery instrumentation, no new poller or fixture ticks.
- **Snapshot copying/freezing consumes budget** -> own/freeze at fact publication, structural sharing and indexed selectors; measure the complete turn, not just element construction.
- **Retained values leak authority** -> separate intent IDs and live guards, post-yield revocation and post-abort tests.
- **Extraction moves the god object instead of removing it** -> explicit ownership table, size/responsibility guardrails, narrow immutable interfaces, delete compatibility/mixin paths.
- **Geometry extraction loses size-change-only evidence** -> retain native IDs/measurement lifetime and unchanged tests plus paired native input/phase captures.
- **Historical timing gets represented as new evidence** -> explicit 100%/130% correction and exact-head receipts; let current acceptance be generated normally, preserve historical finalized metadata.
- **Desktop noise distorts performance** -> serial uninstrumented acceptance, three repetitions, full raw samples, source/executable hashes and separate profile runs; no universal hardware guarantee.

## Migration Plan

1. On approval, take fresh baseline proof and pass the barrier feasibility gate before broad moves.
2. Land the five outcomes in the declared order with their own tests/docs; remove old fields/helpers as each owner takes over.
3. Complete both pure-consumer and native gates before claiming the controller split. No runtime feature flag or dual implementation survives.
4. Packaging uses existing relative module discovery/declarations; no installation/persistent migration. Rollback reverts source/package commits without touching preferences or private runtime state.
