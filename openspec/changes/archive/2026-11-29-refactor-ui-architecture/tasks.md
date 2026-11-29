# Tasks

Implementation is blocked until explicit approval and PR 117 has merged (the other named prerequisites have). These three groups match this draft's three Implementation outcomes in order and implement only roadmap stage one. Later roadmap stages require separate proposals/PRs. No implementation box is complete in this planning submission.

## 1. Git publishes independent immutable repository and selection presentation

- [x] 1.1 Same-folder agent navigation keeps the committed, already painted list and the exact pin last painted (footer, tab, branch or none) while the destination footer read and any targeted read of an older destination PR are pending, independently of click motion, and publishes the destination layout once (`retainsAssociation()` / `associationMasked()` / `pullSelection()` hold in `main.js`).
- [x] 1.2 Cold, uncommitted, never-painted and new-folder entries keep the existing Loading; a failed footer or targeted read keeps the list with the existing actionable error, authoritative absence releases to the final list; `tests/git-navigation-retention.test.mjs` covers held, successful, refused and absent older destinations and tab/branch/no-pin sources at 100/130%, and the existing entry, association, motion and geometry suites pass unchanged.
- [x] 1.3 Document the same-folder retention rule and its presentation-only authority in `docs/ARCHITECTURE.md`.

## 2. Git keeps its demand on the shared execution admission small and selection-first

- [x] 2.1 Deduplicate config/canonical discovery per machine and folder for every target kind, removing the `crewPr` per-agent branch; `tests/git-discovery-waves.test.mjs` counts one config and one canonical read per folder for 20/40 agents through the real `createExecAdmission`.
- [x] 2.2 Submit background discovery in waves of at most two shared-admission reads per `AgentLinks` consumer, drop obsolete waiting targets without a ticket, and skip the ordinary sweep while the selected footer read is pending; the counted test shows a selection read waits behind at most two discovery reads.
- [x] 2.3 Refused, failed and obsolete reads keep the last list: refusals are retried by the unchanged shared admission, and the existing `exec-capacity`, `exec-read-lifecycle`, association-recovery and `git-quiet-collapsed` suites pass unchanged.
- [x] 2.4 Document the per-folder formula, wave size, ordering and the unchanged shared admission in `docs/GIT-REQUEST-BUDGET.md`.

## 3. Ordinary and coordinator Git render prepared snapshots cheaply without UI changes

- [x] 3.1 Every synchronous ordinary-render lookup (`location`, `settings`, machines, AgentLinks cached repository/association/label) reads one frame snapshot; callbacks and async work resolve live state; `tests/git-frame-lookups.test.mjs` proves at most one read per native collection per frame, unchanged from 9/20 to 15/40 at 100/130%, with no exec/hc dispatched during render.
- [x] 3.2 Row, header, feedback and geometry builders, element IDs, probes, tooltips, hit targets and motion are unchanged; the existing geometry, interaction and frozen render-budget suites pass unchanged.
- [x] 3.3 The native watchdog, render markers, caught-row diagnostics and once-only retry are unchanged; the frame is passed explicitly rather than held in ambient state, so a native deadline abort cannot leave it in use, proven by an uncatchable-timeout regression in `tests/git-navigation-retention.test.mjs`.
- [x] 3.4 Document the ordinary frame snapshot, its authority limits and the counter test in `docs/GIT-RENDER-BUDGET.md`.
- [x] 3.5 Background agent discovery is dispatched from one post-render turn (`scheduleDiscovery()`), never while a frame is built; `tests/git-frame-lookups.test.mjs` asserts none during render, discovery in the turn, and no further frame requested in steady state. Page, targeted, webhook and disclosure reads stay in render because they set busy state the same frame shows.
