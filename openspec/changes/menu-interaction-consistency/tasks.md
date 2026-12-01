# Tasks

## 1. Shared menu rows distinguish checked choices from transient highlights

- [x] 1.1 Apply the inventory's shared-family token policy and independent checked/navigation state; targeted shared-row and sidebar-options tests must cover pointer-away, hovered, keyboard, disabled and stale-callback cases without changing actions.
- [x] 1.2 Adapt panel, shell, account/enrollment, generic plugin select, row-choice and preview menu callers to the common state contract; focused picker/new-menu/account tests must reject default-index or last-hover background and fabricated ambiguous-shell checks.
- [x] 1.3 Record before/after/no-change decisions for inventory 01–35 and document token/state ownership in the relevant UI guidance; source audit must show no unrelated sidebar grouping or coordinator-loading edits.
- [ ] 1.4 Capture the row-state proof matrix in isolated native homes at 100% and 130% using synthetic data, with per-entry full-size frames and no real feature actions; receipts must identify the baseline and source hashes.

## 2. Every click menu toggles from its visible anchored trigger

- [x] 2.1 Extract reusable panel/shell/+ presenters as needed and compose click menus through one shared anchored native Popover owner; packaging/build and existing launch/panel-route tests must preserve their captured actions with no duplicate menu implementation.
- [x] 2.2 Apply shared hover/open trigger chrome without focus-only fill to icon, title, plus, pill and field trigger families; focused trigger tests must cover same-click close, native outside/Escape dismissal, focus return and obsolete callbacks.
- [x] 2.5 Route the collapsed rail's bottom three-dots through the shared anchored popover, opening beside the rail and bottom-aligned; footer tests must cover beside placement, same-trigger close and content-sized width.
- [ ] 2.3 Drive each inventory click trigger natively at both zooms through open, second-click close and a still-closed repaint; assert nonintersecting popup/trigger bounds, near-edge flip and outside/Escape close, recording right-click-only N/A cases explicitly.
- [x] 2.4 Update menu ownership/placement guidance with the common toggle path; native receipts and source imports must show that no competing trigger click handler or host patch was added.

## 3. Shared inline role actions have distinct hover and keyboard-focus feedback

- [x] 3.1 Update the shared role button's enabled focus/hover treatment and retain a reachable, focus-safe reveal in both + and Start callers; targeted profile/role tests must retain single role activation, ordinary row launch and disabled/event-isolation guards.
- [x] 3.2 Add contrast/state regressions for the button against normal and highlighted row substrates using existing tokens; shared presentation tests must show no new colours, controls or labels.
- [ ] 3.3 Capture + row hovered with pointer off Start Crew, button hovered and real keyboard focus on the button at 100% and 130%; native images must show distinct matching button feedback and retained reveal, with all fixture processes stopped.
- [x] 3.4 Document the shared inline-action accessibility/visual contract; the + and Start call sites must import one canonical implementation rather than duplicate styles.

## 4. Menu surfaces have balanced content-sized bounded geometry

- [x] 4.1 Centralize plain-menu insets and footprint metrics, remove the duplicate panel-height formula and adapt affected compositions; focused geometry tests must include borders, headings, separators, final rows and long/scrolling content at both zooms.
- [x] 4.2 Preserve functional font, folder, searchable multi-add, checkbox, colour and help-picker chrome while correcting only actual list/frame deviations; targeted picker tests must preserve search, tabs, checkboxes, footer actions and baseline geometry.
- [ ] 4.3 Complete every inventory menu's native before/after geometry ledger at 100% and 130%, retaining full-size originals and one indexed contact sheet per zoom; receipts must prove equal standard list insets, last-row clearance, bounded width and stopped app/Core/server processes.
- [x] 4.5 Define one shared trigger gap and minimum/maximum menu width in `ui.MENU` and apply them to every shared dropdown, popover and list menu; targeted tests must assert the shared gap and the absence of fixed list widths.
- [x] 4.4 Update the relevant menu geometry/testing documentation with exact targeted commands and evidence boundaries; the inventory ledger must explicitly name unchanged surfaces and non-applicable selected/trigger states.

## 5. Agents and Spaces headings share top spacing and aligned tools

- [x] 5.4 Centre every collapsed-rail item and its fill on the rail axis through one shared helper; compact-item tests must reject right-hand offsets.
- [x] 5.1 Remove surplus Agents section-top padding while retaining its common title/tool row; focused Agents/header geometry tests must show matching section-top offsets without changing group membership, folds, compact mode or trailing columns.
- [ ] 5.2 Capture whole-sidebar native screenshots and measured title/three-dots centres at 100% and 130%; receipts must show matched Spaces/Agents top spacing and stopped fixture processes.
- [x] 5.3 Record the padding's actual provenance at commit 12867b4 rather than blaming PR 151/152; document exact commands, results and any remaining sidebar coverage limitation.

## 6. Settings disclosure rows share symmetric scrollbar-safe insets

- [x] 6.1 Correct the common disclosure/container geometry used by Usage Automatic reset and Plugins card rows; usage-settings-layout and shared collapsible geometry tests must prove equal fill/content insets, toggle-column alignment and scrollbar exclusion without changing labels or actions.
- [x] 6.2 Audit generic plugin checkbox-group, Requirements/list/settings sections, Settings page-opening rows and Usage dialog Resets for the same over-bleed; focused geometry tests must cover card/page contexts, summaries/tools, long labels and collapsed/expanded states at both zooms.
- [ ] 6.3 Capture actual Settings Usage Claude/Codex and Plugins reference rows hovered at 100% and 130%, with measured side insets/chevron bounds and stopped native fixture receipts; add the frames to the indexed contact sheets.
- [ ] 6.4 Complete UI/testing documentation and the combined menu/sidebar/Settings before-after ledger with actual targeted commands, results, deliberate no-change decisions and any remaining coverage limitation.
