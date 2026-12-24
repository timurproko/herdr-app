# Design

## Context

GPUI on Windows maps only some cursor styles to system cursors; its open and closed hand fall back to `IDC_ARROW`, while `cursor_pointer()` maps to `IDC_HAND`. A native probe (window messages to an isolated window, then `WM_SETCURSOR` and `GetCursor` on that window's thread) read `IDC_ARROW` on every grip before this change.

## Decisions

- **One rule in `reorder.js`.** `grabCursor(element, platform, held)` returns the pointing hand on Windows and `cursor_grab`/`cursor_grabbing` elsewhere. `reorder.js` reads no host, so callers pass the window's platform: Usage and Settings read `window().platform`, and a `ReorderDrag` takes it as its `platform` option (`drag.cursor(el, held)`).
- **Hold the hand on an inner element, never on the surface.** Restyling the element that carries `surface()`'s `on_hover` mid-drag makes the native shell report it unhovered and cancel the drag (seen natively as a cancel near the strip's left edge). The strip puts the held hand on its room div and Usage on its scroll frame. `surface()` takes no cursor option.
- **No chip for the tab strip.** `underlineTabs` no longer renders `drag.preview`, so the binding's `preview` option is gone. Its surface's `track` handler was already overridden by the edge-scroll handler, which is why the chip never followed the pointer; with no chip, nothing needs it.
- **Tooltips.** A draggable tab gets `tooltip` only for a note, or when its label measures at the cap (`on_size_change`, logical px, the note's 12px included). The measurement is remembered per strip and tab in the module.
- **Drop line.** `marker({edge, offset})` measures `offset` from the chosen edge on both axes (no x-axis caller used `offset` before). The strip uses `-(20/2 + 1)` before a tab (centred in the gap, line 2px) and `-5` before the first or after the last tab.
- **Room for the end lines.** The native `overflow_x_scrollbar()` wrapper clips to its parent's box, so a draggable strip sits in a room div with `mx(-8)` (into the card's 16px padding) and pads its tabs back with `px(8)`. Labels and the hairline (on the strip's outer element) don't move, and the room is present at rest and during a drag.

## Risks

- On macOS and Linux, tabs in a held strip show the closed hand instead of the pointing hand while dragging. This is intended: those platforms have a real grab hand.
- A scrollbar on an overflowing draggable strip spans the 8px room on each side.
