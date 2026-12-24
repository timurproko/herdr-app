# Copilot tokens from every local tool, summed per account

## Why

Usage > Copilot shows `0 tokens` for Today, Last 7 days and Last 30 days while the person uses Copilot all day. The
card reads only the Copilot CLI store of the machine shown, and the Copilot CLI has not been used for weeks: the zero
is literally true and useless. The calls come from Infinitary on another connected computer, and earlier from a1.
Infinitary's own usage view shows clearly non-zero numbers for the same account at the same minutes.

## Findings (read-only, sums only, on this computer and another connected computer)

Summing uncached input plus output per local-time period over every source gives exactly the reference app's
picture; every source other than Infinitary on the other computer is 0 in all three periods.

- **One token definition.** Infinitary and a1/pi record input without cache. The Copilot CLI records input with cache
  included: over its whole store, input is almost exactly cache read plus cache write. The card today adds that
  inclusive input, so a CLI number is far larger than another tool's for the same work. All sources will count
  uncached input plus output; the CLI's input is reduced by its cache read and write.
- **Infinitary keeps two tables.** `usage_events` (epoch ms `at`, `account_id`) and a daily roll-up `usage_days`
  (no account). Both currently hold the same days: `usage_days_state.through` is an event id, not a time, and no
  event has been pruned yet. Adding both would double the number.
- **Attribution.** Infinitary's `account_id` matches its `accounts/registry.json` entry for `github-copilot`, but
  that entry has no `login` (its Claude entries have one), and its only other file is the secret `auth.json`, which
  is not read. The computer with the calls has exactly one Infinitary Copilot account and exactly one Copilot
  github.com login.
- **No overlap seen.** a1 session folders of temporary engine copies hold no Copilot calls, and a1 holds no Copilot
  calls in the window where Infinitary has many. A Copilot CLI started inside a1 is recorded by the CLI store only.

## What changes

- Three separate read-only readers on each machine: Copilot CLI (existing, fixed), Infinitary, a1 and pi. Each returns
  per-period sums with its own attribution, or a reason and no number.
- Token usage belongs to the account: every collection also reads the token sources of the other connected machines,
  and the card sums every machine's sources attributed to the card's login.
- The line `Copilot CLI on this computer` goes: complete rows follow the divider directly, and one short status line
  appears only when the total is incomplete, aged or Unknown; every token tooltip is one short line. Unknown replaces a misleading 0 when credits show use but no local tool has any record.
- Backlog `herdr-copilot-token-followups`: NULL or numeric CLI times give Unknown, not 0, and the unattributed line
  names whose records they are.

## Out of scope

VS Code, JetBrains and github.com Copilot chat keep no local token records and stay uncounted. Quota reading, the
machine picker and the per-machine quota cache are unchanged.
