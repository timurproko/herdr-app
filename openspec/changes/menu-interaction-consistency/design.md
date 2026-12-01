# Design

## Context

See `proposal.md` for motivation and `inventory.md` for the source-grounded inventory, baseline comparison and ownership boundary. This change crosses the shared row, surface, Popover and field/pill trigger families. It is not a request to revert the functional work in PR 152: bulk disclosure, current scope choices, captured-target guards, focus return and one-shot native dismissal must survive.

The global row-token change is only one cause. Panel/shell/account choice indexes and the generic plugin select field also conflate current value or last pointer position with a keyboard target. Agents' extra 8px root inset is older than PRs 151/152.

## Goals / Non-Goals

**Goals:** Apply the existing palette and component patterns through shared compositions; make saved choice, pointer hover, deliberate keyboard selection and inline-action focus separate concepts; correct popup footprint calculations and equal list insets; preserve all action/data contracts and unaffected baseline appearance.

**Non-Goals:** A new menu design system, new options/messages, host or OS menu patches, binary rebuilds, production deployment, real account access, terminal creation, Core-document mutation, unrelated grouping changes, broad test-suite runs or replacing real search/checkbox/colour controls with action menus.

## Decisions

### 1. Inventory drives scope and comparison

Treat `inventory.md` as the implementation/proof ledger. Capture the requested baseline `df87ea9` and current broken head with the same synthetic native fixtures. Where a feature did not exist in that baseline, compare its existing branch to the last available implementation and label that fact; do not fake a baseline image. Keep unrelated coordinator loading and Agents merged-group changes out of the menu diff.

### 2. Fix row semantics in the shared presentation families

Keep stored `selected/checked` state separate from a navigation index and a `keyboard` modality flag. The shared row renders the trailing check; it never derives row fill from that check. Shared choice/context compositions own the mode transition contract, with minimal caller adaptations where index state currently lives. Opening by pointer does not prepaint a keyboard row. Up/Down explicitly arm keyboard highlighting, pointer movement retires it, and pointer exit cannot leave a last-hover background behind.

Restore `menuRow`'s pre-152 hover-token default for existing families unintentionally changed in 153. Scope the already requested standard selected-token hover to the common sidebar-options composition, not to three separate features. Hover and keyboard use the same token within a family. Record this deliberate token policy in the before/after ledger rather than claiming the baseline already used the selected token everywhere. Reject the alternatives of another global token flip or individually hardcoding every menu's colours.

For shell choices, the current `at=0` is navigation, not selected-shell identity. Use the captured pane/terminal's supported shell/program facts and offered terminal metadata to identify a unique current choice; ambiguous matches get no fabricated check. Do not equate the machine's configured default with the captured running shell. Preserve `tab.new`, captured cwd/argv and all stale-target/double-click guards.

Genuine multi-checkbox picker rows retain their checkbox semantics and no permanent row fill. Swatches, tabs and segmented controls inside functional pickers are not selected menu rows and retain their existing specialized selected appearance.

### 3. Share trigger state without stealing native Popover ownership

Use common trigger chrome for the additional hover/open fill, preserving existing resting field surface, pill geometry and theme colours. Focus alone after close must not paint an open/hover fill. Do not add a competing click handler to native Popover wrappers. Keep accessible focus and existing Enter/Space activation, trigger return, outside/Escape dismissal and bottom-edge placement. Validate field, pill and icon-trigger families separately; do not replace fields with icon buttons.

The added screenshots show panel and terminal title openers using pointer-positioned `openOverlay`, so their menus cover the opener. Click-triggered menus must use one shared anchored native Popover owner, below by default or above at an edge, with no trigger intersection. Extract reusable panel/shell/+ content from overlay-only entrypoints where necessary so it can be composed by that owner; package the single canonical presenters/dependencies into their existing sandbox callers. Retain the old overlay entrypoints for explicit compatibility routes if still used, not as a second open-state owner. This is a presentation extraction, not a second implementation of launch/selection logic.

The reviewed 0.1.18 facade declaration permits explicit overlay `at` coordinates, but positioning alone does not provide same-trigger native toggle/dismissal ownership. Prefer the already proven shared native Popover pattern over adding cross-mod close/reopen flags or a click race. Right-click pointer menus have no persistent click-toggle button; preserve their captured context action path and document that same-trigger left-click proof is not applicable, while still testing non-obscuring placement and Escape/outside dismissal.

### 4. Inline role actions keep their independent target

Update `rolePillButton` with an enabled keyboard target and matching hover/focus treatment drawn from existing app button/action tokens, visibly distinct on both ordinary and selected row substrates. Use the existing selected-surface tint/blend helper if needed rather than introducing a hardcoded colour. Preserve control border, 24px height, text sizing, disabled state and press/click isolation.

The + menu and Start page must retain/discover that action through real keyboard navigation, not expose focus styling on an unmountable hover-only child. Use the toolkit's supported focus/reveal pattern with retained handles or native focus-within treatment, without allocating handles in render or adding new visible controls. Button activation still runs the exact role launch once; the surrounding row still performs its ordinary launch.

### 5. Separate plain-menu metrics from composed picker chrome

Centralize plain-menu top/bottom insets and popup footprint metrics in `ui.js`/the shared menu kit. Make border, heading and separator height explicit where overlay APIs require a numeric footprint. Remove the duplicated panel Show formula between the renderer and sidebar title opener through a shared dependency, updating packaging mappings only if a shared helper is added. Prefer intrinsic content width bounded to viewport/established menu limits, never a sidebar-width or arbitrary wide options surface. Preserve existing label truncation and scroll bounds for long content.

