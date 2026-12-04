# Design

## Context

`ui.js` already owns `TRAILING` (24px slot, 8px inset, 4px gap), but `iconButton` has 24px/28px variants, `refreshButton` accepts independent size/radius, `dialogHeader` paints its own close hover, and `panel-kit.optionsPopover` paints a 28px square. Usage pins/Resets, `panel-pin`, `panel-toggle`, Settings tools and other inline builders also carry private chrome. `header-trailing-column.test.mjs` protects complete-renderer axes and hit targets at both zooms, not painted hover edges.

## Goals / Non-Goals

**Goals:** One owned icon-button hover definition; unchanged glyph axes and comfortable existing targets; complete source inventory and a bypass guard.

**Non-Goals:** Restyle text/full-row actions, passive chevrons, native-owned controls, change action semantics or introduce host patches.

## Decisions

Keep layout/hit boxes separate from a centred painted hover surface owned by one shared primitive in `ui.js`; derive its geometry from the shared trailing contract instead of reducing every target. Route `iconButton`, refresh, pin, toggle, dialog close, options triggers and private callers through it, preserving their state/event owners and pin-specific pressed treatment. Inventory every interactive icon subtree under `src/`, documenting each path/helper and native exception; classify passive indicators rather than turning them into buttons. Extend complete-renderer trailing tests with painted bounds, shared-token mutation checks and a source contract guard against private bypasses. After approval, coordinate native screen time directly with active workers and capture before/after painted edges and glyph centres at 100%/130% in both sidebars and dialog/card/Settings/menu containers. Choose the exact reduced geometry from those baseline measurements, not screenshot estimates; no per-panel tuning. This avoids the rejected alternatives of shrinking click targets or hardcoding one Git/Spaces correction.

Native acceptance exposed independent rounding of nested Popover/chevron layouts at fractional zoom. Paint can therefore belong to the enclosing header via shared `headerPaintContainer`, while glyphs, targets and callbacks stay in their original nodes. End disclosures use that ownership automatically; options triggers bridge native hover entry/exit only when the boolean changes. This removes both measured one-pixel errors without zoom/DPI constants, timers or native changes. Newly landed Bookmarks and Lavish Conversation use the same panel-edge policy and inventory.

## Risks / Trade-offs

- Nested hover surfaces may intercept events or erase parent hover → keep event ownership on the original target and test propagation, disabled/reveal states and keyboard activation.
- Alpha fills, borders and fractional zoom obscure pixel edges → record native crops, container bounds and measured transitions; distinguish raster rounding from logical geometry.
- Static bypass guards can miss unusual builders → combine explicit complete inventory with renderer assertions and a deliberately failing bypass fixture.
- Native controls may expose no supported style API → identify them explicitly; do not patch native code.

## Migration Plan

Use existing package mappings for shared helpers and guarded source-selective deployment for authorized native checks. Preserve unrelated workers' installed output. Roll back via the existing owned deployment path if needed; stop all disposable app instances/servers started for proof before reporting. Proof and scratch stay in the crew task folder under the task's output exception.
