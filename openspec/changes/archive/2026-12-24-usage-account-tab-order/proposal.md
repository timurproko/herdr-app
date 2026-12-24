# Proposal

## Why

With several accounts in one provider, the person cannot choose which account comes first, and the sidebar widget lists one provider's pins in the order they were pinned. They want to drag account tabs into place and have the widget follow providers in card order, then accounts in tab order.

## What Changes

- In a Usage card with two or more accounts, an account tab can be dragged left or right to a new place. A plain click still selects; a drag starts only after a small movement; the selected account stays selected; Escape or leaving the strip cancels; an overflowing strip scrolls at its edges while dragging. One account: unchanged.
- The account order is a per-machine Usage preference beside the card order, keyed by provider and stable report ID (the identity pins use), bounded and validated. New accounts go to the end; missing or signed-out accounts keep their place between their old neighbours. Reordering never changes the shown account or turns Automatic Claude account off.
- The sidebar widget orders pins by provider card order, then account tab order, then the card's row order (quota windows as the card lists them, then Copilot token periods). The full widget, its narrow fallback and its hover list use that one order and updates at once after a drop.
- The shared drag (`src/ui/reorder.js`) and the shared tab strip (`pickerTabs` in `src/ui/settings-kit.js`) gain an opt-in horizontal tab reorder, used by Usage; no parallel drag mechanism. A tab drag never moves the card and a card drag never moves a tab.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Usage account tab reordering and the sidebar widget order.

## Impact

`src/ui/reorder.js`, `src/ui/settings-kit.js`, `src/plugins/usage/model.js`, `src/plugins/usage/store.js`, `src/plugins/usage/mod/main.js`, `src/plugins/usage/mod/accounts.js`, their regressions, `docs/REORDER.md` and `docs/PLUGIN-UI.md`. No change to quotas, refresh, account switching, credentials or native code. Builds on PR 200 (Copilot token periods), which is expected to merge first; its period pins follow the same rule.
