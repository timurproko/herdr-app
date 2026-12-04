# Proposal

## Why

Browser has no bookmark collection inside Herdr, so returning to useful pages requires retyping addresses or leaving the app. A Browser-specific sidebar can provide that collection while preserving the person's terminal sidebar and session pin.

## What Changes

- Project a Bookmarks right-sidebar panel while an enabled Browser pane is active, through the existing plugin registry and panel-state reconciler; restore the prior Files/Git choice, visibility and hold on return to a terminal.
- Use Herdr's shared panel kit and Git-style folder headers, with top-level bookmarks, title/URL search across every folder, standard empty states and globe icons unless an already available favicon is inexpensive to reuse.
- Add Add bookmark / Remove bookmark to the Browser menu's Other section, integrating with browser-menu-polish (PR 171). The person's approved follow-up removes all Quality hint text: only Low, Medium, High and Max plus their trailing checks remain, preserving actual availability and capture/cap enforcement.
- Provide shared bookmark context menus in this order: Open in new tab, Open in split view, Rename, Move to folder, Delete. Folder menus use Rename and Delete; deleting a folder preserves its bookmarks at top level. Offer existing folders and New folder when moving, and New folder in the panel header menu.
- Store one private, atomic JSON collection under the GUI app home's data area, shared across Browser tabs and preserved through updates and plugin disablement.
- Extend the contextual sidebar selection boundary so a future verified integration can override ordinary Browser's Bookmarks without adding another layout reconciler; do not implement Lavish in this change.

## Capabilities

### New Capabilities

None; bookmarks belong to the existing Browser capability.

### Modified Capabilities

- `browser-tabs`: Browser-specific sidebar projection, shared bookmark persistence and management, safe current/new/split navigation, and adjustment of the original no-sidebar contract to permit the optional Bookmarks contribution.

## Impact

- Registry declarations and queries in `src/plugins/registry.js`, Browser's `plugin.js`, and `src/shared/panel-state.js`; mounted Tabs remains the only layout reconciliation owner.
- A Browser-owned Bookmarks mod and shared model/client helpers under `src/plugins/browser/`, plus a narrow standalone storage worker under `src/services/browser/`; packaging in `src/plugins/browser/panel.json`, `customization.json`, and `src/appearance/layouts/Custom.json`.
- Browser menu integration and ephemeral pane-targeted navigation, without changing browser launch, CDP frame production, publication cadence or the separate headed/30fps work.
- Focused CI-plan entries, Browser documentation, and disposable native screenshots at 100% and 130% app zoom after approval and explicit foreground coordination with browser-30fps (t1vc).
- Public host source for App v0.1.18 documents `pane.split` with `direction`, explicit `pane`, `mod` and `props`, so the requested split needs no native patch. Native behavior still requires implementation-time proof; no known host blocker is asserted. Drag-and-drop ordering, real-browser import, external favicon fetching, nested-folder editing, launch changes and frame-pipeline changes are out of scope.
