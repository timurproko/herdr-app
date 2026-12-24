# Proposal

## Why

The person wants to see how many Copilot tokens they used today, in the last 7 days and in the last 30 days, and to pin
any of those periods to the sidebar usage widget next to the Claude and Codex percentages. Today the Copilot card shows
only the monthly quota, the AI credits row and the premium request breakdown. None of these is a token count.

## Data source

The data question is settled before any code. These are the findings, read on this machine without reading prompts,
credentials or session content:

- **Copilot CLI keeps a local record of every model call.** `<COPILOT_HOME or ~/.copilot>/session-store.db` (SQLite)
  has a table `assistant_usage_events`. Each row has `created_at` (UTC ISO time), `input_tokens`, `output_tokens`,
  `cache_read_tokens`, `cache_write_tokens` and `reasoning_tokens`. Every session's
  `session-state/<id>/events.jsonl` has the same facts as `session.usage_record` events. The store keeps rows after
  the CLI deletes a session's events file, so the database is the source and events files are not read.
- **What the number covers.** `input_tokens` already includes cached reads and writes, and `output_tokens` already
  includes reasoning, for every recorded row. The shown total is therefore `input_tokens + output_tokens`. The tooltip
  splits it into uncached input, cache read, cache write and output. Only calls made through the Copilot CLI runtime
  are counted: the `copilot` command and the apps that drive it through its SDK or ACP. These calls are
  counted only on the machine that holds that store. VS Code Copilot Chat, other IDEs and github.com are **not**
  counted: VS Code's own `github.copilot-chat/session-store.db` has no usage table, and no GitHub API returns tokens.
- **Accounts.** Usage rows carry no GitHub login. `config.json` lists `loggedInUsers` and `lastLoggedInUser`. The
  numbers are tied to an account only when that machine's config lists exactly one logged-in github.com user who is
  the card's account, and no GitHub token (`COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, `GITHUB_TOKEN`) is set in the
  collector's environment. Such a token may belong to another account. With several logins, an enterprise host, no
  login or an environment token, no token number is shown under any account; one muted line says why. The tooltip
  states plainly the cases the collector cannot see: calls under a token set only in another shell, and calls by a
  login that has since logged out, also count in the total.
- **Completeness.** On the inspected machine, usage rows exist for only some of the session folders. The others show
  no recorded model calls. I could not prove that every client writes the store. The card therefore labels the
  numbers "Copilot CLI" on that computer, never "all Copilot usage".
- **What else exists.** GitHub's billing usage API (`/users/{login}/settings/billing/premium_request/usage` with
  `year`, `month` and `day`) gives premium requests or AI credits per day. It covers every client and is tied to the
  account, but it counts requests or credits, not tokens. This plan does not substitute it. If the person prefers
  credits per period over tokens limited to the CLI, that is a separate decision.

## What Changes

- Every bridge run reads that machine's own Copilot CLI usage store with one bounded read and returns three token periods
  (Today, Last 7 days, Last 30 days) as a machine fact. It is kept apart from the quota reports, so it is read even
  when a quota report is reused, held, failed or missing. It never modifies the store's data.
- Each period keeps its start, so after local midnight a value from the previous day shows as unknown, not stale.
- The Copilot card shows those three rows, each with a compact value and unit ("6.1M tokens"). Each row has the same
  pin control as the quota rows, and no progress bar.
- The sidebar widget shows a pinned period as the Copilot icon plus the compact value ("6.1M"). Its tooltip gives the
  account, the period and the exact number. Token pins work alongside percentage pins and in narrow sidebars.
- The existing pin model carries the new pins: `togglePin`, `windowKey(entry.id, 'tokens:7d')`, `summaryHistory` and
  `summaryWindows` learn a token value. Existing saved pins keep working unchanged.
- The Copilot AI credits row and its reset line stay. They count billed credits for the month across all clients, a
  different fact from CLI tokens per period, so they do not duplicate the new rows.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Copilot token periods on the Usage card and as sidebar pins.

## Impact

`src/plugins/usage/mod/bridge.cjs`, `src/plugins/usage/model.js`, `src/plugins/usage/store.js`,
`src/plugins/usage/mod/main.js`, the Usage regressions, README and `docs/PLUGIN-UI.md`. This builds on PR 199's
account tabs and single Copilot card. Implementation starts after PR 199 merges. The change adds no host APIs, no new
credential access and no network requests. It adds one local read-only file read per collection on the machine being
collected.
