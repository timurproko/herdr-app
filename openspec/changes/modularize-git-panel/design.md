# Design

## Context

See `proposal.md` for scope. This is the fresh follow-up requested by `docs/GIT-CONTROLLER-FOLLOWUP.md`, not a resumption of the discarded PR 126 extraction. Inspection baseline: `313fc3b` on `refactor/git-panel-modular`, clean before planning, no earlier task commits, report or draft PR found. The earlier worker left no implementation to preserve. Source references below name that baseline, not future line numbers. The parallel label-filtering plan is draft PR 191 (`fix/git-panel-workflow-labels`); do not implement its scope here. If it lands first, incorporate it and refresh the baseline before extraction.

### File inventory

Measured UTF-8 bytes and physical lines, including comments/blank lines; generated output excluded. All 28 JavaScript files under `src/plugins/git/mod/` total **5,498 lines / 393,415 bytes**. `main.js` and `pulls.js` account for 2,155 + 868 lines and 219,237 bytes (55.7% of the bytes). Line reduction alone is insufficient: do not compress statements to satisfy a size target.

| File | Lines | Bytes | Current owner/responsibility |
| --- | ---: | ---: | --- |
| main.js | 2,155 | 154,019 | View, owner adapters, lifecycle, remaining reads, projections, actions, rows, list/geometry/chrome |
| pulls.js | 868 | 65,218 | GitReads transport/cache/backoff, queries/normalizers, safety scheduler, facts and row model; its opening pure-helper comment is obsolete |
| aggregate.js | 478 | 38,174 | Verified task context, inventory, targeted queue, scoped publication/cache, cold deadline, action targets |
| agent-links.js | 297 | 19,467 | Indexed native presentation, bounded discovery waves and repository/agent associations |
| repository-controller.js | 202 | 14,783 | Ordinary root/branch, immutable repository publication, restore/retiming and read state |
| coordinator-pages.js | 199 | 18,698 | Aggregate-derived All-scope selected-tab pages, totals, seed/bootstrap/fold state |
| selection-controller.js | 138 | 8,922 | Qualified terminal/session/footer association, timeout, cache, immutable publication |
| ci-fix.js | 130 | 8,172 | Compatibility client for independent Core monitor, not panel row data ownership |
| pin-swap.js | 124 | 6,115 | Native click-origin motion, captured geometry and cancellation |
| repository-pages.js | 89 | 6,738 | Ordinary cursor page/read/recovery implementation |
| task-reveal.js | 89 | 8,119 | Pure bounded mounted batches, reveal, row anchors and item geometry |
| label-colors.js | 87 | 4,739 | Pure palette-dependent pill/stage colours |
| notices.js | 85 | 5,098 | Setup/enrollment membership reads and cached presentation |
| entry-projection.js | 66 | 5,766 | Pure ordinary entry/pin/feedback value projection |
| enrollment-picker.js | 64 | 4,607 | Captured choice menu, focus, stale-scope validation and Settings navigation |
| presentations.js | 58 | 3,433 | Bounded session publication/memory, no native handles |
| ci-fix-history.js | 51 | 2,698 | Compatibility history API |
| location.js | 51 | 2,919 | Held/current native source projection |
| row-presentation.js | 48 | 4,082 | Weak pure-row cache, bounded layout/style caches |
| entry-adapter.js | 45 | 1,790 | Coalesced post-yield entry wake; no domain ownership |
| webhooks.js | 45 | 2,976 | Panel relay subscription adapter, not relay socket ownership |
| frame-recovery.js | 34 | 1,739 | Error/component diagnostics and once-only incomplete-frame retry |
| notice-footer.js | 27 | 1,432 | Shared pinned feedback shell/card |
| painted-layout.js | 24 | 1,268 | Last actually laid-out ordinary pin/list receipt |
| pull-scope.js | 21 | 1,119 | Client-local tasks/all choice and revision |
| snapshot-values.js | 19 | 1,094 | Owned immutable, structurally shared value conversion |
| ci-core-send.js | 2 | 101 | Existing compatibility re-export |
| ci-fix-model.js | 2 | 129 | Existing compatibility re-export |

