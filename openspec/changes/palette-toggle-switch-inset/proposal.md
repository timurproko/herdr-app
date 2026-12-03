# Proposal

## Why

The commands button can reopen the palette after outside dismissal instead of closing it. Settings page switches and other trailing widgets reach the divider edge rather than the inset disclosure-icon column; Plugins already has a working internal grid that must be preserved.

## What Changes

- Make every Custom command-palette opener toggle the same overlay, including a second pointer activation, without outside-dismissal close/reopen flicker.
- Audit the sidebar search trigger: it currently opens the separate tab/space/agent picker, not the command palette. Preserve that destination and check that palette changes do not break it.
- Apply the existing Plugins > VS Code Remote right-column rule universally through shared Settings rows: switches, segmented controls, dropdowns and buttons end on one right edge, with trailing chevrons inside the same column, never flush with the divider. Retain full-width rules and PR 158's Plugins grid.
- Add focused regression coverage and disposable-host before/after proof for Usage (switches, Used/Remaining and provider chevrons together), Plugins > VS Code Remote (including Reuse/New), Look with a segmented control or dropdown, Spaces and palette toggling after implementation approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: every Custom palette opener toggles safely across outside-dismissal event ordering, without changing native fallback behavior.
- `plugin-integrations`: Settings trailing controls use a shared inset boundary across page and card contexts while preserving Plugins' section columns.

## Impact

Owned palette entry points in `src/features/workspace-status/`, palette binding/lifecycle code in `src/features/palette/`, and shared helpers as needed. Settings row composition in `src/features/settings/main.js` and shared field/disclosure controls in `src/ui/settings-kit.js` / `src/ui/ui.js`. Targeted tests and opt-in native fixtures; no native binaries, native palette patches, production deployment, credentials or live terminals.
