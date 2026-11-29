# UI architecture review and refactor plan

**Plan only. No application implementation is included.** Original review baseline: `main` at `5219874e30c22999468181dbdabf693327304857` (includes #104 and #112); native timings and the 34/33/33/32 lookup counts were measured there. **Re-checked against `main` at `36f27664b85610d28500b4ad06b6d650b5097b46`** (adds #111, #115, #118, #119, #121, #122, #123, #124); see "Re-check against current main" below. Git controller line references (`git/mod/main.js`, `agent-links.js`) name the current head; other line references name the original baseline unless stated. Timing is Windows release App 0.1.18, not a promise about every installation.

## Stage one as delivered

Stage one shipped narrower than the roadmap row below describes; the three approved outcomes hold, and these parts are deliberately left for later work:

- **Delivered:** same-folder navigation keeps the committed, painted list and previous pin while the destination footer is pending (`retainsAssociation()`); one discovery lookup per folder for every agent kind, background discovery in waves of two on the unchanged shared admission, and no ordinary sweep while the selected footer read is pending; one native identity snapshot per ordinary render (`spaces()` 31 → 1 reads in a 9-row/20-agent frame). Native complete-frame construction for 15 rows/40 agents dropped from p95 26 / max 31ms to p95 16 / max 19ms at 100% (table in `docs/GIT-RENDER-BUDGET.md`). Tests: `git-navigation-retention`, `git-discovery-waves`, `git-frame-lookups`.
- **Not done in stage one:** extracting separate repository/selection controller classes; moving controller scheduling (`refresh`, `syncAgent`, `loadPulls`, notices) out of `render()` (it still runs there and still yields before IO); retaining the list across a *different* worktree beyond the existing memory restore; native before/after pixel captures (timing was measured; screenshots were not compared pixel by pixel).

## Re-check against current main (36f2766)

What changed since the original review, and what it means for this plan:

- **#124 added a shared exec admission layer** (`src/integration/herdr/exec-admission.js`, wired in `host.js`). Every `exec`, `hc`, remote `readTextFile` and `knownAgents` call from every mod now passes through one cross-mod ledger in `shared('custom.exec.admission')`: at most **eight** soft reservations, FIFO, at most 256 waiting tickets, coalescing of identical concurrent `read:true` calls, silent capped backoff (100ms→2s) on a proven pre-start capacity refusal, a sanitized `App is busy. Try again shortly.` text instead of raw `herdr.exec: 16 execs are running already`, and never an automatic action replay (`openspec/specs/host-execution/spec.md`, `docs/EXECUTION-CAPACITY-AUDIT.md`). Git already passes `read:true` and per-consumer `current` for root, branch, config, canonical, page, footer, notice and CI reads.
  - **Consequence:** the plan's former stage-one outcome "build one bounded deduplicated read service, four slots, cross-mount ownership" is **superseded**. Building a second queue would duplicate #124. Stage one now *adopts* the shared admission and only fixes what remains Git-specific (below). Stages 3–4 no longer need to "route reads through the common service": all facade calls already are.
  - **The red `16 execs are running already` error from the second symptom is addressed by #124** (sanitization plus silent read retry). Stage one keeps that behaviour and adds a test that the Git list survives it.
- **What #124 does not fix, re-measured on the merged head** (`read-count-admitted.mjs`, the original AgentLinks driver wrapped in the real `createExecAdmission`):

  | One due discovery sweep | Offered to the facade (20 / 40 agents) | Native dispatches through #124 admission (20 / 40) | Peak concurrent (20 / 40) |
  | --- | --- | --- | --- |
  | Role-labelled, same folder | 40 / 80 exec | **2 / 2** (coalesced) | 1 / 1 |
  | Unlabelled Claude/A1, same folder | 2 exec + 20/40 hc | 2 exec + hc | **8 / 8** |
  | Unlabelled Claude/A1, distinct worktrees | 40 / 80 exec + 20/40 hc | **40 / 80** exec + hc | **8 / 8** |

  Coalescing only merges identical calls while they are in flight. Distinct worktrees are distinct reads, so demand still scales with agent count; it is now queued instead of refused. The hc column for the admitted run is not reported as a total because the harness ends while queued footer reads are still draining.
  - **New consequence for the navigation symptom:** admission is strictly FIFO with no priority (`exec-admission.js`, `s.waiting[0]?.id===id`). The selected agent's footer `hc read` that ends the cold-Loading mask (`main.js:316`) queues **behind** any due discovery sweep. With 40 distinct worktrees that is up to 80 execs at eight at a time ahead of it, plus Files/Usage/Settings/fleet demand from other mods. #124 therefore removed the red error but can make the cold Loading after a stage-button click **last longer**.
- **The cold-Loading mask is unchanged.** `navigation-repro.mjs` re-run on the merged head: same nine-row array retained, zero execs, one footer `hc read`, body replaced by `git-association-pending` at 100% and 130% until the footer replies (`navigation-repro.json`; the original result is kept as `navigation-repro-5219874.json`). The code path is the same: `syncAgent()` `main.js:277–330` clears `agentResolved`; `associationPending()` `main.js:1432–1441`; `renderPulls()` `main.js:1461–1463` returns before drawing the list.
- **Render is still a controller turn.** `renderPanel()` `main.js:1973–2018` still calls `refresh`, retimes rows, `syncAgent`, `loadPulls`, `loadRelatedPull`, `syncWebhooks`, `agentLinks.refresh`, notices and checks fallback before building. `main.js` has 33 `location()` call sites; feedback helpers still call it unframed. The per-frame lookup counts were not re-measured natively on the merged head; the structure that produced them is unchanged, and stage one re-baselines them as its first task.
- **#119 (quiet collapsed repository groups)** added fold-gated read admission to `main.js`/`aggregate.js` (`docs/GIT-REQUEST-BUDGET.md`, "Collapsed repositories"). Stage one must keep it exactly: collapsed groups start no panel PR reads apart from the ordinary pin. This is now part of stage one's parity suite (`git-quiet-collapsed`).
- **#118** changed the Git activity line to native gradients (the "activity-line change" the brief names) and compact sidebar visuals; **#123** added Start-page space creation (`src/features/tabs/space-creation.js`, `src/shared/space-creation-state.js`, `src/shared/workspace-keys.js`, changes in `spaces/main.js`); **#121/#115** moved plugin update rows into `settings/plugins-update-row.js` and `shared/plugins-update-model.js`; **#111** moved the Usage collector into `src/plugins/usage/store.js` with a reset journal. These change the visual oracle and the inventory for stages 3–5, not the stage-one design.
- **Prerequisites:** #110, #111, #112, #113, #115 and the activity-line change (#118) have merged. **#117 (Trello same-user SSH setup) is still an open draft.** It touches Trello/Settings, not Git; it affects stage 4 only. Stage-one implementation still waits for it per the brief unless the coordinator waives that.

## Findings first

1. **The problem is structural, not nine expensive PR rows.** Git's `View` is simultaneously a repository controller, read scheduler, agent resolver, publication store, geometry owner and renderer. Ordinary rendering still repeatedly resolves live selection. A nine-row, twenty-agent completed frame made **34 spaces / 33 panes / 33 terminals / 32 focus lookups** on the original baseline, despite creating a frame snapshot. The coordinator optimization did not remove this ordinary-path work, and nothing merged since has changed it.
2. **Two different failures look like a redraw.** An uncatchable native deadline abort produces Herdr's last-frame banner. Separately, unresolved selected-agent association replaces an intact list with cold Loading; a folder-key reset can actually discard the active list. Neither requires a changed repository's PRs.
3. **Admission is now bounded, but Git demand is not.** Since #124 every exec shares eight soft slots and capacity refusals retry silently. But Git still offers one config and one canonical read per distinct worktree on every due sweep, and the FIFO queue has no priority. A sweep over many worktrees can fill the shared slots and make the selected agent's footer read (and other panels' reads) wait behind it.
4. **There already is a substantial component kit.** Replacing it with a new UI framework would add another abstraction. Extend the existing `src/ui/` kit, extract repeated compositions and geometry lifetimes, and preserve panel-specific variants rather than flattening their differences.
5. **Existing tests constrain trees better than complete work.** Geometry, probes and interaction coverage is valuable and must remain. But stubbed controller/provider boundaries miss repeated lookups and fan-out; five handwritten aggregate doubles broke in #104 when an internal method was added. Small renderer timings cannot certify a whole controller frame.

**Recommendation:** approve the staged internal refactor below, not a tactical exception or redesign. Stage one covers **both Git symptoms**. Keep all current layout, spacing, sizes, colours, fonts, wording, icons, hover/focus, pointer/keyboard behaviour, motion, settings and saved values. Retaining the list eliminates a failure/transient, not a control or UX change. Never suppress the banner, raise the watchdog, invent a placeholder list, or cache action authority.

## Proposed PR sequence

Each stage is a separate, reversible PR, with its own targeted tests and native proof. The current OpenSpec change scopes implementation to **stage one**; later stages need their own plan/approval. No implementation until approval, and implementation lands **last**, after #110, #111, #112, #113, #115, #117 and the activity-line change. All of these except **#117** have merged (the activity-line change landed in #118). Take the visual baseline from the merged head at implementation time; do not restore this review's older visuals. #119 and #124 are merged and are now part of the baseline stage one must preserve.

| Stage | Delivered change and deleted duplication | Risk and independent shipping boundary | Budget and parity proof |
| --- | --- | --- | --- |
| **1. Git data/publication/render boundary** | Separate repository facts, selection admission, immutable UI publication, geometry and guarded actions; cheap ordinary/coordinator snapshot rendering. Git demand shaped **before** the shared #124 admission: one discovery lookup per qualified folder, background discovery in bounded waves so selection and explicit reads never queue behind a whole sweep. Delete render-driven read orchestration, repeated `location()`/provider projection, the `crewPr` per-agent discovery branch and selection-driven destructive repository resets. Keep existing row builders initially. No second queue. | Medium: association, click motion, stale replies and cross-machine routing. Git-only; no change to `exec-admission.js`, the eight-slot budget, other panels, preferences or polling. | Existing row/geometry/stage/pin/fade/scroll/recovery suites and #119/#124 suites unchanged; add whole-controller selection/refusal tests and command counters measured through the real admission layer. Three repetitions of the native matrix below at both zooms, with real production location/provider helpers; all margins reported. |
| **2. Extract existing component compositions** | Compose Files/Git header shell once; consolidate feedback, list shell and measurement-record lifecycle in `src/ui/`, keeping named variants. Delete duplicated header and measurement plumbing only after second consumer parity. Reuse `ui.js`, `panel-kit.js`, `settings-kit.js`, `sidebar-scroll.js`, `scroll-fade.js`, `reorder.js`, `status-reveal.js`; no replacement framework. | Low/medium: styles and event propagation. Extract one composition at a time; no data or behaviour change. Different visible variants stay different. | Frozen tree/probe/operation budgets cannot increase; existing header/right-edge/scroll/tooltip suites unchanged. Native before/after Files/Git captures, hover/focus/keyboard and scrollbar cases at 100/130%; same workload render p95/max no worse than stage-one baseline. |
| **3. Files and Usage controllers** | Extract file listing/marks/viewer receipts from tree rendering, and Usage collection/account presentation from dialog/summary rendering. Move repeated sorting/formatting/context walks to publication. Delete view-owned read/cache coordination and duplicate width-lifetime logic where the shared geometry registry exactly matches it. | Medium: recycle safety, exact viewer machine/path reuse, accounts and resets. Do not combine deletion/account workers with presentation code. Their reads already pass the shared #124 admission; explicit actions remain separate and unreplayed. Usage's collector now lives in `src/plugins/usage/store.js` with a reset journal (#111); keep that ownership. | Existing file-entry/reuse/delete, Usage pin/refresh/reset/summary suites unchanged. Synthetic native local/remote, hide/show, retained failures, viewer reload, long tree and quota growth; before/after both zooms. Same render-only zero-IO rule; p95/max no worse than baseline and max below 35ms for stated fixtures. |
| **4. Settings and plugin adapters** | Split the Settings navigation/editor controller, plugin check/list/form controller and pure page renderers. Keep declarative Crew/Trello Settings, private transport and capability validation. Settings' group queue stays on top of the shared #124 admission (it already composes with it). Include the new `plugins-update-row.js` / `plugins-update-model.js` (#115/#121) and #117's SSH setup form once merged. Delete duplicated request ownership/status transitions and feature-local generic row compositions, not plugin authority checks. | Medium/high: cancellation, transient secret inputs, projects, unknown write outcomes. Smaller PRs per controller are acceptable; each retains the existing external interface. No generic all-powerful plugin controller. | Unchanged plugin UI/queue/list/transient-form/kind/Trello safety suites; fake slow/offline/refusal/revocation matrix. Native Settings/Crew/Trello before/after at both zooms, no real account or SSH writes. No new queue: request counts measured through the real shared admission. |
| **5. Spaces, Agents and Tabs snapshots** | Publish one indexed native topology per lifecycle revision and derive stable grouping, labels, counts and reorder projections before render. Include #123's Start-page space creation and workspace keys. Keep fresh action/reorder validation. Delete repeated per-row collection scans and superseded helpers; introduce shared typed test adapters rather than per-test controller replicas. | Medium/high: connected-space identity, ordering, focus and drag. Domain-specific projections remain separate; never treat a remembered binding as action permission. | Existing grouping, connected-space, rename, reorder, colour and terminal-launch suites unchanged. Native 20/40-agent, five-space/two-machine, expanded/compact/drag/fold matrix at both zooms; stable counts/focus and no change in read cadence. Zero per-row native lookup growth; complete frame and native error budgets reported. |

“Delete” means remove the old implementation after callers move, not leave two implementations behind a switch. Every stage updates its own ownership/testing docs. A failed parity or margin gate stops that stage; it is not permission to change geometry, lower fidelity or weaken a test.

## 1. Current structure and state ownership

### Inventory

Physical line/byte counts are from authored source at `36f2766`, not generated packages. New since the original review: `src/integration/herdr/exec-admission.js` (131 lines, shared admission), `src/plugins/usage/store.js` (276), `src/features/tabs/space-creation.js` (100). Dense one-line methods mean line count alone understates complexity.

| Module | Lines | Bytes | Responsibilities now |
| --- | ---: | ---: | --- |
| `src/plugins/git/mod/main.js` | 2,055 | 137,584 | Repository/root/page/association state, timers, actions, publication, ordinary/coordinator rendering, pin motion, measurements, failures |
| `src/features/settings/main.js` | 1,151 | 58,448 | Navigation, host selection, editors, update/permission/profile state and page composition |
| `src/features/settings/plugins-ui.js` | 1,136 | 82,264 | Declarative rendering plus checks, forms, list operations, focus, sessions and cancellation |
| `src/plugins/crew/plugin.js` | 1,119 | 75,358 | Declarations, capability/tool/project checks, transports, explicit operations and launch gates; not a private visual renderer |
| `src/plugins/git/mod/pulls.js` | 660 | 47,961 | Pure normalization mixed with request ordering, rate state, mutable facts and shared leases |
| `src/features/spaces/main.js` | 641 | 36,499 | Lifecycle/provider refresh, Git metadata, topology, reorder and rendering |
| `src/plugins/files/mod/main.js` | 607 | 37,559 | Filesystem shell scripts, tree cache, viewer/open/reload identity, menu/dialog and row rendering |
| `src/ui/ui.js` | 495 | 34,657 | Tokens and generic elements/interactions, feedback, dialogs and collapsibles |
| `src/plugins/crew/fleet.js` | 486 | — | Status transport, leases, verification, durable display and action-context projection |
| `src/features/agents/main.js` | 454 | — | Status/grouping/order/folds and expanded/compact rows |
| `src/plugins/usage/mod/main.js` | 434 | 36,628 | Dialog and summary, account/refresh interaction, quota formatting, measurements and reset UI |
| `src/plugins/git/mod/aggregate.js` | 361 | 27,061 | Task scope, inventory/facts, read pump, publication, safety and focus validation |
| `src/plugins/git/mod/agent-links.js` | 250 | — | Discovery IO, canonical-folder and association caches, topology matching and fresh focus confirmation |
| `src/ui/settings-kit.js` / `panel-kit.js` | 219 / 94 | 15,974 / 6,497 | Existing shared Settings/control and panel/dialog compositions |
| `src/plugins/trello/plugin.js` | 42 | 2,484 | Declarative Settings only; actions in `actions.js` (211 lines), protected worker implementation in `.cjs` modules |

### Data flow today

- Every sandbox receives local packaged helper copies through `customization.json` and plugin `panel.json`; those copies are intentional runtime isolation, **not independently authored duplication**. Only `src/integration/herdr/host.js` imports native Herdr. Preserve that facade and package-relative imports.
- Git state is largely mutable fields on `Changes`: `resetRepository()` (`main.js:148–174`) resets facts, association, pages, publication and motion together. `Publication` / `PresentationMemory` already provide bounded runtime return memory (`presentations.js`); `RowPresentations` already memoizes pure row facts. These are useful foundations, not reasons to add another cache.
- Git render (`main.js:1869–1976`) captures topology/settings, then calls controller methods, read admission, notices, safety and row builders. Ordinary render mutates retimed facts and calls `syncAgent`, `loadPulls`, `loadRelatedPull`, webhooks and `agentLinks.refresh`. Coordinator render uses the stricter per-frame provider context added in #104. Both ultimately use the same PR-row implementation.
- Native measurements arrive after layout. Git owns line widths, intrinsic text probes, zoom/request IDs, ordinary/task scroll owners, pin geometry and repository-title widths. Native handles cannot be serialized or cached as UI trees. Existing size-change-only semantics make invalidation/lifetime correctness essential.
- Files keeps Maps/Sets for entries, loaded times, open folders and pending paths on its view (`files/mod/main.js:185–210`). `render():579` calls `sync()` which can schedule a refresh. `directory()` / `directories()` (`:53–120`) contain service operations in the same file as rows.
- Usage separates its collector/cache/preferences in `store.js` but formats/selects windows and mutates summary presentation during rendering (`usage/mod/main.js:64–118`); repeated `settings()` reads occur per progress/value. The summary and dialog share the model but not all geometry plumbing.
- Settings has a single declarative plugin renderer, not separate Crew and Trello widgets (`plugins-ui.js:1–20`). State still lives in dozens of `view.plugin*` fields (`:61–117`), alongside native input/focus entities. `main.js:995–1147` composes navigation, host/page selection, scroll identity and editor footer. Crew/Trello declarations use registry operations; their private workers must stay outside generic UI.
- Spaces already refreshes via its existing 250ms lifecycle (`spaces/main.js:94`); its render still reconciles colours, rename, drag and full projection (`:618–645`). Agents builds grouping/ranks/order and repeated row lookups during render (`agents/main.js:300–454`). Do not add a second topology poller.
- Persistent choices are intentionally separate: typed plugin settings in `shared('custom.plugins')`, Git disclosure/view in localStorage, sidebar hold in sessionStorage, private portable preferences through allowlisted snapshots. PR data, queued jobs, credentials, geometry, worker identity proof and native handles are not preferences.

## 2. Structural problems, with evidence

### A. Render is a controller turn

`main.js:1900–1950` does far more than construct elements. Inline-spawn behaviour means merely calling a scheduling helper can begin work during render unless explicitly yielded. `AgentLinks.refresh` already yields before IO (`agent-links.js:142`); other paths have different guards. Centralizing a “no read dispatch / no mutation publication / no notify during render” contract is safer than remembering which method yields.

The ordinary feedback helpers (`main.js:1354–1395`) repeatedly call unframed `location()`, `associationError()`, `repositoryPresentation()` and `pullSelection()`. `location.js:24–53` walks spaces/panes/terminals and resolves focused cwd. `cachedRepository()` / `cachedAssociation()` (`agent-links.js:82–94`) also enumerate live targets rather than accept already prepared presentation identity. The row path's `stageDescriptor():924–925` correctly uses `location(this.agentPresentation)`, but surrounding controller/feedback work does not. Fixing only the row would miss the majority.

The measured nine-row completed frames have exactly 34/33/33 space/pane/terminal reads, 32 focused reads, 3 settings reads, 3 selection projections, 6 association-error evaluations and 18 line builds. Profiled 130% means: feedback ~4.24ms inclusive, row construction ~6.29ms inclusive, space-provider calls ~5.90ms inclusive. These categories overlap; **do not add them**. They locate work, not an exclusive flame graph.

### B. Selection and repository lifetime are entangled

`folderKey` (`main.js:40`) is `[cwd,on]`, while agent selection keys the whole location object. Same canonical repository is not the same folder key. On a different worktree/folder, `refresh():206–234` calls `resetRepository()` unless valid click motion retains it or an exact canonical cache restores it. The next root/identity/page reads can leave no last-good active publication if the mapping is absent or invalidated.

Even **identical cwd/machine** need not reset any PR facts to flash Loading. `syncAgent():289–329` clears `agentResolved` for a new selection and starts a footer read; `associationPending():1363–1372` becomes true; `renderPulls():1394` returns `git-association-pending` **before drawing the existing list**. A deterministic reproduction at both zooms retains the very same nine-row array, dispatches **zero execs and one `hc read`**, yet renders Loading until the held footer replies (`navigation-repro.json`). This distinguishes list masking from list reloading.

Pointer motion can temporarily hide the defect: `beginAgentMotion()` (now `main.js:956–975`) and `PinSwap.start():22–36` require current bounds, recent press, matching selection and geometry. Keyboard activation clears the press (`main.js:971`), unmeasured/stale geometry refuses motion, and the three-second wait is bounded. **List retention must not depend on an animation being armed.** Preserve immediate navigation, the existing animation/cancellation policy, and atomically commit the final association; keep the previous coherent published layout during same-repository resolution, not an intermediate unpinned destination.

### C. Deduplication is not an execution budget

> **Updated for #124.** The counts in this section are demand *offered to the facade*, measured on the original baseline when the facade forwarded straight to Core. Since #124 the facade queues that demand into eight shared slots and coalesces identical in-flight reads; see the admitted counts in "Re-check against current main". The demand itself is unchanged, and the red `16 execs` error is now replaced by silent queuing.

`AgentLinks.refresh()` (`agent-links.js:120–171`) spawns one task for every due agent. Ordinary render passes no membership filter (`main.js:2018`). Each `crewPr` target separately calls `repository()` before the shared-folder branch (`agent-links.js:143–147`); it therefore misses the later `folders` Map's coalescing (since #124 the transport coalesces it instead, only while the identical calls overlap). `repository():60–75` starts a `git config` per call, then canonical `gh repo view` when the fingerprint cache misses. `GitReads.read():79–112` serializes only a known repository scope; these canonical lookups have no repository yet, so receive unique IDs and no per-repository tail. Config commands bypass `GitReads` completely (they now pass the shared admission).

Counts below execute the real AgentLinks/pulls code with synthetic transport. “Peak” is simultaneous admitted exec invocations, not actual spawned OS children; a real Core refuses excess invocations. No real GitHub/agent calls were made.

| One due discovery sweep | 20 agents: exec / hc / peak exec | 40 agents: exec / hc / peak exec |
| --- | --- | --- |
| Role-labelled, all same folder, cold fingerprint | **40 / 0 / 20** | **80 / 0 / 40** |
| Unlabelled Claude/A1, all same folder | **2 / 20 / 1** | **2 / 40 / 1** |
| Unlabelled Claude/A1, distinct worktrees | **40 / 20 / 20** | **80 / 40 / 40** |

A **single navigation** has no one universal exec count. Warm same-folder known-role selection can require zero; unknown Claude association adds one `hc read`, not automatically a page reload. If discovery TTLs are due, that navigation's render also admits the sweep above. A new unmapped worktree additionally requires two root/branch execs, one canonical repository exec and the selected page request, plus optional detail/older-PR/notice reads. These are shared conditions, not twenty operations caused by each PR row.

A **single manual Refresh** (`main.js:2031–2040`) invalidates all AgentLinks fingerprint/entry caches, runs two root/branch execs and one selected page exec in the simple successful Open case. It can add one selected footer `hc read`. A page needing check details adds a detail batch (up to 20 PRs); compatibility totals can add one count read; older linked PRs and setup/enrollment/account diagnosis add their existing conditional reads. Thus with twenty due role-labelled agents the controlled minimum is **43 exec calls** (40 discovery + 2 root + 1 page), with **at least 20 offered concurrently** in the config wave; forty agents make **83**. A normal no-candidate simple warm refresh is three execs, not 43. Counts are for command invocations; the `node` GitHub wrapper's child `gh` is not a second host exec slot. `hc read` is reported separately because the public facade exposes it separately, not asserted to consume a Core exec slot.

Core 0.1.22 hardcodes `MAX_RUNNING=16`, acquired before process spawn. On the original baseline one 20-agent wave was enough to exceed it, which explains the red error in the second symptom. Since #124 the app keeps at most eight reservations of its own and retries refused reads silently, so the error no longer reaches the panel; the remaining cost is **waiting**: FIFO admission puts the selected footer read behind the sweep. The pre-start-refusal classifier from Settings now lives in `exec-admission.js`. GitHub rate limits and native execution saturation are **different**; do not turn `16 execs` into a 15-minute GitHub cooldown.

### D. Geometry and native builders amplify unrelated work

`main.js:1107–1184` creates native available/natural-width probes, keyed text caches and changed-only callbacks; `:1320–1351` and `:1450–1465` manage native scrolling; repository headers have another measurement lifetime (`:1590–1620`); stage sizing has panel-level probes (`:985–1004`). Usage progress/summary widths (`usage/mod/main.js:64–95,139–145`) and Settings collapsible body measurement (`settings-kit.js:143–151`, `ui.js:420–445`) use related but not identical lifetime rules.

Measurements are necessary for the exact overflow/zoom/animation contract. Do not replace them with character estimates, extra per-row probes, observers or a frame loop. Extract a bounded, generation-checked geometry owner that lives as long as each native element ID. Keep measurements out of domain snapshots and notify only from accepted changed post-layout facts. Remove redundant controller work before considering fewer native elements; frozen row/probe budgets already protect rendering fidelity.

### E. Shared primitives exist; repeated compositions still drift

- Files header (`files/mod/main.js:582–596`) and ordinary Git (`git/mod/main.js:1951–1969`) repeat the same border/surface/section/hover/tools composition; coordinator Git has another header (`:1805–1818`). Their domain title slots and action admission differ. Extract the shell, not a universal header that silently drops a slot or changes padding.
- Generic `panelMessage()` exists (`panel-kit.js:28–34`); Settings also has `workingStatus()` and `loadingStatus()` (`settings-kit.js:51–60`), while Git owns special cold/warm feedback and header-aligned body messages (`main.js:1375–1390`). Share foundational parts, preserve semantic variants.
- Spaces/Agents already share `sidebarScroll`, passive fades, numeric/disclosure rails and reorder helpers. Git uses the same metrics/fades but duplicates native-handle/anchor/measurement composition for ordinary and task lists. Files uses its own plain scrollbar tree (`files/mod/main.js:597`); Usage/Settings use dialog scroll rails. These are not all interchangeable lists.
- Settings `actionButton()` / `actionTrigger()` repeat size/disabled/style rules (`settings-kit.js:73–84`), and Usage defines 80×24 reset-button geometry locally (`usage/mod/main.js:18`). Use existing tokens/compositions where exact, not copied constants. Special stage/robot/pin controls have deliberately different semantics.
- Tooltip policy is spread across Files unconditional filename hover (`:562`), Git full titles plus fit-driven lower lines (`:1142–1184,1258`), and Usage/Settings HoverCard/Popup (`usage/mod/main.js:82–83`, `settings-kit.js:22–39`). Sharing a tooltip helper without retaining fit/focus/delay policy is a behaviour change.

### F. Test fixtures mirror private structure

`tests/git-scroll-anchor.test.mjs:8`, `git-scroll-fades.test.mjs:15`, `git-native-scroll.test.mjs:15`, `git-measurement-lifecycle.test.mjs:67` construct aggregate objects by hand. #104's review-2 report records five suites failing on `aggregate.frameContext is not a function`; fixing doubles restored tests but did not improve ordinary-path coverage. `tests/support/git-row.mjs:1–64` is a useful shared actual-renderer harness, but defaults stub AgentLinks/aggregate/location. Component budgets there cannot see repeated real selection/provider work.

Keep existing geometry and interaction oracles unchanged. Add controller-level integration harnesses with real location/provider/admission and fake only the host/transport. Later migrate handwritten doubles to a versioned snapshot adapter with reusable contract tests; do not rewrite assertions to match a new architecture or relax frozen baselines.

## 3. Native reproduction and profile

### Method and limits

External proof root: `C:/Users/tprokopiev/.crew/tasks/ui-arch-review`. `make-ordinary.mjs` derives a disposable driver from shipping `tests/features/git-refresh-native.mjs`; `ordinary-native.mjs` mounts production Changes, AgentLinks, location, row, publication and provider code. Crew is disabled so this is **ordinary mode**, selected local Claude Code, one repository, five synthetic spaces over local/pc2, agent population growing from four to 20/40 while open. Native layout and elements are real; topology and command results are synthetic, no real terminals/accounts/network. A sibling repaints every 33ms. Forty controller ticks run at 100ms; root refresh occurs every five ticks. No infinite loop, watchdog override, banner suppression or production edit.

Final `contexts-v2` data includes task counts, **13/13 checks**, managed Build/Review and known agent targets. Fifteen rows are deliberately all returned/mounted to measure expanded-page render cost; this is not a claim that production first-page pagination requests fifteen rows. Selected known PR 1 is pinned, with other rows under the repository header. Frozen source hashes, executable/archive hashes, logs, timestamps, screenshots and shutdown receipts accompany every run. Construction is `Date.now()` at 1ms resolution around the complete JS/native-tree build, **not subsequent layout/paint or live-input latency**.

### Final rich ordinary matrix

| Rows / total agents | Zoom | Profile | Complete frames | p50 / p95 / max ms | Nominal margin to 50ms | Incomplete marker |
| --- | --- | --- | ---: | --- | ---: | ---: |
| 9 / 20 | 100% | counters/timing | 46 | 16 / 20 / 26 | 24ms | 0 |
| 9 / 20 | 130% | counters/timing | 46 | 16 / 32 / 45 | 5ms | **1** |
| 15 / 40 | 100% | no method instrumentation | 48 | 24 / 30 / 38 | 12ms | **1** |
| 15 / 40 | 130% | no method instrumentation | 46 | 22 / 29 / 32 | 18ms | 0 |

Receipts respectively: `gr-hKj81N`, `gr-GFXODU`, `gr-lEcseu`, `gr-1USfoV`. A completed frame's max excludes interrupted frames; positive nominal margin **does not disprove** an interruption. These are observed failures, not a threshold-only inference. At nine rows the interruption occurred with method instrumentation; no claim that this alone reproduces the person's exact uninstrumented live nine-row case. A screenshot requested after the marker can already show the once-only recovery; the final rich nine-row screenshot does show the expected tasks/checks/stages, but did not catch the transient banner.

Earlier controls on the same source (tasks/stages, no visible checks) repeated nine-row/20-agent 100% three times at maxima 38/26/49ms without interruption; 130% reached 46ms without interruption. Fifteen-row/40-agent profiled 100% runs recorded 8/3/2 incomplete markers at complete-frame maxima 57/55/53ms. **`gr-Gzyd2d/interruption-1.png` visibly captures the actual Herdr last-version/interrupted banner.** Uninstrumented 15-row controls reached max 43ms/50ms at 100/130%; the latter had one incomplete marker (`gr-AROQJA`). Earlier fixtures labelled `richChecks:true` mistakenly supplied a flat rollup overwritten by page normalization; their pictures lacked checks. They are retained as controls, not accepted as rich-check proof. `contexts-v2` corrects that envelope.

The complete record is `summary.json` plus all per-run receipts/logs, not just successful runs. One outer-command timeout interrupted `gr-q3WBhM` before receipt; it is excluded. `cleanup.json` confirms its socket is gone and isolated Core is not running. Other concurrent disposable testing on this desktop was observed during the early exploratory matrix; timings are workstation measurements, not isolated hardware benchmarks or exclusive attribution to one helper. Repeat controlled before/after on implementation day; do not claim a universal latency guarantee from these numbers.

### Why can render exceed the native deadline?

The host must synchronously accept a complete native tree from QuickJS. Nine rows do not bound total work: live topology/provider/association projections and controller scheduling happen first, then visible and intrinsic-probe builders cross the native bridge. Topology grows independently of PR count. Bounded row count plus bounded per-row nodes is therefore insufficient when the rest of the frame repeatedly enumerates every agent/space or rebinds a provider. Native interruption bypasses JS catch/finally (`main.js:1869–1899`); a row marker identifies where execution stopped, not the sole cost centre. The host keeps the last successful tree and displays the real failure banner. The existing 64ms once-only retry can recover but cannot supply missing headroom.

Review-2 of #104 independently found 2,300 completed coordinator samples, no interruptions, but eight runs over the 35ms margin and one **completed 54ms** sample. That is historical timing evidence, not a native abort. Elapsed construction measurement and native watchdog observations are distinct; never equate max ≥50ms with a caught abort or max <50ms with proof of safety.

## 4. Target architecture

```text
native events / current lifecycle / explicit commands
          ↓
transport admission + repository/agent/provider services
          ↓  fresh captured identity, cancellation, generation checks
normalized immutable facts → pure indexed selectors
          ↓
atomic committed UI snapshot + same-scope last-good snapshot
          ↓
small render(snapshot, theme, geometry) → existing shared kit → native tree
          ↑                                 ↓
post-layout geometry updates           typed action intent
                                            ↓
                                 fresh action-time verification
```

### Ownership and invariants

- **Data/service layer:** canonical machine/repository/credential route, pages/cursors, PR facts, agent topology/role index, footer association, verification and read diagnostics. Controllers receive results and publish once; render never reads providers, starts transport, sorts full inventories, writes storage, logs synchronously or notifies. Keep the existing lifecycle/cadence; do not add a daemon/poller.
- **Publication layer:** versioned immutable value containing selected-tab rows, counts/uncertainty, scoped errors, pin identity, headers/folds, current work state and existing notice presentation. Reuse current bounded memory (four contexts/4096 rows/256 mappings) rather than create an unbounded cache. Repository inventory lifetime is not selection lifetime. A same-qualified-repository association update retains the previous coherent list/pin layout until the destination is resolved; then publishes one final layout. Unknown repository/machine/routing cannot borrow content. An authoritative absence or incompatible identity can retire it.
- **Render layer:** pure cheap tree construction from snapshot and read-only geometry. Preserve IDs, row/probe counts, tree order and event hit targets on the first extraction. Build fresh callbacks/elements per frame; cache only immutable facts/style/layout decisions. No cached native element trees. Top-level one-time host theme/zoom/scroll-handle geometry adapters are allowed; **zero per-row provider/native identity calls**.
- **Geometry layer:** bounded per-native-ID/activation/zoom/style/text records, separate from domain facts, with post-layout changed-only acceptance. Preserve pin/scroll handle lifetime, old-callback rejection and the host's missing scrollbar-notification limitations. A render may sample the real handle without causing work; no viewport spacers, guessed widths, new intrinsic probes or JS animation loop.
- **Action layer:** callbacks carry stable intent IDs, not authority-bearing cached target objects. On activation re-resolve live machine/terminal/PR/role, membership, verdict, enable generation and current route. Recheck after every asynchronous yield before dispatch/publication. Stale/offline/ended targets stay inert with exactly existing accessible semantics. Remembered rows never authorize focus, reads, private writes or a replacement coordinator.

### One read budget: adopt #124, shape Git demand before it

#124 already provides the host-wide budget this section originally proposed: one cross-mod ledger, eight soft reservations, at most 256 waiting tickets, coalescing of identical in-flight reads, per-consumer `current` retirement before dispatch, silent capped retry on proven pre-start refusal and no action replay. Stage one **does not add a second queue, change the eight-slot limit or edit `exec-admission.js`**. Its job is to stop Git from offering more demand than it needs, and to keep the reads that end a user-visible wait from queueing behind background work:

- **One discovery lookup per qualified folder.** Deduplicate config/canonical discovery by machine + normalized cwd + effective routing fingerprint + generation inside AgentLinks, for every target kind, including the `crewPr` branch that bypasses the `folders` Map today. Transport coalescing stays as a second line, not the mechanism.
- **Background discovery in bounded waves.** A due sweep submits at most **two** discovery reads to the shared admission at a time per Git consumer; the rest wait inside Git, where obsolete targets are retired without ever taking a ticket. With the shared FIFO, a selection footer read, root/branch read or explicit Refresh then waits behind at most two Git discovery reads plus other panels' demand, never behind a whole 40- or 80-call sweep. Git's total footprint in the shared queue stays well under the eight slots, leaving room for Files, Usage, Settings and fleet.
- **Selection reads first.** On navigation the selected agent's footer read is submitted before any sweep the same render would start; the sweep is deferred until the selection resolves or fails.
- **Refusal and failure never replace a list.** A refused read is already retried silently by #124; a timeout, failed transport or quiet obsolete reply keeps the last coherent same-repository list, paging and scroll. Existing failure text and diagnostics remain where they show today. No new status message or queue UI.

GitHub rate cooldowns, `GitReads` per-repository ordering, one-shot manual credit, final-fact caches and #119's fold-gated admission are unchanged. Explicit actions stay single-dispatch per invocation.

**Decision for the person (not chosen silently):** the alternative is a priority lane inside the shared admission so every panel's interactive reads overtake background reads. That changes `host-execution` behaviour for all mods and belongs in a separate change; this plan recommends the Git-only shaping above.

### Explicit budgets

- Warm unchanged frame: target median ≤10ms; small ordinary/coordinator 9–15-row p95 **≤20ms**; all complete-controller matrix samples **≤35ms**, leaving a nominal 15ms below the unchanged 50ms watchdog. Cold/invalidation frames also must meet 35ms; no excluding the expensive frame because it is cold.
- Existing 60-PR/100-item coordinator cap and incremental reveal remain. Larger capped batches target p95 ≤25ms and max ≤35ms; the historical below-20ms-at-100-mounted target was not met and is not newly claimed here. Ordinary expanded pages cannot be silently capped or virtualized to satisfy a budget.
- No per-row native identity/provider lookup, IO dispatch, storage write or render-time notification. One prepared topology/selection/provider projection per controller publication; render-time row count does not multiply it. Existing frozen element/operation/probe limits must pass unchanged.
- Shared admission unchanged (eight soft slots, 256 waiting, from #124). Git holds at most two background discovery reads in it per consumer; a selection footer read waits behind at most those two plus other panels' demand. Nominal call reduction target for a warm same-repository known association: **zero page/root reload solely due to agent selection**; a due footer may read once, a due background check retains its existing cadence. One config/canonical lookup per due qualified folder, not per role-labelled agent.
- Preserve existing watchdog, component markers, caught-row diagnostics, last-good native fallback and bounded retry. Failure/margin tests fail honestly, never widen thresholds or suppress warnings.

## 5. Visible differences requiring the person's decision

No convergence is chosen here. Default migration keeps **all existing variants**. If a single standardized appearance is desired, the person must decide each row below in a separate design change; shared code need not mean identical styling.

| Surface | Existing visible/behavioural difference | Decision if convergence is requested |
| --- | --- | --- |
| Refresh | Files spins only for manual refresh; Git stays static with its under-header activity; Usage rotates only the initiating icon and blocks all collector refreshes; Settings has section-scoped minimum feedback. | Which per-surface feedback to retain; current plan retains all. |
| Loading/error | Git cold blue dot and warm line, 28px header-position messages; Files compact text/bulb at tree origin; Settings Checking in a fixed 72px status rail; centered `emptyState` elsewhere. | Height/anchor/colour/wording cannot be chosen by a generic helper. Keep separate variants. |
| Headers | Files includes folder/full-path hover and optional back; Git intentionally has no repository in its main header; Usage is a dialog with host/account/settings tools, not the sidebar header. | No removal/relocation of slots/tools as a side effect of reuse. |
| Rows and trailing controls | PRs are 74px with three lines/3px trailing inset, managed stages and separate verdicts; Files is a depth-indented tree; Spaces uses badge/branch/tag rails; Agents has age/status rails. | Share geometry primitives only; no universal row height, right rail or icon reservation. |
| Scroll surfaces | Git/Spaces/Agents passive 40px fades; Files native tree scrollbar; Settings/Usage inset dialog rail. Git batches mounted coordinator rows but ordinary pages use cursors. | Do not add fades/batching to Files or virtualization to Git without a separate request. |
| Tooltips | Files always shows full filename; Git titles always hover but lower lines only when informative and stages never hover; Usage HoverCard uses 400/100ms timing; Settings description hint also opens on keyboard focus. | Content, delay, focus and parent-tooltip inheritance are separate policies, not one default. |
| Buttons/tabs | Sidebar targets 24px, general controls 28px, Settings action 80×24 and picker footer 26px; stage/verdict 18px high; light category tabs differ from bordered segmented settings choices. | Do not silently replace one with another or change keyboard/disabled treatment. |
| Disclosure | Repository global default/exceptions are restart-local, Spaces parent folds and Agents group folds have different identities and selection disclosure behaviour. | Reuse disclosure elements, not one persistence/action model. |

## 6. Proof required per implementation PR

Before each stage, take the merged-prerequisite head as the byte/geometry/pixel baseline and record source/executable hashes. Existing geometry and interaction suites pass **unchanged**, including `git-row-render-budget`, `git-stage-box-geometry`, `git-right-edge`, `git-stage-chips`, entry/motion, native-scroll/anchor/fades/measurement-lifetime and render-recovery. Tests relevant to later stages stay local to those stages; no full local suite.

Native Git regression matrix, both **100% and 130%**, at least **three serial repetitions per cell**, no method timing instrumentation in acceptance runs (separate profiling run):

- Ordinary single repository: 9/15 loaded rich rows; 20/40 agents across five spaces/two machines; selected Claude Code and A1, known label and held/failed/absent footer; mixed Build/Review/Approved/verdict/robot, checks/tasks and long labels.
- Same-folder and different-worktree navigation: stage pointer, stage Enter/Space, robot, tab/sidebar/keyboard; with/without an existing PR pin, cold geometry, repeated clicks, reverse/no-PR switch; header hold pressed/unpressed. The shown same-repository list must never become cold Loading/error-only. Coherent final association and existing 320ms motion remain exact.
- Coordinator: 4→14 worker growth while open, 20/40 and existing 120-unrelated stress, live/history/multiple repositories, cold partial/failure and warm return. Continue 30/60 mounted-budget and 100/200-inventory cap controls. Full production location/provider code, no stand-in returning a constant location.
- Refresh overlap: root/page/target/footer held independently; manual, periodic, webhook and checks; obsolete replies, alias races, read refusal with 16 occupied fake slots, disconnected/reconnected remote, hide/disable/generation rollover and duplicate mod mounts. Count started/queued/deduped/peak transports through the real #124 admission (not a stub that bypasses it), prove a selection footer read waits behind at most two Git discovery reads, and prove fresh dispatch/publication/action revocation after yields. Collapsed groups (#119) start no panel PR reads during any of these. Never create sixteen real live jobs to test refusal.
- Native geometry: unchanged PR/header/tooltip edges at widths 280/320/360/390/480, warm/cold measurement, zoom change and unchanged-size re-entry, scroll thumb/track/wheel/keyboard, folds, reveal, anchors and ghost overlays. Native before/after captures show hover, keyboard focus and motion phases, not only rest frames. Controller-driven pictures do not prove pointer hit-testing; include native input against the disposable window where applicable.

Report all samples, p50/p95/max, abort counts, nominal `50-max` margin and failure cells; include cold/growth/loaded subsets and **actual mounted counts**. Separate builder, selector/controller, queue and later layout/paint measurements. Inspect screenshots **and** native logs; `status.errors` alone misses last-frame banners. Stop every owned App/Core/server before handoff. Baseline failures remain failures, not evidence that a relaxed target is acceptable. No before/after refactor result is claimed by this plan.

## 7. Work performed for this review

- Read the supplied ordinary-view and navigation screenshots and #104 implementation/review reports, the current architecture/development/plugin/testing contracts and relevant OpenSpec requirements.
- Eight targeted existing suites passed: `pr-agent-links`, `git-agent-entry-layout`, `git-entry-cache`, `git-refresh-frame`, `git-row-render-budget`, `git-stage-box-geometry`, `settings-request-queue`, `plugin-ui-contract`, each via `node --experimental-vm-modules tests/<name>.test.mjs`.
- External `navigation-repro.mjs` passed its same-folder list-masking assertions at both zooms. External `read-count-driver.mjs` measured the six discovery cells above against actual AgentLinks/pulls modules. No repository test was weakened or edited.
- Disposable native experiments and their intentionally failing 35ms/abort gates are described above. All completed receipts confirm App/Core shutdown; the timed-out exploratory driver has separate no-window/no-Core cleanup evidence. No live desktop, terminal, agent, account, credential, deployment, binary or Core document was changed.
- **Re-check on `36f2766` (after #111–#124):** merged main into the plan branch without conflicts; re-read the changed Git, admission, Settings, Usage, Spaces and Tabs sources and the new `host-execution` spec. Re-ran `navigation-repro.mjs` (same result as the original baseline) and a new `read-count-admitted.mjs` that wraps the original discovery driver in the real `createExecAdmission` (table in "Re-check against current main"). Eleven targeted suites passed on the merged head: the original eight plus `exec-capacity`, `exec-read-lifecycle` and `git-quiet-collapsed`. The native timing matrix and per-frame lookup counts were **not** re-run; stage one's first task re-baselines them on the implementation-day head.
- Scope limitations: no direct profile of the person's installed process or network saturation; no proof of one unique historical cause; no full cross-panel native performance census; no implementation parity claim. Static evidence outside Git identifies coupling/reuse candidates, not measured bottlenecks in every other panel.
