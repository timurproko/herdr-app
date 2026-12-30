# Tasks

## 1. Simplify Coordinator without changing saved launches

- [x] 1.1 Remove the fallback row, pencil, dialog, dead actions and projections, obsolete dialog tests and routine Apply hint. In `tests/crew-models.test.mjs` check that cold, cached and loaded cards contain only the three fields with no gap, and that notices, validation, Apply and Discard still work.
- [x] 1.2 Validate only visible fields and preserve saved Auto and ordered backups unless Crew refuses unusable Claude accounts on preview. Cover a valid preferred choice plus a Claude Auto backup, retaining a signed-out backup after removing Auto, saved Auto with no usable choice, missing accounts, preserved valid bindings, no write replay and no launch change on worker-only Apply in the Crew model and publication fixtures. Update `README.md` to describe the retained data and remove obsolete instructions.

## 2. Align fields and standardize worker card headers

- [x] 2.1 Share Effort’s fitted padding through the Settings kit and use shared button/control chrome for Model and Add model. Check compact padding, long-name truncation, independent removal, replacement, inactive states and unchanged noncompact selectors in `tests/crew-models.test.mjs`.
- [x] 2.2 Align headers and fields on one grid with trailing row positions and grips. Exercise Coordinator, tiers and numbered rules at narrow, wide and zoomed sizes, including wrapped tools, keyboard moves and row drag/copy in the layout fixture.
- [x] 2.3 Share the leading mark slot at the field inset, following title and content divider across worker cards. Map the pointer asset, reuse the star and archive, and check tint, baseline, spacing, empty and collapsed cases, one divider and unchanged grip and pencil actions in the model fixture.
- [x] 2.4 Reuse the selected-count renderer beside Not in use. Cover unknown, zero, singular, plural and paged totals without a dot and compare style with the existing Settings count in the Crew and Settings fixtures.

## 3. Persist independent rule cards

- [x] 3.1 Render each rule with its own stable card key and trailing grip. Use the shared reorder interaction with legal targets only; cover independent moves, blocked rule crossings, canceled and stale drops, nested actions and unchanged default drag behavior in `tests/reorder.test.mjs` and `tests/crew-models.test.mjs`.
- [x] 3.2 Reconcile per-machine preferences against visible rules without writing on load. Cover legacy and malformed orders, refresh, merging visible slots after staging deletion of the last rule below Simple, dragging another card and discarding, restart, machine isolation and unchanged draft and dispatch identities in the model fixture. Update `README.md` and `docs/REORDER.md` with the display-only ordering constraint.

## 4. Keep refresh feedback in the Settings header

- [ ] 4.1 Remove the loading line and use the shared Refresh button’s busy animation and duplicate-click guard. Check disabled initial and cached content, no extra vertical space and unchanged error recovery in `tests/crew-models.test.mjs`.
- [ ] 4.2 Cover header rotation on entry, manual refresh, failure, completion and machine changes in `tests/settings-refresh.test.mjs`. Check existing feedback timing and other sections with `tests/refresh-feedback.test.mjs` and describe the indicator in `README.md`.
