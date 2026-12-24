# Copilot tokens from every local tool, summed per account

## Why

Usage > Copilot shows `0 tokens` for Today, Last 7 days and Last 30 days while the person uses Copilot all day. The
card reads only the Copilot CLI store of the machine shown, and nobody has used the Copilot CLI for weeks: the zero is
literally true and useless. The calls come from Infinitary on the connected machine pc2, and earlier from a1. Another
Copilot reader (Infinitary itself) shows 2.8M / 7.7M / 7.7M for the same account at the same minutes.

## Measured (read-only, sums only, 2026-12-24 15:31 UTC, both machines UTC+1)

Uncached input plus output, in millions of tokens:

| Machine | Source | Last record | Today | Last 7 days | Last 30 days |
| --- | --- | --- | --- | --- | --- |
| This computer | Copilot CLI | 2026-11-07 | 0 | 0 | 0 |
| This computer | Infinitary | none for Copilot | 0 | 0 | 0 |
| This computer | a1 (927 recent of 8,902 files, 3.1 GB) | 2026-11-20 | 0 | 0 | 0 |
| This computer | pi (1 recent of 63 files) | older | 0 | 0 | 0 |
| pc2 | Copilot CLI | 2026-11-06 | 0 | 0 | 0 |
| pc2 | Infinitary (5,187 calls, 1 account) | now | 2.84 | 7.81 | 7.81 |
| pc2 | a1 (629 recent of 4,423 files, 1.1 GB) | older | 0 | 0 | 0 |
| pc2 | pi | older | 0 | 0 | 0 |
| **Account total** | | | **2.84** | **7.81** | **7.81** |

pc2's Infinitary split for Last 7 days: input 2.80M, output 5.01M, cache read 694.4M, cache write 20.2M. The totals
match the wanted picture (2.8M / 7.7M / 7.7M; the small gap is the minutes between the two reads).

Findings that shape the plan:

- **One token definition.** Infinitary and a1/pi record input without cache. The Copilot CLI records input with cache
  included: over its whole store on pc2, input 13.04M is cache read 12.32M plus cache write 0.72M plus almost nothing.
  The card today adds that inclusive input, so a CLI number is about 100 times another tool's for the same work. All
  sources will count uncached input plus output; the CLI's input is reduced by its cache read and write.
- **Infinitary keeps two tables.** `usage_events` (epoch ms `at`, `account_id`) and a daily roll-up `usage_days`
  (no account). On pc2 both hold the same three days: `usage_days_state.through` is an event id (35,414 of 35,834),
  not a time, and events since 2026-12-18 are all still there. Adding both would double the number.
- **Attribution.** Infinitary's `account_id` matches its `accounts/registry.json` entry for `github-copilot`, but
  that entry has no `login` (its Claude entries have one), and its only other file is the secret `auth.json`, which
  is not read. pc2 has exactly one Infinitary Copilot account and exactly one Copilot github.com login.
- **No overlap seen.** a1 session folders of temporary engine copies hold no Copilot calls; pc2's a1 has none in the
  window while Infinitary has 5,187. A Copilot CLI started inside a1 is recorded by the CLI store only.

## What changes

- Three separate read-only readers on each machine: Copilot CLI (existing, fixed), Infinitary, a1 and pi. Each returns
  per-period sums with its own attribution, or a reason and no number.
- Token usage belongs to the account: every collection also reads the token sources of the other connected machines,
  and the card sums every machine's sources attributed to the card's login.
- The line `Copilot CLI on this computer` becomes a true short line, the hover gives the split per machine and tool,
  and Unknown replaces a misleading 0 when credits show use but no local tool has any record.
- Backlog `herdr-copilot-token-followups`: NULL or numeric CLI times give Unknown, not 0, and the unattributed line
  names whose records they are.

## Out of scope

VS Code, JetBrains and github.com Copilot chat keep no local token records and stay uncounted. Quota reading, the
machine picker and the per-machine quota cache are unchanged.
