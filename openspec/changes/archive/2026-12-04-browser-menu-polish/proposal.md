# Proposal

## Why

A new Browser tab can report a failed frame despite having no page loaded, while its options menu diverges from Herdr's shared menu geometry and puts technical hints beyond the selected check. The person wants a quiet empty tab, a compact consistent menu, and High quality when no choice has been saved.

## What Changes

- Trace and fix the empty-tab frame publication failure at its source, retaining genuine loaded-page failure and recovery behavior. Keep the page area's live theme content background consistent from first paint through connection and ready-empty state, in light and dark themes; loaded pages paint their own content.
- Compose Browser options with the same shared menu surface, heading insets, rows, gaps and padding as Spaces; remove the fixed 280-unit width and keep content-fit width stable throughout an opening.
- Group Show FPS and Open in system browser beneath an Other header.
- Render Quality rows as `label + shared gap + muted technical hint | flexible space | reserved trailing check column`; unchecked rows retain that check slot, and no hint follows the check.
- Use High only when no saved Quality exists; preserve explicit saved choices, existing per-tab choices, revision arbitration, and the historical version-1 compatibility mapping.
- Move enabled FPS from the Browser toolbar into a fixed-width bottom-status-bar item immediately after the machine item, with a small activity/speed icon and the same status-item styling; show it only for the active Browser tab.
- Add focused regression coverage and paired native menu/empty-tab/status screenshots at 100% and 130% app zoom after approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: Quiet empty-tab frame lifecycle, shared compact options with Other grouping and hint-before-check layout, High as the unsaved Quality fallback, and active-tab FPS in the bottom status bar rather than the toolbar.

## Impact

- Browser view/preferences in `src/plugins/browser/mod/` and the frame acquisition/publication path in `src/services/browser/`.
- Shared composition in `src/ui/panel-kit.js`, `src/ui/ui.js`, and `src/ui/zoom-row.js` as needed; Browser supplies behavior/content, not separate styling.
- Status composition in `src/features/workspace-status/`, a bounded Browser-owned FPS projection/shared reader, and their explicit package mappings.
- Focused Browser/shared-menu/status tests, existing opt-in native proof tooling, and Browser/testing documentation.
- No new dependencies, native binary patches, production deployment, headed-launch changes, capture-tier redesign, or unrelated menu redesign.
