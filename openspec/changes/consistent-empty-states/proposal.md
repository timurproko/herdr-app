# Proposal

## Why

Herdr's empty states look unrelated: Agents shows an icon and one muted line, the main content shows a bold "No space open" title with a plain-text shortcut and no icon, and Spaces shows nothing when no machine has a space. The shortcut in the content hint ("Ctrl ⇧ N") also disagrees with the status bar's "ctrl-shift-p" style.

## What Changes

- Extend the shared `emptyState` component in `src/ui/ui.js` with an optional hint line and two sizes of the same design: `compact` for sidebar sections and `roomy` for the main content. Both use the same icon, title and hint hierarchy and the same theme colours (`t.dim` icon, `t.muted` medium title, `t.dim` hint); only sizes and spacing differ. Hint shortcuts render through the existing `hotkey()` format (`ctrl-shift-n`).
- Replace the native "No space open" placeholder in the Custom layout with a Custom-drawn roomy empty state using the existing stacked-layers icon (`mods/custom-workspace-chrome/layers.svg`): title "No space open", hint "Press ctrl-shift-n to create a space". It is shown and hidden by the same no-shown-space signal that already suspends the right sidebar.
- Give Spaces one quiet compact empty state (layers icon, "No spaces yet", no hint: the content area already shows the shortcut) only when it is known that no listed machine has a space — not while a machine is loading, still being listed, disconnected or in error. It is drawn once below the machine headers whether groups are expanded or collapsed; an expanded machine without spaces keeps its existing "+ New space" row. The collapsed 44 px rail shows no block.
- Agents keeps the compact variant with the title "No agents yet", icon and title only; its tooltip stays. No sidebar empty state carries a hint; the hint belongs to the content area.
- Existing `emptyState` callers (search/palette/picker, worktrees, folders, terminals, machines, plugins, Usage) pick up the refined style automatically.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Define the shared empty-state hierarchy and variants, the Custom "No space open" content state, and the Spaces empty state.

## Impact

- `src/ui/ui.js` (`emptyState`), `src/features/agents/main.js`, `src/features/spaces/main.js`, a Custom content empty block (new view in an existing mod) and `src/appearance/layouts/Custom.json`, `src/shared/content-empty.js` (stack projection), `src/features/tabs/main.js`, `src/features/workspace-chrome/main.js`, `tools/layout-preferences.mjs` (overrides on the moved tab block), `customization.json` mappings.
- Tests: `tests/empty-state.test.mjs`, `tests/content-empty.test.mjs`, `tests/spaces-empty.test.mjs`, `tests/deployment.test.mjs`; opt-in native proof `tests/features/empty-states-native.mjs`.
- Right sidebar Files and Git keep their inline, top-aligned list messages (they are row feedback inside a list, not a panel-level empty state); the right sidebar stays hidden with no space open.
- Docs: README and `docs/ARCHITECTURE.md` "Shared empty-state component".
