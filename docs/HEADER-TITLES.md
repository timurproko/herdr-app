# Header title ownership and interaction chrome

`src/ui/ui.js` owns `panelTitle`: every customization-owned header title that
opens a dropdown uses this component. It always uses `insetActionChrome`, the
same chrome used by ordinary inset `iconButton` tools: 24px high, 4px corners,
foreground colour with hex alpha `0a` (fallback `#ffffff0a`), and foreground text
on hover. There is no title-caller variant or opt-in. Neither ordinary icon tools
nor title triggers add a persistent pressed fill or keyboard-focus override;
native accessibility/focus behaviour stays unchanged. Pin's pressed state is a
separate Toggle contract.

Titles retain 8px inline padding, 8px content gaps and their existing shrink/max
width rules. Square icon tools retain centred glyphs inside their 24px targets;
content sizing is deliberately separate from shared interaction chrome. Hover
changes no layout properties. The pane's 200px title cap, folder/tool reservation,
absolute Crew/Ship pill and sidebar repository/folder labels remain untouched.

## Shared trailing column

`src/ui/ui.js` owns `TRAILING`: **24px slot, 8px slot-right inset, 4px adjacent
icon gap**. `trailingCentre()` derives the 20px icon-centre inset from the panel's
inner edge; `trailingInset(target, gutter)` compensates 28px hit targets and nested
list gutters, and `trailingWidth(count)` owns tool-group reservations. No caller
should recreate these constants. HeaderTools and repository sections use this
contract; Git's main Close, bulk disclosure and repository chevrons share the
centre line, while an unmanaged-only label group's right edge ends on that same
axis. Git's stage-bearing strips use the local `STAGE_TRAILING_PADDING` derivation
in `src/plugins/git/mod/main.js`: 5.5px strip padding plus the unchanged 1px row
inset halves the complete row gap from 13px to 6.5px. Unmanaged pills preceding a
stage share that strip; unmanaged-only strips keep 12px padding. Common stage
width, fallback robots and all header axes stay unchanged. Git's 1px border is outside that calculation; list highlights retain their 8px outer
gutters and 6px radius. Changing the shared inset moves controls, not highlights.

All consumers derive their anchors and reservations from these helpers: Git/Files
header tools and content reservations, Git tab/repository/stage controls,
Spaces/Agents headings and group count/disclosure columns, machine plus and space
rename axes, compact present controls, terminal/agent/Start/file pane tools,
workspace brand/sidebar toggle and shared modal Close rails. Header numeric slots
are centred 24px slots; ordinary agent time/status metadata remains independent.
Settings and Usage no longer override the modal tool gap. This is a presentation
contract only: actions, parent folds, counts, hover/focus/busy and 24px/28px targets
remain owned by their existing renderers.

`tests/header-trailing-column.test.mjs` mounts these real renderers at 100%/130%,
compact/expanded and folded/open, then changes only the shared inset/gap to reject
any locally hardcoded consumer, including the derived stage half-gap exception. It preserves target sizes and even tool spacing.
Disposable `tests/features/sidebar-alignment-native.mjs --run --rail --zoom 1|1.3
--output <outside>` captures expanded/folded and a genuinely resized 44px compact
sidebar beside the actual Git and pane renderers. Only that isolated App layout is
resized, no terminal is created, and its App/Core are stopped in finally.

## Custom title-bar window controls

`src/features/tabs/main.js` draws Custom's sidebar toggle and window controls;
Herdr owns the window commands, drag handling and resize frame, not this row's
padding. Its right padding uses `trailingInset(U.control)`: 6px for the existing
28px targets, placing Close's centre 20px from the title-bar surface edge. Targets,
16px Windows glyphs, 4px gaps, leading padding and layout `window_drag` stay intact.
The Git panel retains its separate 8px body gutter and 1px border: its trailing
centre is 20px from its own inner edge, or 29px from the window edge. These are
surface-relative columns, not an absolute alignment between window and panel.
`tests/window-controls-geometry.test.mjs` covers both zooms and window states,
three widths, actions/press propagation and shared-inset/original-gap mutations.