Shared packaging dependencies are declared by `src/plugins/git/panel.json`: host facade injection, UI/panel kit, loading line, sidebar scrolling/fades/title/pin, disclosure and Settings navigation. Other plugin services in `src/plugins/git/` own relay/setup/monitor configuration and workers; they are not candidates to move into the renderer. Git stays independent of Files.

### Entrypoint component map

These disjoint regions cover all 2,155 lines; bytes include original newlines. Some methods inside a region have both state and rendering responsibilities, which is the problem, not an intended boundary.

| Baseline lines | Lines / bytes | Responsibilities and coupling |
| --- | ---: | --- |
| 1–173 | 173 / 15,897 | Imports/constants, dependency adapters and dozens of forwarding getters/setters; setters can publish intermediate repository state |
| 174–441 | 268 / 19,078 | controllerContext/turn, captureInput/entryPresentation, init/close, refresh/recovery; ordinary preparation partly outside render |
| 442–511 | 70 / 5,011 | syncAggregate mutates mode/context, seeds/stops owners and syncs webhooks; repository/selection forwarding |
| 512–598 | 87 / 6,024 | Explicit/older pin selection and target reads, generation/queue/retry/publication |
| 599–750 | 152 / 10,032 | repositorySections, fallbackSnapshot, safety scheduling and state/detail read transactions; safety snapshot invokes reveal projection |
| 751–861 | 111 / 7,731 | Task/ordinary webhook subscriptions, dirty coalescing, loaded-page/target/count refresh |
| 862–1043 | 182 / 9,427 | Loading projection, scroll hooks, PR actions/menu, tabs, disclosure/admission/preferences and options |
| 1044–1234 | 191 / 12,061 | State glyph, stage/agent actions, pin-motion handoff, common stage-width measurement and verdict controls |
| 1235–1421 | 187 / 14,187 | Task/check/label widgets, pullLine width/probe lifecycle, row diagnostics and actual three-line row builder |
| 1422–1725 | 304 / 22,964 | Ghost motion, mutable/published selection fallback, ordinary native scroll state, association feedback, notices and list builder |
| 1726–1968 | 243 / 16,116 | Enrollment identity, display casing, repository header/probes, sections/reveal, native scrolling/anchors and callback scheduling |
| 1969–2083 | 115 / 10,560 | Coordinator list/chrome, notice sync/enrollment and safety scheduling inside rendering; ordinary setup/enrollment footer |
| 2084–2155 | 72 / 4,931 | Frame recovery/input capture, discovery wake and shell; renderPanel still calls syncAggregate, AgentLinks.refresh and resumeDisclosure |

### Data flow and state today

```text
native topology/settings/held source + cached provider presentation
  -> captureInput (one explicit frame)
  -> ordinary entry projection OR render-time coordinator sync

entry mismatch / init / ten-second local-context tick / event / completion
  -> EntryAdapter + controllerContext -> controllerTurn
  -> RepositoryController + SelectionController
  -> AggregatePulls OR CoordinatorPages
  -> target/webhook/safety methods still on View
  -> GitReads -> shared host exec admission -> routed git/gh
  -> current/generation/lease validation -> facts/publications -> notify

publications + mutable aggregate/reveal/geometry state
  -> ordinary/coordinator lists -> common PR row -> fresh native elements
native post-layout size/scroll receipts -> geometry/PaintedLayout -> changed-only notify
captured event -> fresh current source/role/membership validation -> navigation
```

Ownership is already partly correct: root/pages and selected-terminal association are independent, immutable snapshots exist, motion is separate, and async reads revalidate authority after yielding. Remaining problems are coordinator orchestration in construction, read controllers coupled through View fields, mutable aggregate reads in builders, repeated section/reveal calculations for safety and painting, and geometry/actions mixed into row assembly. `entryPresentation` also constructs a new temporary PresentationMemory and walks stored/current facts on each frame. `taskSections` scans aggregate entries separately for each repository's unresolved-count flag. These are concrete optimization candidates, **not yet measured causes of the current error**.

## Error investigation and evidence

### Established mechanisms, not speculation

