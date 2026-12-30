# Tasks

## 1. Align worker fields and actions without row numbers

- [x] 1.1 Remove the number heading and display values in `src/plugins/crew/models.js`. Update consumers and replace obsolete tuple assertions in `tests/crew-models.test.mjs` with checks for four fields, correct values and preserved model order. Show model captions instead of positions in the below-floor hint and test the rendered effective order.
- [x] 1.2 Remove number cells, width and gap from `src/features/settings/model-lists.js` and the wide Coordinator inset. Check matching field widths and gaps across populated tiers, On demand, rules and Coordinator in the windowless fixture.
- [x] 1.3 Align the row grip under the card grip in both layouts. Check aligned pencils, matching card and row grip positions, unchanged rule-title editing and independent gestures with `node --experimental-vm-modules tests/crew-models.test.mjs`. Fix any shared component defect in that component with focused tests.

## 2. Remove selection outlines from the shared model picker

- [x] 2.1 Use the shared row highlight without an accent border in `src/features/settings/model-editors.js`. Check selected, unselected, pinned and focused rows in single- and multi-select modes with `node --experimental-vm-modules tests/crew-models.test.mjs`.

## 3. Keep model edits beside the field and clarify account information

- [ ] 3.1 Move Edit model directly after Model, keeping the grip last, and update the README. Check pencil positions at both widths, provider-login editors without a note or gap, and below-floor hints with safe account labels only for repeated captions in `tests/crew-models.test.mjs`.

## 4. Align Effort with Default effort

- [ ] 4.1 Place Effort before Floor in the display data and shared grid. Check the rendered widths and positions against Default effort, Add model and wide Coordinator fields, plus the narrow layout, using `node --experimental-vm-modules tests/crew-models.test.mjs`.
