# Tasks

## 1. Every drag grip and draggable tab shows the shared drag hand, also while dragging

- [x] 1.1 Add `grabCursor` and `ReorderDrag.cursor` (with a `platform` option) to `src/ui/reorder.js`: the pointing hand on Windows, grab/grabbing elsewhere.
- [x] 1.2 Use it for the Usage card grip and its held drag (on the scroll frame), the Settings Profiles and Terminals rows and grips, and the draggable account tabs and their room.
- [x] 1.3 Add regressions: `tests/reorder.test.mjs`, `tests/picker-tabs.test.mjs`, `tests/profile-workflow.test.mjs`, `tests/regression/usage-summary.test.mjs`, `tests/regression/test.mjs`, and the native `tests/features/drag-feedback-native.mjs`.

## 2. Dragging an account tab shows no chip, and tabs keep a tooltip only for a note or a cut-off label

- [x] 2.1 Drop the strip's drag preview and its `preview` binding (Usage no longer passes it); other drags keep their chip.
- [x] 2.2 Give draggable tabs a tooltip only for a note or a label measured at its cap; keep accessibility labels.
- [x] 2.3 Cover both in `tests/picker-tabs.test.mjs` and `tests/regression/usage-summary.test.mjs`.

## 3. The tab drop line sits centred in the gap and just outside the end labels, with no layout shift

- [x] 3.1 Make the shared marker's `offset` edge-relative on the horizontal axis; terminal tabs keep the line on the edge.
- [x] 3.2 Centre the strip's line in its 20px gap, 5px outside the first and last label, and give the strip an 8px room so the end lines are never clipped.
- [x] 3.3 Cover positions, both directions, no layout shift and the terminal tab line in tests; document in `docs/REORDER.md` and `docs/TESTING.md`.