1. `framePart` logs caught exceptions with actual stack/component and rethrows. `pullRow` alone catches that rethrow and supplies the fixed 74px fallback. Non-row exceptions reach native last-frame diagnostics. A row-local error is therefore different from a full view banner.
2. The reviewed App 0.1.17/0.1.18 QuickJS render/layout deadline is 50ms. Its interrupt may bypass catch/finally. `recoverFrame` keeps an attempt/component marker and permits one deferred 64ms retry; it cannot prove the abort cause from the marker alone. More retries or a wider catch cannot fix expensive synchronous work.
3. `docs/GIT-RENDER-BUDGET.md` records **reproduced historical causes**: per-candidate provider rebinding/topology walks, then repeated provider/settings/location/role scans in full-controller frames. Old fourteen-row/120-unrelated frames measured 45ms median / 52ms p95 / 55ms max with native interruptions. Existing frame snapshots/early filtering fixed those proven paths; do not reintroduce them or claim to fix them anew.
4. A separate historical synchronous notice failure notified during render; that path now yields before IO/fallback. An asynchronous Task whose native owner finishes without JS cleanup can leave busy state; root/page/aggregate/safety logical recovery already exists. Neither is proof that every current view error has the same cause.

### Current-head findings and limits

Eleven targeted baseline commands passed (listed below). The five prior failed-extraction cases in `GIT-CONTROLLER-FOLLOWUP.md` all pass against the current implementation. Existing diagnostic tests intentionally inject exceptions/markers; their logged errors are expected fixtures, not a spontaneous reproduction. Current measured deterministic peak: **13,709 / 20,000 builder operations; 1,701 / 8,000 native-element stand-ins** in the mounted regression. Ordinary collection reads are exactly one each for spaces/panes/terminals/agents/machines/focused at 9 rows/20 agents and 15 rows/40 agents, at both zooms.

No screenshot, exact stack, current host log or timestamp for the latest intermittent error was supplied. No native executable/current app log was found at the documented default installation/runtime locations on this worker; no process was launched, live app inspected/mutated or native timings claimed. Thus **the remaining intermittent error's exact root cause is not established**. Existing passing fixtures are not a claim that the report is false, nor sufficient evidence to mark it fixed.

The first implementation outcome is explicitly gated on reproducing and correcting that failure. Capture the host version/source hashes, actual banner/stack and last component marker in a disposable environment. Start with production `git-refresh-native` using real provider/location/AgentLinks and growth from 4 to 14 workers, three repositories and 20/120 unrelated agents; add same-context webhook/manual/safety completion overlap, held footer/target reads, scope/fold and remote-source changes. Separate complete synchronous controller+build work from builder-only samples; buffer profiling outside render. If an exception is observed, minimize its invalid fact/identity ordering. If interruption is observed, profile bounded synchronous spans rather than blaming the last row marker. Keep raw private logs/pictures outside the checkout in this task's evidence folder and commit only sanitized synthetic regressions and summary facts.

A regression must fail on the pre-fix code and pass on the correction, with the original watchdog/diagnostics and no forced infinite loop. For a cost cause, pair the deterministic multiplicity/effect guard with a native replay of the actual workload. For async publication, prove stale continuations cannot create the failing frame. If the intermittent failure cannot be reproduced, or a supported native environment remains unavailable, report the specific blocker; do not tick the error-fix outcome or represent modularization/once-only retry as a root-cause fix. A reduced-scope delivery would need explicit plan revision.

## Goals / Non-Goals

**Goals:** independent single-writer domain owners; snapshot-consuming builders; smaller reviewable modules; stable native geometry/action lifetimes; fewer repeated projections and unnecessary notifications/reads; an evidence-backed view-error fix with unchanged observable UI.

**Non-goals:** changing labels/filtering, row wording/order/styles, PR eligibility, refresh timing, pagination/reveal caps, pinned-source behavior, saved preferences, host APIs/binaries/watchdog, relay/automation, live account setup, terminal creation or a new timer/transport system. Existing variants remain explicit rather than homogenizing ordinary and coordinator semantics.

## Decisions

### 1. Complete owners, do not relocate a god object

Keep existing RepositoryController, SelectionController, AggregatePulls, CoordinatorPages, EntryAdapter, PaintedLayout, PinSwap, TaskReveal and RowPresentations. Give each extracted owner only value inputs and narrow capabilities, not the entire View or mutable peer objects. No prototype method spreading, dynamic `this` mixins, duplicate state mirrors or second read queue. Temporary forwarding is permitted only while a named existing caller needs it; remove migrated shims in the same concern.

Proposed sibling layout under `src/plugins/git/mod/` (names describe responsibilities, final boundaries may split further without new behavior):

