# Tasks

## 1. The collector reports Copilot CLI tokens for three local-time periods, unknown instead of zero when unreadable

- [ ] 1.1 Rebase onto `main` after PR 199 merges and keep its account tabs, single Copilot card and global refresh.
- [ ] 1.2 Add `copilotTokens` to `bridge.cjs`: skip a missing file, probe `node:sqlite` with `readOnly` plus `PRAGMA query_only`, check the schema, and run one query with a date prefilter and `julianday` sums against ISO UTC starts; close in `finally`; return sums with each period's start, or `unknown` with a capability or file reason.
- [ ] 1.3 Call it once on every bridge run, independent of quota reuse, hold or failure, and return it as top-level `copilotTokens` with attribution: one github.com login and no environment GitHub token, otherwise no login and a reason.
- [ ] 1.4 Have `store.js` pass the local-midnight starts as ISO UTC strings and write `copilotTokens` to the machine's own cache after the report merge, keeping the previous value on failure; `fetchedElsewhere` never reads it.
- [ ] 1.5 Add bridge and store regressions with made-up WAL stores: sums and splits, period edges, today included, empty store 0, missing file, missing columns, unparsable times, missing `node:sqlite`, environment token, several logins, reused and held quota reports, and no write to the store's data.

## 2. The Copilot card shows Today, Last 7 days and Last 30 days with compact token values and pins

- [ ] 2.1 Add `compactTokens` and a current-period check to `model.js`, and render the three rows in `main.js` from `cache(machine).copilotTokens` when its login matches the account, with value, unit, the existing pin Toggle and the Copilot CLI label; otherwise the unavailable, unattributed or rolled-over line.
- [ ] 2.2 Keep the AI credits row and its reset line; add card regressions for the rows, pins, unknown states and midnight rollover.

## 3. Pinned token periods show in the sidebar widget as icon and compact value beside percentage pins

- [ ] 3.1 Extend `summaryFact`, `summaryHistory` and `summaryWindows` to carry a token value with its start and login, and render it in the widget as icon plus compact value, with exact tooltip rows and no bar for a single token pin.
- [ ] 3.2 Add summary regressions: mixed pins, narrow sidebar fallback, last-known retention within a period, `---` after rollover or without history, and unchanged legacy pins; update README and `docs/PLUGIN-UI.md`.
