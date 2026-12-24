# Design

## Context

`orderReports` sorts cards by the saved `order` preference (one key per provider, via `orderKey`). Within a card, `providerViews` and `claudeView` (accounts.js) list accounts in report order, and `pickerTabs(..., {underline:true})` draws them. `summaryWindows` (model.js) ranks pins by provider in card order and keeps pins of one provider in the order they were pinned. Every widget form in `mod/main.js` (the full rows, the narrow fallback below 160px and the hover list) renders the one `summaryWindows` list. The card drag uses `reorder(this,'list')`, and `reorder()` caches one `ReorderDrag` per owner. The tab strip stops mouse-down propagation so a tab press never starts the card drag. PR 200 adds Copilot token period pins (`tokens:<period>` windows) that flow through the same `summaryWindows`.

## Goals / Non-Goals

- Goals: drag account tabs to reorder; persist the order per machine; one widget order rule (provider, account, card row) across every widget form; reuse the shared drag and tab strip.
- Non-goals: quotas, refresh, account switching, login selection, the card drag itself (beyond verifying it drives the widget), new buttons or grips.

## Decisions

1. **One drag engine, a second instance.** `reorder(owner, variant, options)` gains an optional `key` option so one view can hold a list drag (cards) and a strip drag (tabs) without sharing state. The default key keeps every existing caller unchanged.
2. **`pickerTabs` underline gets an opt-in `reorder` binding.** `{reorder: {drag, onMove}}` wires each tab with the shared `begin`/`over`/`item`/`marker`/`preview` and `insertionSlot`/`insertionIndex` (the Tabs bar's midpoint insertion), the strip as the drag `surface` (release, leaving the strip and outside presses cancel), and `guard` on the tab's click so the drop release does not select. A plain click below the threshold still selects. The strip keeps stopping mouse-down propagation, so a tab drag never starts the card drag; tabs follow moves only while their own strip's gesture is current, so a card drag never moves a tab. A refresh that replaces the tabs mid-drag re-anchors the slot before the same tab, or cancels when that tab is gone. Without the binding, the strip is unchanged.
3. **Edge auto-scroll for an overflowing strip.** The strip gets a `ScrollHandle`; while a tab drag is active and the pointer is within 24px of the strip's left or right edge, `ReorderDrag.edgeScroll` in `reorder.js` reveals one more tab every 120ms with `scroll_to_item` and moves the slot with it, stopping at the end or when the strip has no more room. The vertical `sidebar-scroll` auto-scroll steers by pixel offset through a hidden marker row, which a tab strip does not have, so it stays as it is. Wheel and scrollbar scrolling keep working.
4. **Drop position looks like the card drag.** The marker is the shared accent line (strip variant: a 2px vertical line at the insertion edge) and the preview chip carries the provider icon and account label, as the card drag's chip does.
5. **Stored order.** `prefs()` gains `accountOrder: {[provider]: string[]}`: at most 16 provider keys of at most 64 characters, each with at most 64 unique report IDs of at most 512 characters; anything else is dropped, like `order`. A drop (`nextAccountOrder`) gives the shown IDs their new order in the places they held in the saved list, so an absent account stays between its old neighbours even after the others are reordered; a new ID takes the place it was dropped in, and unsaved accounts sort after saved ones in report order. The legacy `previousId` migration that rewrites pins also rewrites stored account IDs when it is unambiguous. IDs are report IDs (hashed account identity), never display names.
6. **Widget rank.** `summaryWindows` sorts by (provider rank, account rank, row rank, pin position). Provider rank is the saved `order`, then unsaved providers in report order, as the cards are. Account rank is the saved `accountOrder`, then unsaved accounts in report order, then unreported ones in first-pin order. Row rank is the window's index in the account's current or last successful `report.windows` (the card's row order: Session before Weekly), then rows the card does not list in the fixed order Session, Weekly, then the rest, then PR 200's token periods in `TOKEN_PERIODS` order. A pin whose account is missing keeps its provider and account rank from the pin key and takes the fixed row order Session, Weekly, then the rest, never pin order. Using the card's row order instead of pin order is what makes the widget read like the card; nothing found speaks against it, because pin order was never visible or editable anywhere else.
7. **The shown account is chosen first.** `claudeView` and `providerViews` keep picking the shown account from report order as before; only the tab list is sorted (`orderAccounts` in `accountTabs`). A reorder therefore never changes the shown account, never writes a selection and never turns Automatic Claude account off.
8. **Escape.** The dialog's Escape handler cancels a current tab gesture and stops there; only an Escape with no tab gesture closes the dialog.
9. **Immediate update.** A drop calls `updatePreferences`, which the widget already observes for `order` and `pins`, then `cx.notify()`. Its cached labels are keyed by pin, so they never hold an old position.

## Risks / Trade-offs

- A press-drag on a tab under the threshold on a touchpad may feel sticky → the shared 5px threshold is the one Tabs and Spaces use.
- PR 200 is open on the same files → this branch merges main after it lands and rebuilds the rank on its `tokens:` windows; no PR 200 commits are carried here.
- Claude's Automatic account picks the session's account → reordering never changes which tab is chosen; only positions move.

## Migration Plan

None required. Without `accountOrder` every provider keeps report order, and the widget reorders pins of one provider by account and row, as decided above.