| Module(s) | Public boundary | Forbidden dependencies |
| --- | --- | --- |
| main.js | Native View init/render/events/close; compose owners and builders | Direct git/gh queries, inventory algorithms, inline row assembly |
| panel-controller.js | start/advance/request/close; one completion-driven publication revision | Native tree builders; no second domain copy |
| coordinator-controller.js | Reconcile tasks/all owner, provider lifetime, notice/enrollment values | GPUI elements, settings writes during capture |
| targeted-reads.js | request selected PR, retire obsolete demand, publish complete facts | Row/scroll state |
| webhook-reads.js | Subscribe/dirty/catch-up preserving loaded depth and latest demand | Row trees, independent relay socket |
| safety-reads.js | Consume revealed identity selection; state/detail transaction | Calling list builders to discover demand |
| disclosure-controller.js | Saved default/exceptions and per-repository admission epochs | Renderer-owned read permission |
| panel-projection.js, coordinator-projection.js | Pure immutable frame/section/footer/feedback values | IO, persistence, callbacks with authority |
| panel-view.js | Header/tab/footer shell from values plus action/geometry ports | Provider/controller sync, transport |
| ordinary-list-view.js, coordinator-list-view.js | Build current value lists using explicit variants | Scheduling reads; modifying domain owners |
| pull-row-view.js, pull-metadata-view.js | Shared three-line row and lower-line widgets | Host topology scans, live reads, label filtering decisions |
| stage-controls.js, panel-actions.js | Stage/verdict/control construction; separately fresh guarded commands | Frame facts as post-yield or focus authority |
| row-measurements.js | Bounded text/stage/header widths, probe IDs and stale callback guards | Repository request state |
| ordinary-scroll.js, coordinator-viewport.js | Native handles, reveal/anchor receipts and post-layout effects | GitHub transport or domain publication |
| read-policy.js, github-reader.js | Failure classification/backoff and shared GitReads transport/coalescing | UI, provider context |
| pull-queries.js, pull-model.js, pull-facts.js, safety-scheduler.js | Queries/parsers, pure normalization, ordered/cache facts, ChecksFallback scheduler | GPUI/tree imports |
| pulls.js | Temporary explicit re-exports to preserve current consumers | Duplicate implementations or new mutable state |

Target **main.js <=300 physical lines and <=25KB**, composition only; **each newly extracted implementation module <=400 lines and <=30KB**, one responsibility, normally substantially smaller. Existing aggregate/agent modules are retained, not split merely for arbitrary line counts. Record every source size and total bytes, not just entrypoint shrinkage; total code may grow modestly for explicit ports/tests but must not duplicate implementations or hide long lines. The final largest-function/component inventory must make the achieved split reviewable.

Alternative rejected: moving all remaining View methods to one `renderer.js`/`controller.js`, or caching native callback-bearing trees. Both preserve the problematic dependency/lifetime structure.

### 2. One lifecycle, one publication; geometry is a separate lifetime

The owner API is conceptually `advance(liveInput, cx)`, `publication()`, `subscribe(changed)`, `close()`. Domain commands include refresh/view/scope/disclosure; native events and accepted async completions request the same coalesced post-yield turn, not an extra recurring loop. Live input is recaptured when that turn runs. All accepted updates to rows/counts/paging/notices/busy state are published coherently; retain object identity/revision when semantically unchanged. Invalidation removes incompatible display/action eligibility immediately through pure projection even before the queued turn retires old demand.

Builders receive a read-only `PanelFrame` containing qualified source/generation, selected view/mode, rows/pin/sections, counts/uncertainty, paging, feedback and action descriptors. No promises, native handles, provider witnesses or authority closures enter retained publication. Domain work must not require another render to complete. Ordinary first mismatch retains its existing busy-disabled catch-up Refresh; admitted background Refresh keeps existing usability and 600ms manual feedback.

The render contract allows existing frame diagnostics, one coalesced identity wake, bounded pure presentation caches/probe-ID reservation and passive native scroll queries. It forbids controller/provider reconciliation, read/safety/subscription admission, persistence, focus/handle allocation, notify and diagnostic IO during healthy construction. Native geometry callbacks and finite layout/anchor work use a separate geometry port; move existing post-layout scheduling there, not into domain data. Genuine failure diagnostics remain permitted and unchanged.