## Inventory

| Header | Ownership and renderer | Treatment |
| --- | --- | --- |
| Terminal shell/name dropdown | Custom: `src/features/pane/main.js` through `panelTitle` | Shared inset chrome; existing Open tab menu and eligibility unchanged |
| Split terminal panes | Same Custom pane renderer from `src/appearance/layouts/Custom.json` | Same component in every split, focused or unfocused |
| Remote-machine terminal panes/spaces | Same Custom layout/pane renderer; machine-qualified terminal address | Same chrome, no remote installation or native patch |
| Git, ordinary folder view | Custom plugin: `src/plugins/git/mod/main.js` through `sidebarTitle` | Shared component when multiple sidebar panels are enabled |
| Git, coordinator/fleet view | Same plugin's coordinator header through `sidebarTitle` | Same component; repository label and tools stay outside title flow |
| Files panel | Custom plugin: `src/plugins/files/mod/main.js` through `sidebarTitle` | Same component; lone enabled panel remains static |
| Other plugin sidebar title contributions | Generic `src/ui/sidebar-title.js`, driven by registry metadata | Inherit shared chrome without plugin-specific styling |
| Agent/program, busy shell, file, Start and other mod pane titles | Custom pane renderer, non-dropdown branch | Remain static; no new hover, chevron or menu |
| Usage dialog | Custom plugin: `src/plugins/usage/mod/main.js` | Static Usage title; its separate machine picker is a field, not a title dropdown |
| Usage sidebar summary/provider cards/settings | Same plugin | Summary opens the dialog; provider headings are static and account pickers remain separate content controls |
| Spaces and Agents top headers | Custom: `src/features/spaces/main.js`, `src/features/agents/main.js` | Static titles with separate options icon buttons |
| Local/remote machine sections; Git repository sections; Agents groups | Custom Spaces/Git/Agents renderers | Fold disclosures, not title dropdowns; existing full-row hover remains |
| Custom title-bar sidebar toggle and window buttons | Custom: `src/features/tabs/main.js` | Shared surface-relative trailing inset; native commands, drag and resize remain Herdr-owned |
| Tabs, workspace brand/status, Settings, Jump, worktree/machine/confirmation dialogs | Custom feature renderers | Static headings or separate navigation/picker/icon controls, not title dropdowns |
| Stock layout terminal/panel headers, native peek/terminal-list panes, floating/native chrome not mapped to `custom-pane` | Herdr-owned `mods/pane`, `mods/files`, `mods/changes`, `mods/peek`, `mods/terminals-pane`, `mods/terminals-bar` and host layout chrome | Not changed; Custom's ownership does not extend to these surfaces |
| Native window/overlay frames, welcome, release notes and native Settings | Herdr-owned `frame/` and app chrome | Not changed; existing palette/feedback exceptions do not own these headers |

The native rows are exclusions, not claims of parity. This change adds no native
patch and edits no installed files. The current Custom layout maps its tab panes
to `custom-pane` independently of machine identity, so remote and split headers
are not separate implementations.

## Rendering regression

`tests/sidebar-plugins.test.mjs` evaluates the real shared UI, sidebar title and
Pane renderer with synthetic GPUI elements. It executes hover callbacks and
compares emitted fill/alpha/text style, height, radius and absence of custom
pressed/focus states against actual inset icon buttons across dark, light,
coloured and fallback foregrounds. It covers Files/Git, generic plugin metadata,
local/remote terminal identities, split/unsplit panes, focused/unfocused panes,
and Crew/Ship overlays. It also preserves title padding/caps, tool reservation,
menu props, plugin-disable guards and static-title eligibility. Both ordinary and
coordinator Git call the same tested sidebar title renderer.

These are render-tree/style regressions, not native screenshot or pixel-layout
proof. No desktop deployment, native patch, live terminal input or account action
is part of the regression.
