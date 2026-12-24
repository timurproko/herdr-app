# Design

## Context

PR 199 (`usage-account-tabs`) gives Copilot one card with account tabs. It also removes per-card refresh. This change
adds rows to that card and a new value type to the existing pin model. The data findings and their limits are in
`proposal.md`.

## Decisions

### A machine fact, read on every bridge run, separate from quota reports

The token read does not depend on the quota fetch at all. Quota reports can come back in several ways: `reused`
from this machine or from another one (`fetchedElsewhere`), `hold` (rate limited), `noQuota`, `expired`,
`rejected` or missing. None of these changes whether or how the tokens are read.

- On every run, `collect` in `bridge.cjs` calls `copilotTokens({home, env, periods})` once, after discovery and in
  addition to the per-account work. It reads the store of the machine the bridge runs on, so each machine always
  reads its own store.
- The run returns the result as a top-level field `copilotTokens`, next to `reports` and not inside any report.
  It is returned even when every report is reused or held, and even when no Copilot quota candidate exists. The
  only condition is that the Copilot config is present.
- `store.js` writes it to that machine's own cache as `copilotTokens`, after the reuse substitution and the report
  merge. Reused reports never carry tokens in either direction, so same-machine reuse and cross-machine reuse need
  no stripping and no way to tell them apart. `fetchedElsewhere` reads only `reports` and never sees tokens.
- On a bridge failure, or a run with no `copilotTokens` field, the cache keeps its previous `copilotTokens`. The
  period-start rule below keeps that value from passing as current.
- The card looks up `cache(machine).copilotTokens` and shows it under a Copilot account only when its attributed
  login equals that account's `login ?? id` without case (see Accounts). Pins resolve the same way.

### Reading the store

- The bridge reads the store at `<COPILOT_HOME or ~/.copilot>/session-store.db`. If the file does not exist, the
  result is `unknown` (no store) and the bridge does not try to open it. It never creates a database.
- The capability is probed, with no version check:
  - `require('node:sqlite')` inside try/catch;
  - then `new DatabaseSync(file, {readOnly: true})`;
  - then `PRAGMA query_only = ON`, which refuses writes even if an older `node:sqlite` ignored `readOnly`.
- No flag is passed. On Node 22.5–22.12 `node:sqlite` needs `--experimental-sqlite`, so the require fails there. An
  unknown flag on older Node would end the whole bridge run, including the quota collection. The Node docs date
  only the module (22.5.0) and its unflagging (22.13.0 / 23.4.0), not `readOnly`, so the reason names the missing
  capability, not a version. The reason reads: "This machine's Node cannot read SQLite without a flag; tokens need a
  Node with built-in node:sqlite."
- **What read-only means with WAL.** The CLI's store runs in WAL mode, and most of its data lives in `-wal`. A reader
  must see the WAL, so `immutable=1` is not used: it would skip the newest data. The bridge never modifies the store's
  data. As any SQLite reader does, it takes shared read locks while the query runs, and SQLite may create or update the
  store's own `-wal` and `-shm` sidecar files. The connection is closed in `finally` as soon as the query ends, and
  the bridge never copies the store.
- The schema is checked before reading: the `assistant_usage_events` table plus the `created_at`, `input_tokens`,
  `output_tokens`, `cache_read_tokens` and `cache_write_tokens` columns. If any are missing, the result is `unknown`
  with a reason. A locked or unreadable store is also `unknown`. `0` appears only when the store was read and
  holds no calls in that period.
- `created_at` is TEXT, so the boundaries are never bound as numbers: a number would compare as text, and every
  stored row would fall into every period. The query has two steps:
  - a cheap lexical prefilter `created_at >= :floorDate`, where `:floorDate` is the UTC date (`YYYY-MM-DD`) of the
    day before the 30-day start. It sorts correctly for both `…T…Z` and `… …` time formats;
  - exact sums in one pass, as `SUM(CASE WHEN julianday(created_at) >= julianday(:start) …)` per period. `:start`
    is an ISO UTC string such as `2026-12-24T00:00:00.000Z`.
- Rows inside the prefilter whose `created_at` gives no `julianday` value make the result `unknown`. They are never
  silently dropped.
- The cost is bounded. `created_at` has no index, so the reader first binary-searches the `INTEGER PRIMARY KEY`
  (ids grow with insertion time) for the first row on or after the floor date. That takes a few rowid lookups. The
  sums then scan only `id >= first` rows inside the window, not the whole history. The one-day floor margin covers
  small id-versus-time reorderings. The read runs inside the existing collector process and timeout, at most once
  per TTL, plus one extra read just after local midnight. There is no separate history cache to keep in step, so
  deleted or late rows show up on the next run.
- **Other providers.** The table has no provider column. On the inspected machine every row carries Copilot billing
  data (`total_nano_aiu`) and the endpoint `/v1/messages`. The CLI's own events record a `copilot` provider. Calls
  made with the person's own provider keys would carry no Copilot billing data. Rows without `total_nano_aiu` are
  therefore left out of every total, and the hover text says how many were left out.