Keep native IDs and changed-size-only observers. Physical viewport/row widths survive data resets for the same native element lifetime; reactivation, zoom/font, owner and text-probe generations reject obsolete callbacks. Actual post-layout receipts, not an attempted tree, own painted pin retention. Do not remove no-pin/older-pin retention or recreate handles on every data revision. Action descriptors are inert; event dispatch independently resolves live target/role/source/membership before navigation and after any yield.

Alternative rejected: postponing every mutation blindly until the next render/timer, which produced the five previous extraction regressions and enabled-Refresh flashes. Publication completion, pure immediate masking and explicit layout receipts must be tested together.

### 3. Reuse values, not permission; optimize measured repetition

Build repository group/order/count/unresolved indexes once per accepted inventory revision and selected view, then reuse the same projection for coordinator rendering and revealed safety selection. Reconcile local history expiry/relative time on the existing lifecycle cadence; folds, scope, task/native child order, fact revision, palette/font/zoom and enable generations are explicit invalidators. Reuse the established per-frame native/provider snapshot, not an ambient retained frame. Avoid cloning PresentationMemory on each steady-state frame by exposing a pure bounded lookup/selector with structural sharing. Benchmark before retaining any extra cache.

Do not memoize fresh action checks or `current()` callbacks across awaits. Existing machine/repository/credential routes, subscriber generations, fact-order stamps, quiet retry/deadline rules, two-read discovery waves, three-repository aggregate concurrency, selected-tab pages and final-row reuse remain authoritative. A fold retires its logical lease immediately without freeing a dispatched native reservation; expansion refreshes exactly once. Manual busy clicks remain one latest replacement, not one queued request per click. No new debounce or healthy polling cadence.

Changed-only publication and measurement callbacks should eliminate redundant wake/notify loops. A harmless extra no-op lifecycle turn is preferable to missing completion; measure it and bound it. New native elements, reduced fidelity/caps or widened watchdog do not qualify as performance improvements.

## Validation and measurement plan

### Baseline already run (all pass)

Every command uses `node --experimental-vm-modules tests/<name>.test.mjs`:

- `git-render-recovery`, `git-panel-errors`, `git-entry-turn`, `git-refresh-frame`, `git-frame-lookups`.
- `git-panel-bootstrap`, `fleet-git`, `git-entry-cache`, `git-safety-paging`, `fleet-read-notices`, `git-row-render-budget`.

These are targeted fixture/unit checks, not the full suite. Expected injected diagnostic messages remain visible. Machine-readable baseline inventory is in the external task evidence `baseline.json`; reproducible commands and numeric results are recorded here so the plan does not depend on private files.

### Per-step regression gates after approval

- Root cause: minimized failing workload plus paired pre-fix/fixed native log/banner evidence; existing frame-recovery exception and native-abort distinction stays intact.
- Lifecycle: extend the real full-panel ordinary **and coordinator tasks/all** effect guard, inline spawn, late/stale completions and one-render completion. Re-run all five prior failed-extraction cases unchanged, plus mixed-fold independent progress, busy manual refresh, read abandonment/no-progress and remote/held-source identity.
- Pure boundary: builder modules have no transport/provider/domain-writer imports; a real controller publication is frozen before painting. Render a settled publication repeatedly and assert zero domain work, IO, persistence, healthy notify and new read demand. Native callback trees are always fresh.
- UI: existing row budgets/geometry, stage/verdict actions, title/pill tooltips, options/enrollment keyboard dismissal, cursor pagination, task reveal/batches, scroll fades/anchors, pin swap and actual painted selection tests. Harness import changes must preserve their behavioral assertions and frozen budgets.
- Read parity: count deterministic exec/provider/notify work during cold load, same-context return, manual/webhook bursts, pending/settled safety, folds, hidden/disable and source changes. No increase in reads for identical event sequences; no unchanged-frame refetch or perpetual turn/render loop.
- Packaging: build only customization output and validate imports/mappings for every new local module. No source-checkout dependency in emitted mods. Run only the affected tests locally; integration remains CI's job.

### Exact-head before/after protocol

