# Design

## Context

PR 200 (`copilot-token-periods`) added the three token rows, read by `mod/tokens.cjs` from the collected machine's
Copilot CLI store and kept as `copilotTokens` in that machine's usage cache. The measured data and the reasons for
this change are in `proposal.md`. Another task edits `mod/main.js` (grip, tabs) and `reorder.js`; this change keeps
its `main.js` edits inside the token rows.

## Decisions

### One definition: uncached input plus output

Every source reports `calls`, `input` (without cache), `output`, `cacheRead` and `cacheWrite` per period, and the
shown value is `input + output`. The CLI reader computes its input as `input_tokens - cache_read_tokens -
cache_write_tokens`, floored at 0 per call; Infinitary, a1 and pi already record input without cache. The cache
split stays in the workers' sums but is not shown. This changes the CLI's numbers from PR 200; its rows are 0 in every period today, so no
shown value jumps.

### Three readers, three packed workers

Each source is a separate Node worker, packed like `tokens.cjs` and listed in `compressedNodeWorkers`, so each stays
below the 20,000-character transport cap of `tests/architecture.test.mjs` and fails alone:

- `tokens.cjs`: Copilot CLI (existing).
- `tokens-infinitary.cjs`: Infinitary.
- `tokens-sessions.cjs`: a1 and pi session files.

They run in parallel on one machine. Each receives the period starts and answers
`{source, status, periods, login|null, basis, reason}`. Only sums, counts and a login leave a worker: never prompts,
content, paths, session or request ids. Every database is opened read-only with `PRAGMA query_only = ON`; nothing is
copied. A reader that finds a format it does not know answers `unknown` with a reason; the other sources still count
and the hover names the missing one. A missing tool answers nothing (it is simply not used there).

### Copilot CLI reader

Unchanged read path and attribution, plus the backlog fix: a row at or after the window's first id whose
`created_at` is not text (NULL or a number) makes the source `unknown`, because its period cannot be known. Today
such rows fall below the text floor and silently count as nothing.

### Infinitary reader

