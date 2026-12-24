# Proposal

## Why

Herdr's empty states look unrelated: Agents shows an icon and one muted line, the main content shows a bold "No space open" title with a plain-text shortcut and no icon, and Spaces shows nothing when no machine has a space. The shortcut in the content hint ("Ctrl ⇧ N") also disagrees with the status bar's "ctrl-shift-p" style.

## What Changes

- Extend the shared `emptyState` component in `src/ui/ui.js` with an optional hint line and two sizes of the same design: `compact` for sidebar sections and `roomy` for the main content. Both use the same icon, title and hint hierarchy, theme tokens (`t.dim` icon, `t.muted` title, `t.dim` hint) and spacing rhythm. Hint shortcuts render through the existing `hotkey()` format (`ctrl-shift-n`).
- Replace the native "No space open" placeholder in the Custom layout with a Custom-drawn roomy empty state using the existing stacked-layers icon (`mods/custom-workspace-chrome/layers.svg`): title "No space open", hint "Press ctrl-shift-n to create a space". It is shown and hidden by the same no-shown-space signal that already suspends the right sidebar.
- Give Spaces one quiet compact empty state (layers icon, "No spaces yet", shortcut hint) only when no listed machine has a space, drawn once below the machine headers whether groups are expanded or collapsed; an expanded machine without spaces keeps its existing "+ New space" row. The collapsed 44 px rail shows no block.
- Move Agents onto the compact variant with a short hint below the title; its tooltip stays.
- Existing `emptyState` callers (search/palette/picker, worktrees, folders, terminals, machines, plugins, Usage) pick up the refined style automatically.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Define the shared empty-state hierarchy and variants, the Custom "No space open" content state, and the Spaces empty state.

## Impact

- `src/ui/ui.js` (`emptyState`), `src/features/agents/main.js`, `src/features/spaces/main.js`, a Custom content empty block (new view in an existing mod) and `src/appearance/layouts/Custom.json`, `src/shared/panel-state.js` (no-space signal), `customization.json` mappings as needed.
- Tests: `tests/empty-state.test.mjs`, panel-state and spaces render tests; layout preference migration if the layout tree changes.
- Right sidebar Files and Git keep their inline, top-aligned list messages (they are row feedback inside a list, not a panel-level empty state); the right sidebar stays hidden with no space open.
- Docs: README and `docs/ARCHITECTURE.md` "Shared empty-state component".
