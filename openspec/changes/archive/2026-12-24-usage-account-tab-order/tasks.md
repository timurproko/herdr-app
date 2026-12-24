# Tasks

## 1. The shared tab strip can reorder tabs horizontally with the shared drag

- [x] 1.1 Let `reorder()` in `src/ui/reorder.js` hold a second keyed instance per view; existing callers unchanged.
- [x] 1.2 Add an opt-in `reorder` binding to the underline `pickerTabs` strip in `src/ui/settings-kit.js`: threshold drag, click still selects, shared marker and preview, Escape, leaving the strip and outside presses cancel, the press never reaches a draggable parent.
- [x] 1.3 Add a shared edge auto-scroll for an overflowing strip to `reorder.js` (one more tab revealed per tick through its ScrollHandle) and use it while dragging tabs.
- [x] 1.4 Add regressions to `tests/reorder.test.mjs` and `tests/picker-tabs.test.mjs`; update `docs/REORDER.md`.

## 2. Usage saves a bounded per-machine account order for each provider

- [x] 2.1 Add `accountOrder` to `prefs()` in `src/plugins/usage/model.js` with provider, count and length bounds and de-duplication.
- [x] 2.2 Add `orderAccounts` and `nextAccountOrder` to `model.js` (new accounts last, an absent account kept between its old neighbours) and migrate unambiguous `previousId` entries in `store.js` like pins.
- [x] 2.3 Add model and store regressions with made-up accounts.

## 3. Usage account tabs drag to reorder inside their card

- [x] 3.1 Wire the strip binding in `mod/main.js` with its own keyed drag; a drop saves the provider's order and keeps the selected account.
- [x] 3.2 Keep the card drag and tab drag independent; a one-account strip stays unchanged.
- [x] 3.3 Add Usage regressions for drag, click, cancel, independence and persistence; update `docs/PLUGIN-UI.md`.

## 4. The sidebar widget follows provider order, then account tab order, then card row order

- [x] 4.1 Rank pins in `summaryWindows` by provider order, account order, then the card's row order (quota windows, then Copilot token periods).
- [x] 4.2 Make every widget form (the full rows, the narrow fallback below 160px and the hover list) use that order and refresh at once after a tab or card drop.
- [x] 4.3 Add widget-order regressions, including several pins of one account and token period pins.
