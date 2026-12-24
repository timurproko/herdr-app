# Tasks

## 1. Shared tabs gain an underline style with truncation, scroll and keyboard selection

- [x] 1.1 Extend `pickerTabs` in `src/ui/settings-kit.js` with an opt-in underline style (accent underline, hairline, max label width with tooltip, horizontal scroll, focusable tabs, Tab to move and Enter/Space to select; a press in the strip does not reach a draggable parent).
- [x] 1.2 Keep the existing Settings picker call unchanged; add settings-kit regressions for both styles.

## 2. Usage cards choose accounts with tabs under the header for every multi-account provider

- [x] 2.1 Generalise `claudeView` into a per-provider view in `accounts.js`, keeping Claude's Automatic and remembered selection and adding a machine-local selection for Codex and Copilot.
- [x] 2.2 Render one card per provider with the tab strip under the header, a bright, non-interactive label in the same strip for one account, and remove the bottom dropdown and account label in `main.js`.
- [x] 2.3 Mark a hidden account that needs a sign-in or refresh with a quiet dot and tooltip on its tab.
- [x] 2.4 Update Usage account regressions with made-up accounts: several, one, long emails, Codex and Copilot grouping, selection persistence, tab dots, and saved pins and order surviving the merge.

## 3. Usage cards rely on the global refresh only

- [x] 3.1 Remove the per-card refresh button and code that becomes unused; route a card's Refresh required to the global refresh; keep sign-in and post-reset refreshes.
- [x] 3.2 Add a regression that the global refresh collects every provider and every account, hidden tabs included.

## 4. The Codex card no longer shows a credits balance

- [x] 4.1 Stop emitting the Codex `credits` balance in `bridge.cjs` and drop it from cached Codex reports at render; keep reset credits and Copilot AI credits.
- [x] 4.2 Update the affected Usage collector and card regressions.

## 5. Usage cards show a drag grip when there is something to reorder

- [x] 5.1 Add the Settings grip in the header's trailing slot, muted, stronger on card hover, with tooltip and grab cursor where supported, hidden with one card; the card remains the drag source.
- [x] 5.2 Add regressions for grip visibility and drag start; update README and `docs/PLUGIN-UI.md` for tabs, refresh, credits and grip.
