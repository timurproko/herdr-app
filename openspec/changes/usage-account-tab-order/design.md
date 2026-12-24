# Design

## Context

`orderReports` sorts cards by the saved `order` preference (one key per provider, via `orderKey`). Within a card, `providerViews` and `claudeView` (accounts.js) list accounts in report order, and `pickerTabs(..., {underline:true})` draws them. `summaryWindows` (model.js) ranks pins by provider in card order and keeps pins of one provider in the order they were pinned. Every widget form in `mod/main.js` (full rows, narrow icon, hover list) renders the one `summaryWindows` list. The card drag uses `reorder(this,'list')`, and `reorder()` caches one `ReorderDrag` per owner. The tab strip stops mouse-down propagation so a tab press never starts the card drag. PR 200 adds Copilot token period pins (`tokens:<period>` windows) that flow through the same `summaryWindows`.

## Goals / Non-Goals

- Goals: drag account tabs to reorder; persist the order per machine; one widget order rule (provider, account, card row) across every widget form; reuse the shared drag and tab strip.
- Non-goals: quotas, refresh, account switching, login selection, the card drag itself (beyond verifying it drives the widget), new buttons or grips.

## Decisions

1. **One drag engine, a second instance.** `reorder(owner, variant, options)` gains an optional `key` option so one view can hold a list drag (cards) and a strip drag (tabs) without sharing state. The default key keeps every existing caller unchanged.
2. **`pickerTabs` underline gets an opt-in `reorder` binding.** `{reorder: {drag, onMove}}` wires each tab with the shared `begin`/`over`/`item`/`marker`/`preview` and `insertionSlot`/`insertionIndex` (the Tabs bar's midpoint insertion), the strip as the drag `surface` (release, leaving the strip and outside presses cancel), and `guard` on the tab's click so the drop release does not select. A plain click below the threshold still selects through `take`. The strip keeps stopping mouse-down propagation, so a tab drag never starts the card drag; the card's `on_mouse_move` ignores moves while no card gesture is current, so a card drag never moves a tab. Escape cancels while a tab gesture is current. Without the binding, the strip is unchanged.
3. **Edge auto-scroll for an overflowing strip.** The strip gets a `ScrollHandle`; while a tab drag is active and the pointer is within one tab-height of the strip's left or right edge, it scrolls by the same step and timer as the shared vertical `sidebar-scroll` auto-scroll, generalised by axis there rather than copied. Wheel and scrollbar scrolling keep working.
4. **Drop position looks like the card drag.** The marker is the shared accent line (strip variant: a 2px vertical line at the insertion edge) and the preview chip carries the provider icon and account label, as the card drag's chip does.
5. **Stored order.** `prefs()` gains `accountOrder: {[provider]: string[]}`: at most 16 provider keys of at most 64 characters, each with at most 64 unique report IDs of at most 512 characters; anything else is dropped, like `order`. A drop writes the provider's shown order followed by saved IDs that are not shown, so a missing or signed-out account keeps its slot relative to the others; unknown accounts sort after known ones in report order. The legacy `previousId` migration that rewrites pins also rewrites stored account IDs when it is unambiguous. IDs are report IDs (hashed account identity), never display names.
6. **Widget rank.** `summaryWindows` sorts by (provider rank from `order`, account rank from `accountOrder`, row rank, pin position). Row rank is the window's index in the account's last known `report.windows` (the card's row order: Session before Weekly), then PR 200's token periods in `TOKEN_PERIODS` order, then unknown windows. Pins without a report keep their provider and account rank from the pin key. Using the card's row order instead of pin order is what makes the widget read like the card; nothing found speaks against it, because pin order was never visible or editable anywhere else.
7. **Immediate update.** A drop calls `updatePreferences`, which the widget already observes for `order` and `pins`, then `cx.notify()`. The widget's presentation scope includes the order so cached labels never pin an old position.

## Risks / Trade-offs

- A press-drag on a tab under the threshold on a touchpad may feel sticky → the shared 5px threshold is the one Tabs and Spaces use.
- PR 200 is open on the same files → this branch merges main after it lands and rebuilds the rank on its `tokens:` windows; no PR 200 commits are carried here.
- Claude's Automatic account picks the session's account → reordering never changes which tab is chosen; only positions move.

## Migration Plan

None required. Without `accountOrder` every provider keeps report order, and the widget reorders pins of one provider by account and row, as decided above.