Do not change every `menuSurface` consumer blindly: help cards, colour pickers and search/list/footer pickers use the same surface decorator but own intentional internal padding. Apply balanced padding to their selectable list region, preserve existing headers/footers, and compare unchanged geometry with baseline. Audit native effective insets, not just builder-call spelling.

### 6. Agents top-spacing fix is local to the section shell

Remove the surplus `.pt(U.gap)` contribution above the expanded Agents header so its title shares Spaces' section-top inset. Move title and dots together by retaining their existing 32px common header row and shared trailing inset. Keep the 1px divider and compact-mode layout; regression-test compact behavior and existing group ordering/disclosure. Do not claim PR 151/152 introduced the padding: blame points to `12867b4`.

### 7. Settings disclosures share geometry, not duplicated components

Usage Automatic reset already calls `settings-kit.disclosure` through the generic plugin-page checkbox-group renderer in `features/settings/plugins-ui.js`; the Crew Requirements/Projects/Settings reference uses that very same helper. `ui.collapsible` applies negative outer inset and internal header padding. The page-level Usage group and the padded Plugin card differ in their containing layout/gutter, so this is not solved by adding another expandable-row implementation.

Correct the shared disclosure/container inset contract so both card and full-page compositions have symmetric content-to-fill edges and remain within the Settings toggle-content column, outside the scrollbar gutter. Audit the generic checkbox-group renderer, plugin Requirements/list/settings sections, Settings page-opening rows and Usage dialog Resets; preserve the dialog's intentionally different enclosing surface. Add no new row text or controls and do not touch usage/reset data or callback guards.

Extend `tests/usage-settings-layout.test.mjs` and shared collapsible geometry coverage with short/long labels, collapsed/expanded states, summaries/tools, scrollbar present/absent and both zooms. Capture the actual Settings Usage and Plugins reference hovered rows natively, measure both side insets and chevron bounds, and include them in the contact sheets as related non-menu UI fixes.

## Targeted verification and native proof

Existing focused suites: `tests/sidebar-options.test.mjs`, `tests/panel-kit.test.mjs`, `tests/choice-menu.test.mjs`, packaged `tests/features/new-menu/panel-switch.test.mjs` and `shell-switch.test.mjs`, `tests/profile-workflow.test.mjs`, account/Usage/Settings picker fixtures and Agents/header geometry suites. Rebuild generated packages before running suites that load emitted copies. Choose exact affected test files after edits; never run the full suite. Add shared-row state/contrast and effective-padding/footprint regressions instead of relying on source-text assertions alone.

Extend the existing opt-in disposable Windows native fixture approach in `tests/features/sidebar-options-native.mjs` into the inventory matrix. Load real production renderers and native Popovers; inject topology/catalogs/read results only. Use PID-addressed native pointer/keyboard events for hover/focus/dismissal, not JavaScript fake focus as keyboard proof. No real credentials, remote execution, Trello/GitHub reads or launch/deletion/update actions. Verify the app executable through the existing checksum guard.

For every numbered inventory entry at zoom 1 and 1.3, capture open/pointer-away, row hover and selected-but-not-hovered states where meaningful; explicitly record N/A for action-only and non-row surfaces. For every click trigger, also capture a second click closing the menu, assert it stays closed after repaint, and measure that open menu bounds never intersect trigger bounds; test outside-click and Escape separately. Capture relevant variants, especially ordinary/coordinator Git, file/folder context, plugin choices, font modes, and searchable picker tabs. For each menu, record baseline appearance, pre-fix state, after state, tokens, dimensions, insets and the deliberate/no-change verdict. Pixel samples check fill differences and complete bottom clearance. Keep one labelled contact sheet per zoom alongside original screenshots and receipts in `C:/Users/tprokopiev/.crew/tasks/menu-inline-button-hover`.

Start Crew additionally gets row-hover/button-off, button-hover and real keyboard-focus frames at both zooms. The whole sidebar gets section-top/title/dots geometry and screenshots at both zooms. Native runners stop every owned app/Core/server in finally and record stopped receipts before reporting; a failed assertion must not leave a process running.

## Risks / Trade-offs

- [Global helper edits can spill into non-menu help/drag/dialog surfaces] → Scope row/trigger/metrics behavior to shared semantic families; use the inventory's non-menu exclusions and baseline screenshots.
- [A default index is mistaken for current shell/account or keeps hover painted] → Independent checked state and keyboard modality, explicit ambiguous-shell regression.
- [Focusable inline action disappears on pointer exit] → Production keyboard path and focus-safe retained reveal, tested with native input.
- [Numeric overlay height clips padding despite correct surface styles] → One shared footprint definition plus native last-row bounds/pixels at both zooms.
- [Requested broad proof can accidentally contact accounts or launch work] → Synthetic catalogs/transports and mutation-failing fixture boundaries; no live service actions.
- [All-menu contact sheets obscure unreadable small states] → Keep indexed full-size originals and per-menu receipts; sheets are an index, not the sole evidence.

## Migration Plan

No preference or data migration. Build customization output from source; native proof deploys only into disposable task-folder homes. Existing shared helpers remain single-source and sandbox-local through normal packaging. Rollback is a source/build reversal, not a rewrite of live state or an undo of PR 152's feature behavior.
