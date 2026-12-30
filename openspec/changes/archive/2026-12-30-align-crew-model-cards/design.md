# Design

## Context

The existing `crew-models` spec and fixtures require a leading grip and number, an Edit order pencil, pending-edit text and an inline refresh indicator. The new layout replaces those requirements. The former Fallback order label identifies the desired left edge, not a row to retain.

## Goals / Non-Goals

Keep the current Settings card inset, keyboard and drag behavior, native rotation, and Crew’s launch contract. Do not redesign the catalog picker, change unrelated Settings controls, migrate preferences or change dispatch.

## Decisions

### Three-field Coordinator

Remove the divider, order summary and pencil from `model-lists.js`, the `order` branch and choice helper from `model-editors.js`, and editor-only methods, projections and cached placeholder data from `models.js`. The removed dialog is the only matching Choose + Add pattern found. Do not convert the separate search-and-Accept picker to immediate selection. Remove obsolete dialog tests, not coverage of saved launches or Crew’s normal backup on publication.

Keep the stored launch object separate from the display. Show saved Auto as “Auto”, not an instruction to use the deleted editor. Validate the visible preferred account only. Use “Automatic” for saved Auto’s account caption and direct an unusable Auto choice to pick a model. Never edit backups on read or worker-only edits. Preview launch changes intact first. Only if Crew rejects the preview for account validation, check the same revision and saved accounts, omit Claude Auto from the submission copy first and preview again. Omit missing Claude accounts only on a remaining account refusal. Preserve signed-out accounts if Crew accepts them. Require a successful preview before one guarded write. Never replay a write or change the draft on failure. Keep actionable notices and skipped reasons outside the card, and keep the draft footer. Omit the routine Apply hint at its source instead of hiding a rendered line. Update README guidance accordingly.

### Shared controls and columns

`optionDropdown` in `src/ui/settings-kit.js` uses a literal 6 for compact fitted padding. Name that value once in `KIT` and reuse it for fitted compact selects and the existing compact buttons in `model-lists.js`. Use shared control chrome for the composite Model field; remove the inner button’s zero-padding override. Count padding once, keep × a separate full hit target and keep plain Account text flush with its heading. Leave noncompact editor selects and Plugins’ distinct row geometry alone.

Use one column definition for worker labels, values and Coordinator spans. Wide order: Model, Account, Floor, Effort, #, grip, pencil. Reserve the matching trailing width for wide Coordinator; Account still spans Floor. On narrow cards keep the number and grip at the end of the worker Model line; start wrapped tools at the card inset. Coordinator keeps full-width Model above equal Account and Effort. Moving existing slots costs no extra width and avoids clipping handles with negative margins. Align against the card inset itself in tests, not the removed row.

### Shared card header

Use one header and body boundary for tiers, rules and Not in use. The reference line currently belongs to the wide table labels in `model-lists.js`. Move its `border_t(1)`, theme border color and 4px top padding to the common content boundary below the existing header gap, not a second divider. Use it above the unused hint at both widths. Preserve the hint-to-chip gap and omit the boundary for header-only cards.

Place the noninteractive mark before the title, then the adjacent rule pencil and right-side controls. The mark starts at the same card content inset as Coordinator, Model labels, fields and wrapped controls. Title text follows the mark by one gap; do not indent fields to it. Use the existing `slot` and tinted `svg` treatment with one size, gap and vertical center. Keep Hard, Normal and Simple’s level bars in that slot. Use a single-color pointer for On demand (no pointer asset found; package a matching Settings SVG), the existing filled star for Creative and other rules, and the muted archive glyph for Not in use. Cover collapsed and empty headers too. Coordinator and Workers are plain section headings outside cards, not additional icon-bearing card titles.

Keep “Not in use” and its count as adjacent siblings after the leading mark. The current Crew multi-picker says Accept (N); the referenced “N selected” style is in `plugins-ui.js` and `settings-kit.js`’s picker footer. Share their regular-weight `U.meta` / `t.muted` count renderer, keeping layout modifiers at each call site. Use the full unique unused count, not the current page; omit it when unknown. Do not change picker behavior.

### Independent rule cards

`workerCards` currently mounts every rule inside Normal. Give each visible group its own existing `card` wrapper, label, preview and `cardGrip`, keyed by the existing `rule-N`, not mutable text or display index. Include collapsed rules and keep row and header controls from arming card drag. Retain the single shared drag surface, stale-key guards and original group indices for edits.

`models-draft.js` addresses `set-rule` by number and only permits tail deletion in the editor. Reordering policy would silently change meaning. Instead allow moving rules among non-rule cards while keeping rule numbers ascending. Use one validity check for preview and release (optional target guard in shared reorder with unchanged defaults); clear invalid targets so an earlier valid drop cannot slip through.

Extend the existing per-machine `modelCardOrder` key list. Resolve against cached or fresh groups and reconcile when rules change, not only at session creation. Preserve valid placements, filter duplicates and unknown keys, insert missing rules in numerical sequence after Normal for legacy orders or next to adjacent rules for partial orders. Keep the saved list separate from its visible projection so a temporary absence or discarded deletion cannot erase placement. Merge a drop into the full order by filling visible slots only; staged-deleted rules keep their slots through Discard. Only a valid changed drop writes the preference; never store titles, conditions or model data.

### Refresh lifecycle

Remove the `model-refreshing` body child and unused import. In `Settings.headerTools`, `enabled: !page.busy` currently suppresses the shared button’s rotation exactly when needed. Pass busy/spinning for the active read and let `refreshButton` block clicks while busy. Keep the existing machine-scoped manual feedback minimum; entry rotation ends with the read. No timer loop or shared animation rewrite. Other Settings sections do not insert this loading row; retain their own background and manual refresh semantics.

## Risks / Trade-offs

- Moving the row grip changes its location → check real hit targets, keyboard moves, drag/copy and card drag separation at wide, narrow and zoomed sizes.
- A saved or stale drag could target the wrong rule → exercise legacy preferences, multiple rules, canceled and conflicting gestures, deletion, discard and re-entry on different machines.
- Hidden legacy backups can still affect launch → exercise saved Auto, missing or invalid accounts, ordered round trips and independent worker edits. Only Crew rejection permits omitting unusable backups.
- Late reads can affect the wrong machine → exercise cold and cached views, completion, failure, machine changes and duplicate clicks with windowless fixtures. Compare positions for equal content; new data can still change list length.
- Synthetic layout checks do not prove native pixel appearance → report that limit; no visible app, terminal or browser is needed.
