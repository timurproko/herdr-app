# Proposal

## Why

On Windows the six-dot "Drag to reorder" grips show the plain arrow: GPUI has no open or closed hand there and falls back to the arrow, so the grips don't look interactive. Dragging a Usage account tab also gives poor feedback: a chip with the account name sits at a fixed spot over the first tabs and reads as a tooltip, plain tabs carry a tooltip that only repeats their label, and the drop line sits on the edge of a label instead of in the gap.

## What Changes

- One shared drag hand in `src/ui/reorder.js` (`grabCursor`, `ReorderDrag.cursor`): the pointing hand on Windows, the real grab hand elsewhere (closed while held). Every grip uses it: Usage cards, Settings › Profiles and Terminals, and the draggable Usage account tabs. It stays a hand during the drag, also when the pointer leaves the grip or tab.
- Dragging a Usage account tab shows no chip under the pointer; the dimmed tab and the drop line are the feedback. Cards, Profiles, Terminals, Plugins and terminal tabs keep their chip.
- A draggable account tab has a tooltip only when it adds something: its note (the attention dot), or a label cut off at its maximum width. Accessibility labels stay.
- The tab drop line stands in the middle of the 20px gap between two tabs, the same from either side, and 5px outside the first or last label, fully visible. The shared marker's `offset` now works on the horizontal axis too. No layout shift.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Usage card grip cursor; account tab drag feedback.
- `workspace-experience`: Settings reorder grips show the shared drag hand.

## Impact

`src/ui/reorder.js`, `src/ui/settings-kit.js`, `src/plugins/usage/mod/main.js`, `src/features/settings/profiles-ui.js`, `src/features/settings/terminals-ui.js`, their tests, `docs/REORDER.md` and `docs/TESTING.md`. Terminal tabs, Spaces and the sidebar footer icons look and behave as before.