- Only sums leave the bridge. Prompts, session IDs, paths, models and request IDs never leave it.

### Periods and midnight

- The panel computes the period starts in the viewer's local time and passes them as ISO UTC strings:
  - Today starts at local midnight;
  - Last 7 days starts at local midnight six days ago;
  - Last 30 days starts at local midnight 29 days ago.
- Both longer periods include today. Remote machines use the viewer's calendar, not the remote clock's time zone.
- Each returned period keeps its `start` together with its value.
- On display, the card, the widget and saved summary history recompute the current starts. A value whose `start`
  differs from the current start for that period is `unknown`, shown as `---` and "Not read since midnight". It is
  never shown as last-known. After local midnight, Today, Last 7 days and Last 30 days therefore never show the
  previous day's window. The first collection after midnight replaces them.
- Pin keys are `windowKey(entry.id, 'tokens:today' | 'tokens:7d' | 'tokens:30d')`. These IDs never collide with quota
  window IDs (`monthly:*`, `session`, `weekly`, ...).

### Accounts

The bridge returns `attribution: {login}` only when all of these hold:

- that machine's `config.json` lists exactly one logged-in user, also named by `lastLoggedInUser` when present;
- that user's host is github.com;
- none of `COPILOT_GITHUB_TOKEN`, `GH_TOKEN` or `GITHUB_TOKEN` is set in the collector's environment;
- neither `COPILOT_GH_HOST` nor `GH_HOST` names a host other than github.com.

The card and pins match the attributed login against the account's `login ?? id`, without case: GitHub logins are
case-insensitive, and failed quota reads (rejected, expired, held, no quota login) carry only `account.id`.

Otherwise it returns `attribution: {login: null, reason}`. An environment token may belong to another account, and the
CLI can run under it while `config.json` still names a different login. In that case the card shows one muted line and
no number, and existing token pins show `---`.

A token set only in some other shell cannot be seen by the collector. The hover text therefore states plainly that the
total also counts calls made under a GitHub token from the environment, or by a login that has since logged out.

### Pins and widget

- `summaryFact` accepts a token period with a finite `tokens` value and its `start`, next to the existing percentage
  windows. `summaryHistory` saves the value with `start` and `login`.
- `summaryWindows` marks a token pin available only when all of these hold:
  - its `tokens` is finite;
  - its `start` equals the current start for that period;
  - its `login` equals the pinned entry's account.
- The `remaining` preference does not apply to tokens.
- A new `compactTokens(n)` in `model.js` gives `950`, `12.3K`, `6.1M` and `1.2B`, with one decimal below 100 of a
  unit. The card row shows `6.1M tokens`. The widget shows `6.1M`, with no `%` and no left/used.
- Pin layouts:
  - The widget shows no period text for token pins. The person decided this. A single token pin shows only the
    icon and value, with no caption and no progress bar.
  - With several pins, each pin is icon plus value, in the same spread row.
  - Token values join the existing measured-width reservation, so a narrow sidebar uses the existing compact
    fallback (one icon and a hover table) unchanged.
- The hover rows read `Copilot CLI · Last 7 days · 6,123,456 tokens (login)`, using the exact number with digit
  grouping.
- Last-known retention applies as for percentages within the same period: a retained value stays through failed or
  pending refreshes until a replacement arrives. `---` shows when no value was ever known, or when the period has
  rolled over.

## Risks

- **Undercount.** CLI-only coverage undercounts people who mostly use VS Code. The `Copilot CLI` label on the card
  and in the tooltip says what is counted.
- **Login history.** The store does not record which login made a call. The tooltip names both cases: calls under an
  environment token the collector cannot see, and calls from a login that has since logged out. With more than one
  login, or an environment token visible to the collector, no number is shown.
- **Store format.** The CLI's private store may change. The schema and date checks turn a change into `unknown`,
  never a wrong number.
- **Node capability.** Machines without built-in `node:sqlite` show `unknown` with the capability reason. Their quota
  collection is unaffected.

## Alternatives considered

- **Attach tokens to the Copilot report.** Rejected. Reuse, hold and failed quota reads would hide a readable
  store, and reports reused from another machine would carry or drop the wrong machine's numbers.
- **`immutable=1` or a copy of the store.** Rejected. It would miss the WAL, which holds the newest data, and a copy
  costs more and leaves a file behind.
- **Pass `--experimental-sqlite`.** Rejected. Node versions that do not know the flag would refuse to start the
  bridge, and the quota collection would fail with it.
- **Parse `events.jsonl`.** It holds the same facts, but the CLI deletes it with its session and it is larger to scan.
  The database keeps the history.
- **Billing API per day.** It counts premium requests or credits, not tokens. It is not substituted without the
  person's decision.
