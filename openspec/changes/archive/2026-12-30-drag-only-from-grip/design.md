## Context

`ReorderDrag.begin` records a press and `track`/`over` activate it after 5px. Nothing checks that the button is still down. The release reaches `surface`/row `on_mouse_up` handlers, but a control's `on_click` stops propagation, so those never run (the comment on `button` in `src/ui/ui.js` describes this). The worker Model field overrides the button's `on_mouse_down` to begin a row drag, so every click on it leaves an armed press behind. Existing tests deliver the release to the row before the click, the opposite of the host, so they did not catch it.

## Goals / Non-Goals

**Goals:** a click never produces drag state in any shared reorder user; rows and cards with a grip drag only from it.

**Non-Goals:** Settings › Profiles and Terminals keep their own drag code. Tabs, Spaces, footer icons, account tabs and unused-model chips have no grip and stay draggable as a whole.

## Decisions

- **Held button in the component.** A move that does not report the left button held drops the press (and cancels an active gesture) in `ReorderDrag`, so every user benefits. Click actions use `click`, which is `guard` that also drops the pending press; hover and scroll callbacks keep `guard`, because they run between a press and its drag. Alternative: repair each control's release handling; rejected because any future control would repeat the bug.
- **Grip-only cards in `card`/`cardGrip`.** The grip marks the press and `card` begins only for a marked press, so the preview and return motion still use the card's bounds.
- **Model field.** Its drag begin is removed; it keeps swallowing the press so the card does not drag.
- **Plugins cards** have no grip and are out of scope: `card` takes `anywhere: true` for them.

## Risks / Trade-offs

- A host that omitted `pressed_button` on a held move would stop all drags. The SDK declares the field for held buttons; check one real drag after deployment.
- People who drag Usage cards by their body must now use the grip.
