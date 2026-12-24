# Design

## Context

PR 199 (`usage-account-tabs`) gives Copilot one card with account tabs. It also removes per-card refresh. This change
adds rows to that card and a new value type to the existing pin model. The data findings and their limits are in
`proposal.md`.

## Decisions

### Reading the store

- `bridge.cjs` gains `copilotTokens({home, env, since})`. It opens `<COPILOT_HOME or ~/.copilot>/session-store.db`
  with `node:sqlite` `DatabaseSync(file, {readOnly: true})`. It runs one aggregate query over
  `assistant_usage_events WHERE created_at >= ?` that returns sums per period boundary. It closes the store at once,
  takes no lock and makes no copy.
- The cost is bounded. The query reads only the last 30 days, returns three rows of sums, and runs inside the existing
  collector process and timeout. There is no history cache to keep in step. Each collection reads again, so deleted
  or late rows are always reflected. The collector already runs at most once per refresh interval.
- The schema is checked first. If the table or a token column is missing, the result is `unknown` with a reason. If
  `node:sqlite` is missing (Node older than 22.5 on that machine), the result is `unknown` with "Needs Node 22.5 or
  later". If the store is absent, locked or unreadable, the result is also `unknown`. `0` appears only when the
  store was read and has no rows in that period.
- Only sums leave the bridge. Prompts, session IDs, paths, models and request IDs never leave it.

### Periods

- The panel computes the boundaries in the viewer's local time and passes them to the bridge as UTC epoch
  milliseconds. Today starts at local midnight. Last 7 days starts at local midnight six days ago, and Last 30 days
  at local midnight 29 days ago. Both include today. Remote machines therefore use the viewer's calendar, not the
  remote clock's time zone.
- Pin keys are `windowKey(entry.id, 'tokens:today' | 'tokens:7d' | 'tokens:30d')`. These IDs never collide with quota
  window IDs (`monthly:*`, `session`, `weekly`, ...).

### Accounts and machines

- The token periods attach to the Copilot report only when that machine's `config.json` lists exactly one
  github.com logged-in user and that login equals the report's account. Otherwise the report carries
  `tokens: {status: 'unattributed'}`. The card shows one muted line and no rows. Existing pins show `---`.
- `fetchedElsewhere` reuses another machine's fresh report for shared accounts. It must strip `tokens`, because
  tokens are a fact of the machine that was collected. The bridge already runs on the selected machine through
  `exec(..., {on: machine})`, so a remote machine reports its own store. Display history stays isolated per machine.

### Pins and widget

- The report gains `tokenPeriods: [{id, label, shortLabel, tokens, input, cacheRead, cacheWrite, output}]`.
  `summaryFact` accepts a period with a finite `tokens` value next to the existing percentage windows.
  `summaryWindows` marks it available when `tokens` is finite. The `remaining` preference does not apply to tokens.
- A new `compactTokens(n)` in `model.js` gives `950`, `12.3K`, `6.1M` and `1.2B`, with one decimal below 100 of a unit.
  The card row shows `6.1M tokens`. The widget shows `6.1M`, with no `%` and no left/used.
- The widget's single-pin layout draws a progress bar. A single token pin shows icon, value and caption (`today`,
  `7d`, `30d`) without a bar. With several pins, each pin is icon plus value, in the same spread row. Token values
  join the existing measured-width reservation, so a narrow sidebar uses the existing compact fallback (one icon and
  a hover table) unchanged. The hover rows read `Copilot · Last 7 days · 6,123,456 tokens (login)`, using the
  exact number with digit grouping.
- Last-known retention applies as for percentages: a retained token value stays until a numeric replacement arrives,
  and `---` shows only when no value was ever known.

## Risks

- **Undercount.** CLI-only coverage undercounts people who mostly use VS Code. The scope line on the card and the
  tooltip say what is counted.
- **Login history.** The store does not record which login made a call. Calls from a login that later logged out
  count under the single remaining login. The tooltip states this. With more than one login no number is shown.
- **Store format.** The CLI's private store may change. The schema check turns any change into `unknown`, never a
  wrong number.

## Alternatives considered

- **Parse `events.jsonl`.** It holds the same facts, but the CLI deletes it with its session and it is larger to scan.
  The database keeps the history.
- **Billing API per day.** It counts premium requests or credits, not tokens. It is not substituted without the
  person's decision.
