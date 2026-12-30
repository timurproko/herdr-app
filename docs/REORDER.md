# Reorder component

`src/ui/reorder.js` owns the shared interaction for Tabs, Spaces and sidebar footer
icons. It imports only GPUI/UI primitives, has no host/storage/process dependency,
and never commits domain changes itself. Package it through `customization.json`;
never copy its implementation into a feature.

## Variants and options

```js
get drag() { return reorder(this, 'strip'); }
// Or: reorder(this, 'list'), reorder(this, 'icons')
```

- `strip`: horizontal slots, icon + label preview below the pointer, 3px marker inset.
- `list`: vertical row targets, icon + label preview, 50% source opacity and return
  bounds leaving room for the list header/last row. The list still owns auto-scroll.
- `icons`: horizontal grouped targets, icon-only preview above the pointer, 5px marker inset.

`reorder(owner, variant, options)` lazily creates one view-local `ReorderDrag`.
Options override `axis`, `preview` (`label`/`icon`), `offset: {x,y}` (logical px),
`markerInset`, `returnInset: {top,bottom}`, `sourceOpacity`, `threshold` (window px,
default 5) and `cancel` (`return`/`clear`). These are component policies, not new
feature-local drag implementations. Keep one fixed configuration per instance.

## Wiring a surface

A gesture lives only while the left button is held: a move that reports no held button
drops the press, or cancels a shown drag. A control's `on_click` stops propagation, so the
surface may never see that press's release. Test fixtures pass `pressed_button: 'left'`
on drag moves.

1. `begin(id, event, cx, {meta, target, scale, scrollOffset})` captures a press,
   source bounds and domain identity. A new press invalidates older return callbacks.
2. `over(event, target, cx)` activates after the threshold and records the target.
   Use `insertionSlot(event, index, axis)` for midpoint insertion and
   `insertionIndex(from, slot, count)` for a one-based destination. `groupedInsertion`
   handles two edge-anchored icon groups, including empty groups and zoom.
3. `surface(element, {release, target?, scrollOffset?, enabled?})` wires pointer
   tracking, release, leave and outside-press cancellation. `target(event)` is an
   optional geometry adapter; `scrollOffset()` reports the current window-pixel
   offset, including auto-scroll. Source/preview positions are normalized by `scale`.
4. `item(element, id, {hover, tooltip, cursor})` adds source dimming and shared
   interaction policy. `control(element, {hover, tooltip, cursor})` applies the same
   suppression to adjacent controls without dimming them. Do not add another
   unconditional `.hover()`/`.tooltip()` after these wrappers.
5. Wrap action callbacks with `guard(callback)`. It also blocks stale pre-drag
   handlers and accidental control activation from the drop release (100ms).
   A fresh press starts a fresh gesture. Normal hover returns immediately on drop.
   Use `click(callback)` for click actions: it is `guard` that also drops the pending press.
   Keep `guard` for hover and scroll callbacks, which run between a press and its drag.
6. `take(clickedId, cx)` clears the gesture and returns `null`, a `kind: 'click'`
   result, or `kind: 'drop'` with `{id, meta, target}`. Validate fresh domain facts
   and commit at most one action in the adapter. `reset(cx?)` clears immediately.
7. `marker(id, color, {edge: 'before'|'after', offset?, inset?})` draws the variant's line.
   `offset` (logical px, negative is outside the item) is measured from `edge` on both
   axes; without it the line lies on the edge, as terminal tabs draw it.
   `preview(idPrefix, theme, {icon, label})` renders a native pointer popup or its
   returning retained child. `sourceLayer(element, id)` optionally fades a source
   highlight in sync with the source; it is not a destination hover effect.

`reorder(owner, variant, {key})` gives a view a second, independent gesture (Usage keeps
its card drag and its account-tab drag apart). `slotOrder(keys, source, slot)` turns a
midpoint slot into the new key order; `edgeScroll(event, handle, count, cx)` reveals one
more item per tick (120ms) while a strip drag is held within 24px of an edge of an
overflowing scroll area, and moves the slot with it; `edgeDirection` is its pure band test.