After approval, freeze the effective pre-refactor revision (including workflow-labels if it landed), host/release hashes and native fixture source. Capture fresh baseline before changing runtime code, then alternate baseline/candidate order on the same host/workload. Use existing disposable fixture infrastructure, no live credentials or running agents. Evidence and proof pictures stay outside the worktree in the crew task folder; all owned App/Core/server processes stop in `finally` and are confirmed stopped before reporting.

Matrix: ordinary 9/20 and 15/40 rows/agents, coordinator tasks and All with 4-to-14-worker growth, three repositories and 20/120 unrelated agents, Open/Closed, cold/warm, 100%/130%. Include selected remote source and held-source changes, saved mixed/all folds, pending footer/older PR, scope transitions and overlapping manual/webhook/safety updates. For larger coordinator inventory, report actual mounted counts at the unchanged 60-row/100-item cap; retain separate 30/60-row builder checks, never label a capped 200 inventory as 200 mounted rows.

Record raw sample distributions/counts, p50/p95/max, incomplete markers/exceptions, provider/native collection counts, read counts and owner-to-publication timing under controlled fake transport separately from network latency. Measure **whole synchronous frame/controller+build**, **builder-only**, and deferred lifecycle slices separately; moving cost out of render is not proof of lower end-to-end load latency. Do not log synchronously per component during timed frames. Date.now 1ms resolution and synthetic/native limitations must be stated.

Targets: zero routine interruptions/continuation errors; complete-frame p95 <=20ms and max <=35ms in each bounded matrix cell; no matched-cell median builder regression >2ms; unchanged element/probe/row budgets and <=1 lookup of each native identity collection per ordinary frame. Demonstrate reduced repeated section scans/no-op notifications where baseline counters prove them; report actual gains, not a fabricated speedup. If a target is missed, retain the failed samples and correct the relevant bottleneck or report the gap rather than weakening a threshold. Historical 16/22ms (100%) and 14/19ms (130%) ordinary p95/max are context only, **not current-head acceptance**.

Pair settled screenshots (mask only documented time/animation changes) and native keyboard/pointer interactions at both zooms: Refresh, disclosure/scope, pagination/reveal, enrollment/PR menus, stage/related-agent navigation, pin/unpin/motion and scroll anchors. No new/removed text, labels, controls, styles or changed settings. No deployment/restart of the person's desktop is part of this plan.

## Risks / Trade-offs

- [Failure not yet reproduced / native host missing] -> First outcome cannot complete without a real supported disposable replay and pre-fix failing regression; stop with the exact evidence/tool blocker instead of claiming a fix.
- [Moving work changes first-frame feedback] -> Keep pure immediate scope masking and catch-up busy projection; publication/requests complete after one render; retain Refresh and loading oracles.
- [Abandoned tasks skip cleanup] -> Existing logical expiry and replacement ownership remain; an obsolete completion cannot retire its successor or release native capacity early.
- [Coordinator tasks/all semantics diverge] -> Compose existing owners with separate mode variants; preserve folded unknown-total bootstrap, notice-only sections and task-history eligibility.
- [Geometry reset loses unrepeatable measurements] -> Separate data, native-ID, scroll/reveal, font/zoom and actual-painted lifetimes; keep stale-callback tests and native interaction parity.
- [New cache hides changed labels, ordering or authority] -> Value-only cache keys include accepted fact/provider/disclosure revisions; labels pass through the existing canonical projection unchanged; actions/reads revalidate live.
- [Broad refactor masks regressions] -> One outcome at a time, preserve existing assertions, extract independently with re-export-only compatibility where needed; no unrelated UI cleanup.

## Migration Plan

1. After approval, resolve any landed workflow-labels dependency and freeze the effective baseline; reproduce/fix the view failure first with a focused regression.
2. Extract lifecycle/read owners and complete publication wiring while keeping the existing builders as consumers; targeted regressions per owner.
3. Extract value-driven builders, geometry and action ports; split read/model helpers without changing behavior or request order. Remove only fully migrated forwarding paths.
4. Capture exact-head native before/after/parity evidence and source inventories, document outcomes/gaps, and complete the final outcome only with its acceptance satisfied.

No user data or preference migration. Packaging remains the customization layer and keeps stable mod/native IDs. A rollback is a normal code revert/build through existing guarded deployment when separately requested; never restore private runtime snapshots or host binaries. This planning PR publishes no runtime changes and stops for approval.
