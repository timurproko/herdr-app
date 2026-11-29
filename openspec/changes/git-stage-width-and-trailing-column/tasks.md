# Tasks

Implementation is blocked on plan approval and the explicitly requested verdict presentation choice. The proposed delta uses independent natural-width verdicts; if the person chooses a short caption instead, reconcile that scenario/design before implementation. Groups match PR Implementation outcomes in order.

## 1. Compact font-aware stage controls

- [ ] 1.1 Replace the sixteen-digit/verdict stage probe with the native-measured finite managed-stage captions and Build 2–99, fixed outer width and 6px padding; extend `git-stage-box-geometry.test.mjs` for every caption, narrow/wide rows and visible/probe/ghost variants at 100%/130%.
- [ ] 1.2 Key the bounded stage measurement by effective interface font/style and zoom using the existing frame snapshot; add same-zoom wide/narrow-font replacement, stale-callback and no-per-row-settings-read regressions to the stage geometry and native contract fixtures.
- [ ] 1.3 Keep larger round data/captions unchanged but clip overflowing text inside the common stage width with a full-caption overflow tooltip, and implement the approved independent verdict option; protect stage/verdict pointer/keyboard/unavailable behavior with `git-stage-chips.test.mjs` and unchanged full-row geometry/render-budget guards.
- [ ] 1.4 Update README and architecture/testing stage-sizing descriptions; record native before/after stage widths at 100%/130% with default and wider interface fonts in the crew task folder, rejecting native errors and confirming disposable App/Core shutdown.

## 2. Shared trailing definition and right-sidebar adoption

- [ ] 2.1 Add one trailing slot/inset/centre/gap definition and derived target-position/group-reservation helpers in `src/ui/ui.js`; add geometry tests for 24px/28px targets and changed shared inset/gap, without changing target or glyph sizes.
- [ ] 2.2 Route Git/Files main-header tools and both Git Open/Closed strips, ordinary/coordinator repository disclosures, retained-origin headers, PR stage edges and fallback robots through that definition; extend complete-panel `git-right-edge.test.mjs` assertions at both zooms, including pinned/ghost/folded and narrow views.
- [ ] 2.3 Preserve 8px highlight/content gutters, 74px rows, title reservation and tasks/checks/review overflow priority; extend `git-row-geometry.test.mjs` and relevant native fixture callbacks to compare the glyph-centre/stage-edge axis and freed left-run space without touching Git controller logic.
- [ ] 2.4 Document the shared source and right-sidebar consumer inventory in `docs/HEADER-TITLES.md` and testing guidance; record native paired right-column measurements with even Refresh/Pin/Close spacing at 100%/130%, confirming fixture shutdown.

## 3. Universal header adoption and propagation proof

- [ ] 3.1 Migrate Spaces/Agents headings, machine plus/disclosure, connected-space count/disclosure, agent-group count/disclosure and dependent childless metadata/rename axes to derived shared geometry; extend `spaces-worktree-layout.test.mjs`, `inline-rename-layout.test.mjs` and `agents-grouping.test.mjs` for target sizes, counts, compact/expanded and folded/open variants at both zooms.
- [ ] 3.2 Migrate centre-pane tools and action-width reservations, workspace brand/sidebar-toggle header and shared modal title rows to the same definition; extend real-renderer `sidebar-plugins.test.mjs` and focused modal/header tests while retaining terminal/agent/Start/file, split/remote, hover/focus/busy and captured-action behavior.
- [ ] 3.3 Add one cross-surface complete-renderer test asserting common panel-relative icon centre and Git-stage right edge at 100%/130%; mutate only the shared inset and gap and prove all named consumers move by the derived delta while border/highlight/target dimensions remain unchanged.
- [ ] 3.4 Complete README/header/testing inventory for all consumers and explicit non-header/native exclusions; capture disposable native compact/expanded left-sidebar and pane/header geometry at both zooms, keep evidence outside the checkout and stop every owned App/Core before handoff.

## Workflow follow-up

- Deliver one presentation-only PR with the three outcomes above; if implementation expands beyond this scope, ask before splitting or adding outcomes.
- Do not mark the PR ready or merge it; hand back after the project publication path with targeted results and known gaps, without waiting for CI.
