# Proposal

## Why

The Usage card hides its account choice in a dropdown at the bottom, so people scroll past every quota before they can switch account. The person also wants less noise on the card: no per-provider refresh, no Codex Credits row that always reads 0, and a visible cue that cards can be dragged.

## What Changes

- Every provider card with several accounts (Claude, and Codex or Copilot when more than one login exists) shows account tabs directly under its header, above the first quota. The bottom account dropdown and the bottom account label go away.
- Choosing a tab only changes which account is shown, exactly as the dropdown does today; it never switches a login. Claude keeps Automatic Claude account and its remembered choice.
- Codex and Copilot accounts merge into one card per provider, with tabs, instead of one stacked card per login.
- A single named account shows its label in the same strip slot over the hairline, bright but not underlined or clickable, so every card is consistent.
- The shared `pickerTabs` in `src/ui/settings-kit.js` gains an opt-in underline style with truncation, tooltip, horizontal scroll and keyboard selection; no parallel tab component.
- The per-card refresh button is removed. A card's Refresh required starts the global refresh. Sign-in and post-reset refreshes stay.
- The Codex Credits balance is removed altogether, including from saved last-known reports.
- A quiet six-dot grip sits in each card's top-right corner when there are at least two cards; it starts the existing card drag.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Usage account tabs, one card per provider, global-only refresh, no Codex credits balance and the drag grip.

## Impact

`src/plugins/usage/mod/main.js`, `accounts.js`, `bridge.cjs`, the shared `src/ui/settings-kit.js` tabs, Usage and settings-kit regressions, README and the plugin UI docs. No new host APIs, persistence formats, credential access or native changes. Saved pins keep their keys.