The shared tab strip (`pickerTabs` underline style in `settings-kit.js`) accepts an opt-in
`reorder: {drag, onMove, scroll, scale}` binding built on these: the strip is the
drag surface, each tab begins/overs with its midpoint slot, the release that ends a drag
never selects, leaving the strip or a press elsewhere cancels, and a refresh that replaces
the tabs mid-drag re-anchors the slot before the same tab or cancels. It shows no chip (it
would cover the next tab): the dimmed tab and the line are the feedback. The line stands in
the middle of the 20px gap before a tab, the same from either side, and 5px outside the first
or last label; the strip sits in a room reaching 8px into the card's padding (the native
scrollbar wrapper clips to it) and pads its tabs back, so nothing moves. A draggable tab has
a tooltip only for its note or a label measured at its cap. The strip still keeps
presses to itself, so a reorderable parent card never drags from a tab. Escape belongs to
the host view: Usage cancels a current tab gesture before it would close the dialog.

## Card lists

Usage and Intelligence use `card(element, key, keys, theme, options)` with
`cardGrip(theme, id, label, icon, hovered)` in the trailing header slot. Only a press
on the grip starts the card drag. A list whose cards have no grip (Settings › Plugins)
passes `anywhere: true` to drag by the card; its child controls consume their own presses.
Use `canStart` to reject busy or conflicting gestures and a separately keyed list
for nested row drags. The optional `canDrop(nextKeys)` rejects a proposed order
and clears its insertion line and any earlier target. Intelligence checks the same
constraint on release: visible cards fill only visible slots, so a temporarily hidden
rule retains its position and rule numbers never cross. Only a non-null
`dropOrder(keys, cx)` changes display order.

## Drag hand

`grabCursor(element, platform, held)` is the one cursor rule for every grip, draggable row,
card and tab: the pointing hand on Windows (GPUI shows the arrow for its open and closed
hand there) and `cursor_grab`/`cursor_grabbing` elsewhere. The module reads no host, so
callers pass `window().platform`; a `ReorderDrag` takes it as its `platform` option and
`drag.cursor(element, held = Boolean(drag.view))` applies it. To keep the hand while the
pointer leaves its source, put `drag.cursor(el, true)` on an element inside the surface
while `drag.active` (Usage: its scroll frame; the tab strip: its room), never on the
element carrying `surface()`: restyling that element mid-drag makes the native shell
report it unhovered, which cancels the drag. Usage cards, Settings › Profiles and
Terminals, and the draggable account tabs use it.

A domain block can pass `meta: {sources: [id, ...], ...binding}` to `begin`.
All captured sources share dimming/return cleanup; ordinary clicks retain the
original pressed ID. A block still uses `preview(..., {icon,label})` to draw one
ordinary chip with the same pointer/return motion. Spaces represents the grabbed
row's own numbered badge and name: `2 crew` from the fleet or `1 coordinator` from
the coordinator. Attached badges share the coordinator's resolved colour without
overwriting the fleet's saved colour. No chain or second row appears in the chip;
only the coordinator shows the plain Crew label and no row has a chain.
Coordinator drags capture the whole block in `sources`; child drags capture only
the grabbed child there, plus stable parent/member/binding identity in metadata.
Child targets stay inside the original siblings and a singleton cannot move.
A captured child gesture always passes relationship validation, even if attachment
is disabled or its final link disappears before the next render/release. It must
cancel, never fall through to independent movement; a new detached gesture keeps
ordinary native ordering.
The same component supplies dimming, marker, preview and cancellation for both
scopes; there is no second gesture implementation. Domain adapters still validate
bindings and destination block edges. Spaces commits its finite public ordering
sequence only after each prior move is acknowledged; no native transaction is
claimed and an uncertain result is not replayed. The compact Spaces rail retains
its existing selection-only behavior, with each row's own numbered badge in the
shared coordinator colour while attached.

Read-only state: `current`, `active`, `target`, `view` (active or returning), and
`leaving`. Do not seed these in feature code; fixtures may do so to render phases.

## Ownership and safety

Feature adapters retain business rules: tabs validate their source space and
exclude Start tabs; Spaces clamps to the same machine and preserves worktree
ordering; footer icons preserve preferences and may cross the center gap. These
are domain constraints, not separate thresholds, timers, hover rules or preview
implementations. Settings' existing profile/terminal snapshot-validation adapters
remain separate; use this component when extending their interaction UI rather
than adding another interaction engine.

Cancellation never commits a reorder. A returning chip uses three one-shot
callbacks (16ms arm, 220ms return, 140ms fade plus cleanup margin); native transitions
draw the animation. New gestures make old callbacks inert. No shared/persisted
mutation jobs, terminal input, native patches or session restarts are involved.

Coverage: `tests/reorder.test.mjs`, `tests/picker-tabs.test.mjs`, `tests/sidebar-footer.test.mjs`, focused deferred
integration checks for the three mods, and disposable native render fixtures.
