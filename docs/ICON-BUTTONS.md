# Owned icon-button hover contract

`src/ui/ui.js` owns `ICON_HOVER` and `iconActionChrome`. All authored icon-only tools use that primitive, directly or through `iconButton`, `refreshButton`, `panelPin`, `panelToggle`, `headerTool`, `optionsPopover`, `dialogHeader`, `addTrigger` or `chevronSlot`. One token controls the **24px painted square and 4px corners**. The original 24px/28px/30px click/layout targets, glyph positions, event owners and disabled/busy states remain independent.

The paint is an absolute layer in the target or its owning header, not another action or focus stop. Direct paint uses native hover. Native Popover triggers relay change-only hover entry/exit to their detached paint; there is no pointer-state map, timer, polling or frame loop. The original target retains click/focus ownership and its comfortable layout size. Pin pressed fill/border use this same paint layer. Ordinary buttons do not gain persistent focus fill. Native menu-open fill is routed onto the paint rather than restoring the larger target's background.

## Edge policy, not private sizes

- Unbordered sidebar headings centre the paint on the unchanged trailing glyph axis. The square ends at the existing 8px row gutter.
- Bordered panel headers use the one shared panel-border compensation. It aligns the square to the row's outer content edge without moving the glyph or changing the row's gutter. Files, Git and Bookmarks share this policy. `headerPaintContainer` anchors detached paint directly in a complete header when an intermediate native widget rounds independently; it derives the same trailing/content column, not a feature-specific correction.
- Cards/dialogs anchor paint to their content edge. A hanging disclosure target supplies its **existing enclosing inset**, not its own hover size. Shared dialog Close derives its content edge from the dialog scroll gutter and existing header target inset. End disclosures paint in their enclosing header instead of independently rounded target layouts. Targets and glyphs are not moved to force alignment.
- Adjacent tools retain the shared slot/gap. Compact rails stay centred; constrained footer targets retain their existing responsive width.

Do not add a per-feature square size, radius, hover background on the action target or an open-state fill on an icon trigger. Layout target dimensions and surface-specific colour/pressed state are not private hover geometry.

## Source inventory

This inventory covers interactive icon tools, including icon-like text glyphs. A named row that happens to contain only an icon in compact mode remains a row unless listed as a tool below.

| Source under `src/` | Icon tools and owning shared helper |
|---|---|
| `ui/ui.js` | `iconButton` (small/large), search Clear, inline rename Apply/Cancel → `iconActionChrome`; `refreshButton` → same; dialog Close → same; interactive end disclosure `chevronSlot` → same |
| `ui/panel-kit.js` | Header Close via `headerTool` → `iconButton`; Spaces/Agents/Git options via `optionsPopover` → `iconActionChrome` |
| `ui/panel-pin.js` | Files/Git pin Toggle → `iconActionChrome`, including pin-specific pressed fill/border |
| `ui/panel-toggle.js` | Right-sidebar Toggle → `iconActionChrome` |
| `ui/settings-kit.js` | Add trigger and hover Remove → `iconActionChrome`; shared section end chevrons → `chevronSlot` |
| `ui/zoom-row.js` | Menu Zoom minus/plus → `iconButton` |
| `features/agents/main.js` | Header options → `optionsPopover`; macOS fallback collapse glyph → `iconActionChrome` |
| `features/spaces/main.js` | Header options → `optionsPopover`; machine plus → `iconButton`; separate space/machine disclosure → `sidebarDisclosure` → `iconButton`; compact machine header/new-space plus → `iconActionChrome` through the shared section shell; rename tools → shared inline rename |
| `features/pane/main.js` | Split/zoom/close tools → `iconButton`; file Reload → `refreshButton` |
| `features/tabs/main.js` | Tab Close and new-tab plus → `iconButton`; custom window minimise/maximise/close → `iconActionChrome`; right-sidebar Toggle → `panelToggle`; rename tools → shared inline rename |
| `features/workspace-chrome/main.js` | Search/sidebar toggle, footer icons, compact footer options → `iconActionChrome`; menu open fill routes through shared dropdown paint ownership |
| `features/settings/main.js` | Stepper minus/plus → `iconActionChrome`; header refresh → `refreshButton`; header Close → `dialogHeader` |
| `features/settings/profiles-ui.js` | Profile row/edit/reorder tools → `iconButton` |
| `features/settings/terminals-ui.js` | Terminal row tools → `iconButton` |
| `features/settings/plugins-ui.js` | Declarative Add/Remove → `settings-kit` helpers; section disclosure → shared collapsible end chevron |
| `plugins/usage/mod/main.js` | Compact summary icon and Session/Weekly pins → `iconActionChrome`; provider/dialog Refresh → `refreshButton`; Resets end chevron → shared collapsible/`chevronSlot`; header Close → `dialogHeader` |
| `plugins/files/mod/main.js` | Header Refresh/Pin/Close → `refreshButton`/`panelPin`/`headerTool`; viewer Back → `iconActionChrome` (target enlarged without moving glyph/neighbor layout) |
| `plugins/git/mod/main.js` | Header Refresh/Pin/Close → shared helpers; Open/Closed options → `optionsPopover`; fallback related-agent robot → `iconActionChrome` |
| `plugins/lavish/mod/main.js`, `plugins/lavish/mod/menu.js` | Conversation Close/options → `headerTool`/`optionsPopover`; confirmation Close → `dialogHeader`; shared switches and labeled actions remain non-icon controls |
| `plugins/browser/mod/bookmarks.js` | Header Refresh/Close/options → `refreshButton`/`headerTool`/`optionsPopover`, with shared panel-edge policy; folder headings remain whole-row controls |
| `plugins/browser/mod/main.js` | Toolbar actions → `iconButton`; zoom/menu trailing tools → shared `zoom-row`; header chrome → shared pane tools |
| `features/palette/main.js`, `features/picker/main.js`, `features/machine-add/main.js`, `features/worktree/main.js` | Dialog Close/search Clear, where present → `dialogHeader`/`searchField` → shared icon paint; their result/list/form actions remain full-row/text controls |
| `integration/native-patches/feedback/main.js` | Custom-skin screenshot Remove → `iconActionChrome`; custom dialog Close → `dialogHeader`; stock-skin remove remains stock presentation |

