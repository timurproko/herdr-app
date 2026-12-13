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

### Owner decision: reproduction gate skipped (2026-12-13)

The approved plan made reproducing the view error the first outcome. The previous worker downloaded the verified
Herdr 0.1.18 release into the task folder and ran the native refresh replay. It exited before any panel render with
`cannot open the Herdr window: cannot open windows while headless`, because this machine has only Herdr Core. The
owner decided to skip the reproduction and implement the refactor now. The order changes as follows:

1. Modularization comes first, in three behaviour-preserving outcomes.
2. The view-error outcome comes last. It is limited to named render boundaries that report the failing panel part.
   It is not a root-cause fix, and the PR records it as unverified on a real window.

## Goals / Non-Goals

**Goals:** smaller reviewable modules with one responsibility each; explicit inputs (the View is passed as `self`,
never through `this` mixins); geometry, reads and rendering in separate modules; panel parts that each report their
own render failure; unchanged observable UI, request counts and recovery.

**Non-goals:** changing labels/filtering, row wording/order/styles, PR eligibility, refresh timing, pagination/reveal
caps, pinned-source behaviour, saved preferences, host APIs/binaries/watchdog, relay/automation or Core. Also out of
scope for this PR (deferred, see below): the immutable-publication lifecycle, the `pulls.js` split, revision-keyed
projections, and native timings/screenshots.

## Decisions

### 1. View-first function modules behind one-line delegates

Each extracted module exports plain functions whose first parameter is the View (`self`). `main.js` keeps one
delegating method per moved function: `name(...a){return Module.name(this,...a);}`. Code that called
`this.name(...)` before still does so, so internal callers, test fixtures that replace a method on an instance, and
native callbacks keep their exact dispatch. This is not a prototype mixin: nothing is copied onto the prototype at
runtime, and each module's imports are explicit and visible.

The bodies move verbatim, with `this` rewritten to `self`. Behaviour stays the same because:

- module-level constants and helpers live once in `view-shared.js`, and the entrypoint and every module import that
  same definition (the controller-context symbols keep one identity);
- every module imports only bindings the entrypoint already imported, from the same specifiers, so packaging and
  hand-linked test VMs resolve the same mocks;
- the modules hold no state of their own: all state stays on the View and its existing owners.

Alternative rejected for this PR: converting each group into an owner class with narrow ports, as in the original
design. It changes the dispatch that more than 150 existing fixtures rely on, and it cannot be checked against a
native window here. The modules this PR creates are the seams for that later step.

### 2. Module layout

| Module | Responsibility |
| --- | --- |
| main.js | Native View: constructor, owner adapters, init/close, refresh/recovery orchestration, render entry, delegates |
| view-shared.js | Layout constants, controller-context symbols and frame-lookup helpers |
| pull-row-view.js | Three-line PR row, lower-line runs and probes, task/check widgets, label pills, ghost overlay |
| stage-controls.js | Stage/verdict chips, the common stage-width probe, related-agent commands and motion handoff |
| pull-selection.js | Ordinary selection projection: rows, pin, association feedback and read notices |
| ordinary-scroll.js | Ordinary native scroll metrics, retained handles and post-layout motion |
| ordinary-list-view.js | Ordinary list body, messages and the read-notice footer |
| repository-header-view.js | Repository headers, display names, name probes and paging rows |
| coordinator-viewport.js | Coordinator mounted window, measurement, reveal, chunk turns and anchors |
| coordinator-view.js | Coordinator panel tree, enrollment and setup footers |
| panel-view.js | Ordinary panel chrome, Open/Closed strip, PR context menu and its commands |
| disclosure-controller.js | Saved fold state, per-repository read-admission tokens and the options control |
| targeted-reads.js | Selected-PR targeted read and pending-check fallback |
| webhook-reads.js | Webhook subscriptions and dirty/catch-up refresh |
| coordinator-sync.js | Coordinator owner reconciliation and loading/cold projections |
| panel-input.js | Frame input capture and the ordinary entry projection |

A guard test keeps every extracted module within 400 lines / 30KB, forbids direct `herdr` imports, and keeps
`main.js` free of the moved implementations.

### 3. Named render boundaries (diagnostics only)

`framePart` already logs a caught exception with its component and stack, then rethrows. Only the PR row catches
that rethrow and shows its fixed fallback. Today the ordinary header, tab strip and list all fail under the single
`panel` component, so a log line cannot say which part broke. Wrapping each part in its own `framePart` makes the
innermost failing part the reported component. Logging, rethrow, the row fallback and the one deferred retry in
`recoverFrame` stay unchanged. A native deadline interruption still bypasses `catch`, and the surviving marker now
names a smaller part.

## Validation

- Before any source change, all 154 Git-related test files passed (every `tests/*.test.mjs` that names the Git mod,
  its harness or its fixtures). The same set runs after each outcome, after `npm run build`, because
  `git-location` compares the packaged controller with the source.
- No assertion, budget or fixture behaviour is weakened. Harness changes only register the new modules for the
  hand-linked VMs, and widen source-text guards from `main.js` to all Git View modules.
- Before/after source sizes are recorded in `docs/GIT-RENDER-BUDGET.md`. The deterministic row budget
  (`git-row-render-budget`) is the builder-cost oracle, because the moved code is identical.

## What to check on a real App window (unverified here)

1. Ordinary and coordinator panels at 100% and 130% look and respond the same as on `main`: Refresh, Open/Closed,
   disclosure/options, paging and reveal, PR menu, stage/related-agent navigation, pin motion and scroll anchors.
2. When the intermittent view error appears, the `[custom-changes] render failed` or `previous render did not
   complete` log line names a part (`panel-header`, `panel-views`, `pull-list`, `coordinator-list`, `pull-row:*`,
   `repository-section:*`) rather than only `panel`. Record that component, the stack and the host version.
3. The `git-refresh-native` replay (4-to-14 workers, three repositories, 120 unrelated agents) shows no new
   interruptions compared with `main`.

## Deferred follow-ups

- Immutable panel publication with lifecycles independent of rendering (original outcome 2).
- Owner classes with narrow ports in place of the delegates; reducing `main.js` to composition only.
- Splitting `pulls.js` into read policy, reader, queries, model, facts and safety scheduler.
- Revision-keyed projections and changed-only publication (original outcome 4).
- Native paired timings and screenshots, and a reproduced root cause for the view error with its regression.

## Risks / Trade-offs

- [Delegates keep a wide View surface] -> Accepted for this PR to preserve dispatch exactly; the module seams make
  later narrowing reviewable.
- [Verbatim move hides a missed binding] -> Imports are generated from the entrypoint's own bindings (including
  spread usages), and all 154 Git test files run after each outcome, including the hand-linked VMs.
- [Diagnostics mistaken for a fix] -> The PR and docs state that the view error is unverified and list what to check.

## Migration Plan

No user data or preference migration, and no packaging change: the build already ships every file in
`src/plugins/git/mod/`. Rollback is a normal revert.
