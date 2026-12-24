# Tasks

## 1. The collector reports Copilot CLI tokens for three local-time periods

- [ ] 1.1 Rebase onto `main` after PR 199 merges and keep its account tabs, single Copilot card and global refresh.
- [ ] 1.2 Add `copilotTokens` to `bridge.cjs`: open the store read-only with `node:sqlite`, check the schema, run one aggregate query from the 30-day boundary, and return sums or `unknown` with a reason.
- [ ] 1.3 Pass the local-midnight boundaries from the store's collection request, attach `tokenPeriods` only for a single matching github.com login, otherwise `unattributed`, and strip tokens from reports reused from another machine.
- [ ] 1.4 Add bridge and store regressions with made-up stores: sums and splits, period edges, today included, empty store gives 0, missing or old store and missing Node SQLite give unknown, several logins, and remote reuse.

## 2. The Copilot card shows Today, Last 7 days and Last 30 days with pins

- [ ] 2.1 Add `compactTokens` to `model.js` and render the three rows under the quota in `main.js` with value, unit, the existing pin Toggle and the scope caption; show the unavailable or unattributed line instead when needed.
- [ ] 2.2 Keep the AI credits row and its reset line; add card regressions for the rows, the pins and the unknown states.

## 3. Pinned token periods show in the sidebar widget beside percentage pins

- [ ] 3.1 Extend `summaryFact`, `summaryHistory` and `summaryWindows` to carry a token value, and render it in the widget as icon plus compact value, with exact tooltip rows and no bar for a single token pin.
- [ ] 3.2 Add summary regressions: mixed pins, narrow sidebar fallback, last-known retention, `---` without history, and unchanged legacy pins; update README and `docs/PLUGIN-UI.md`.