Bookmarks, now on main, is included in both the reviewed source inventory and paired native header proof. A future owned icon must use the same helper and extend this inventory.

### Intentionally non-icon refinements

`settings-back.js` is a labeled Back action; `settings-kit` choices, fields and picker tabs, `ui.js` titles/pills/role actions/text buttons/menu rows/collapsible whole rows, Settings layout/theme/font choices, file/agent/space rows, Git PR/repository rows and text stage/verdict chips, Usage login/reset/count text and footer rows, status-bar text actions, colour swatches, checkboxes, `switchControl` pills and drag previews retain their own **whole-row/text/field** styling. Passive Agents group chevrons have no separate hover/action. Compact agent/space selection rows retain their established 28px row highlight, not an icon-tool square. `sidebarParentFold` is the labeled count/disclosure action, not an independent chevron button. `slot` and `action` are presentation wrappers, not interactive controls.

The exact reviewed direct-hover and activation inventory is `tests/support/icon-hover-inventory.json`. It covers all source files with direct activation/refinement builders, not only the table's icon consumers. The contract test rejects new/unclassified direct hover or activation builders, including a new private icon without a hover, and demonstrates failures for bypasses in both new and existing files. Updating that reviewed inventory requires classifying the new control here; it is not regenerated in CI.

## Upstream controls and limits

Native GPUI/base widget internals (Input/Select/Combobox/scrollbars and platform-native window traffic lights or system title-bar controls), stock Herdr mods and terminal widgets are outside these authored tool builders. Their internal icons have no universal public style hook exposed by this customization; they remain upstream-owned, not falsely certified as restyled. Checked-in `integration/native-patches/*/original*.js` are read-only provenance and explicitly excluded from the source guard. Active palette compatibility variants contain full menu/search rows, not privately styled icon tools. No new native patch, binary rebuild, patch opt-in or production deployment is introduced.

## Native acceptance status

Paired App 0.1.18 captures on the 200%-DPI host match row/content edges at both 100% and 130%: Spaces/Agents, Git options and panel Close, Bookmarks Close, and the Usage provider/pin/Resets column. Settings, pane and menu trailing controls also retain shared square geometry and glyph axes. The former Git/Resets one-pixel errors came from independently rounded intermediate layouts; enclosing-header paint ownership resolves both without zoom-specific constants or native patches. Canonical capture paths, source hashes and measured pixel transitions are recorded in the crew task report.

## Checks

`tests/icon-hover.test.mjs` mutates the single size/radius token and checks 100%/130% geometry, card/disclosure anchors, retained hit targets, pin/busy/disabled semantics and bypass rejection. `header-trailing-column.test.mjs` additionally compares complete Spaces/Agents/Git paint edges to actual row bounds while preserving its prior axis/spacing checks. Detached full-header ownership and change-only Popover hover notification are covered too. `legacy-icon-paint.test.mjs` replays the repaired legacy Files/Usage/tab/pane assertions without running the unrelated legacy integration suite. Native proof and actual edge measurements are kept in the crew task folder, separate from synthetic assertions.
