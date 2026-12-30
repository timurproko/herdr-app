# Tasks

## 1. Align worker fields and actions without row numbers

- [x] 1.1 Remove the number heading and display values in `src/plugins/crew/models.js`. Update consumers and replace obsolete tuple assertions in `tests/crew-models.test.mjs` with checks for four fields, correct values and preserved model order. Show model captions instead of positions in the below-floor hint and test the rendered effective order.
- [x] 1.2 Remove number cells, width and gap from `src/features/settings/model-lists.js` and the wide Coordinator inset. Check matching field widths and gaps across populated tiers, On demand, rules and Coordinator in the windowless fixture.
- [x] 1.3 Place the existing row pencil immediately before the rightmost grip in both layouts. Check aligned pencils, matching card and row grip positions, unchanged rule-title editing and independent gestures with `node --experimental-vm-modules tests/crew-models.test.mjs`. Fix any shared component defect in that component with focused tests.