`%APPDATA%/infinitary/firstmate.db` on Windows (the platform's app-data folder elsewhere). The table and columns
are checked first.

- `usage_events` where `provider = 'github-copilot'` and `at >= ` the earliest start, through the `at` index.
  Rows whose `at` is not an integer epoch ms make the source `unknown`.
- `usage_days` is used only for days before the oldest retained `usage_events` row (any provider), and only when its
  `usage_days_state.zone` is the machine's time zone, so a day is never counted from both tables. Today no day
  qualifies. Roll-up days carry no account, so they count only under the single-account rule below.
- Attribution, strictest first: the registry entry whose `id` is the row's `account_id` and whose `providerId` is
  `github-copilot` has a `login` → that login. Otherwise, when Infinitary has exactly one Copilot account and the
  machine has exactly one Copilot github.com login (the Copilot CLI config rule the quota card already uses) → that
  login, with basis `only-login` (README explains this rule). The registry's `label` is a user-editable display name and is
  not used. `auth.json` is never opened. Anything else (several accounts, no machine login, NULL `account_id` with
  several accounts) leaves those calls unattributed.

On the computer with the calls this gives basis `only-login` for every call.

### a1 and pi reader

`~/.a1/agent/sessions` and `~/.pi/agent/sessions`, `*.jsonl`. Only lines containing `"github-copilot"` and
`"usage"` are parsed; of those, assistant messages with `provider: 'github-copilot'`, taking only the time and the
four usage numbers. A line with Copilot usage but no valid time makes the source `unknown`.

Bounded work:

- Files whose modification time is before the earliest start are skipped unread.
- A per-machine cache file (in the platform's local cache folder, for example
  `%LOCALAPPDATA%/herdr-usage/copilot-sessions.json`) keeps, per file, a hash of its path, its size, modification time,
  read offset and per-15-minute UTC sums (15 minutes divides every time-zone offset, so any local midnight is a slot
  edge). It holds numbers only. An unchanged file is not opened; a file that only grew is read from its offset
  after checking the bytes before it; anything else is read again. Entries for files older than 31 days are dropped.
- One run reads at most 4 GiB or 20 seconds, in 8 MiB chunks of whole lines. If it stops early it saves its progress
  per file and answers `indexing`, never a partial number; the next collection continues. A first full pass over a
  few gigabytes takes a few seconds; later runs open only new or changed files and read only their new lines.

Session messages carry no account, so these calls count under the single-login rule (basis `only-login`).

### No double counting

Each source records only the calls it made itself. a1 or Infinitary starting a Copilot CLI produces a CLI record and
no a1 or Infinitary record; Infinitary's own engine copies write no a1 Copilot sessions (checked on both computers).
The tests pin the rules above, and the a1/pi reader skips session folders of temporary engine copies (folders whose
encoded working directory is in the system temp folder), so a future Infinitary engine run cannot be counted twice.

### Usage belongs to the account: all connected machines

- A new shared key per machine, `custom.usage.<machineKey>.copilot-tokens`, holds that machine's last good read per
  worker: `{version: 1, workers: {cli|infinitary|sessions: {startedAt, at, parts}}}`. The old `cache.copilotTokens` is
  no longer read or written. Only known numeric fields and short texts of a worker's answer are kept.
- Every collection, whichever machine the picker shows, also starts the three token workers on this computer and on
  every connected, non-temporary machine, in one job apart from the quota job, which never waits for it. Each machine
  and worker runs on its own with its own timeout (30 s, 45 s for a1/pi) and is written as soon as it answers, so a
  slow or hanging machine delays neither the quota cards nor the other machines' token rows.
- A worker's entry is replaced only by its own successful run, and only when that run started no earlier than the
  stored one: with two Herdr windows collecting at once the last good read wins and an older read finishing late never
  replaces a newer one. A per-machine, per-worker lease (`copilot-tokens-reading`, expiring after the timeout)
  keeps two copies from reading the same machine at once. A failed or offline machine keeps its last read.
- The key lives only in this app's shared state; another machine only runs the workers this app sends it, so an older
  Herdr version there is not involved, and an older Herdr here ignores the key.
- The card for login L sums, per period, every machine's parts attributed to L whose period start is current. Each
  machine's quota stays where it is: the picker still chooses whose quota is collected and shown; only the token rows
  are the same under every machine.
- A machine that is offline but has a current-period read is added with its value and named in the status line with
  its age (`Studio offline, last read 2h 0m ago`), as quota cards keep last known usage. A connected machine without any
  read is named as not read yet. A reader that fails keeps its last good read and the time of that read with a short
  reason (`Studio · Infinitary failed, last read 1h 0m ago`); one that never succeeded is left out with that reason.

### Incomplete totals

While one source is still indexing, unreadable, not read yet, or a connected machine is missing, the total of the
others is shown, but never silently: one status line in the warning colour names the first cause and how many more,
each value carries a plus (`6.1M+ tokens`), and pins show the plus too (`6.1M+`). When the
others add up to 0, the row shows `Unknown`, not `0`.

### Card text

- No scope line: with every source read and current, Today follows the divider. Otherwise one short status line names
  the first cause and `+N more` (`Laptop · a1: still being read +1 more`), amber when incomplete, with no tooltip.
- Every token tooltip is one short line: a value's hover is only its exact total (`6,123,456 tokens`, `At least …`
  when incomplete), a pin's hover row its period and number; Unknown values have none. What is and is not counted
  (VS Code, JetBrains and github.com chat keep no local record) is explained in the README, not in tooltips.
- When records exist only for another login, the muted line names whose records they are, so the person sees why
  this account shows none.
- `Unknown` instead of `0`: when no source on any machine has a record in Last 30 days for L (all `0` or none
  present) and L's report shows AI credits used (or premium requests used) this month, every row shows `Unknown`
  under the status line `1,234 AI credits used, no local record`.

### Pins

Token pins keep their ids (`tokens:today`, `tokens:7d`, `tokens:30d`) and their saved facts. `summaryHistory` and
`summaryWindows` take the per-login total instead of `cache.copilotTokens`, so a pin shows the same value as the card
under every machine, and existing pins keep working; the pin hover reads `Copilot` instead of `Copilot CLI`. A pin shows `---` whenever the
card shows Unknown for its period, never an older saved value, even 0.

## Risks

- `only-login` can be wrong if a1 or Infinitary were signed in to another GitHub account than the machine's only
  Copilot login; README states the basis, and a machine with several logins counts nothing from those tools.
- Reading other machines costs one extra `exec` per connected machine per collection; it follows the usage TTL.
