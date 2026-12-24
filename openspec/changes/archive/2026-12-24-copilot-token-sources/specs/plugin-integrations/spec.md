## MODIFIED Requirements

### Requirement: Copilot token periods
The Copilot Usage card SHALL show uncached input plus output tokens for Today, Last 7 days and Last 30 days, summed over every local tool that records Copilot calls (Copilot CLI, Infinitary, a1, pi) on this computer and every connected machine, for the card's login. Periods SHALL use the viewer's local calendar days and include today. Each row SHALL show a compact value with its unit, a pin and no bar. Unknown data SHALL NOT show as zero.

#### Scenario: Readable store with one login
- **WHEN** a machine's Copilot CLI usage store is readable, its config lists exactly one github.com login matching the card's account login or id without case, and no GitHub token or other GitHub host is set in the collector's environment
- **THEN** the card counts that store's calls as input without cache plus output, for example `6.1M tokens`
- **AND** calls under an environment token or by a since logged-out login also count

#### Scenario: Calls made on another machine
- **WHEN** the picker shows this computer and the account's Copilot calls were recorded by Infinitary on another connected computer
- **THEN** the card shows that computer's sums in Today, Last 7 days and Last 30 days
- **AND** each value's hover is one line with only the exact total, for example `6,123,456 tokens`

#### Scenario: Infinitary account attribution
- **WHEN** Infinitary's Copilot calls carry an account whose registry entry has no login, Infinitary has exactly one Copilot account and the machine has exactly one Copilot github.com login
- **THEN** those calls count for that login
- **AND** with several Infinitary Copilot accounts or several machine logins they count for no account

#### Scenario: Roll-up and events
- **WHEN** Infinitary keeps the same days both as events and as daily roll-ups
- **THEN** each day is counted once, from events, and roll-ups count only for days before the oldest retained event in the machine's time zone

#### Scenario: Offline or failed machine
- **WHEN** a connected machine's token reader fails or the machine goes offline after a read in the current period
- **THEN** its last good read stays in the total and the status line names the machine (and the failed tool) with the age of that read
- **AND** a connected machine without any read is named as not read yet

#### Scenario: Incomplete total
- **WHEN** one source is still indexing, unreadable or not read yet, or a connected machine has not been read
- **THEN** the other sources' total is shown with a plus, for example `6.1M+ tokens`, under one amber status line naming the first cause
- **AND** a row whose other sources add up to 0 shows `Unknown`, not `0`

#### Scenario: Slow or hanging machine
- **WHEN** one connected machine answers slowly or not at all
- **THEN** the quota cards and the other machines' token rows update as their reads arrive, each read having its own timeout

#### Scenario: Two windows collecting at once
- **WHEN** two Herdr windows read the same machine's token sources and the older read finishes last
- **THEN** the newer read is kept and the shown values never step back to the older read

#### Scenario: Quota report reused, held or failed
- **WHEN** the Copilot quota report is reused from this or another machine, held by a rate limit, rejected, expired, without a quota login, or missing
- **THEN** that run still reads the token sources of every connected machine and updates their token periods
- **AND** the token periods are kept apart from quota reports, so a reused report never carries tokens

#### Scenario: Store missing, unreadable or changed
- **WHEN** one source is locked, lacks the expected table, columns or fields, holds NULL, numeric or unparsable times, or the machine's Node has no built-in SQLite
- **THEN** that source is left out with a short reason in the status line, and the other sources still count
- **AND** a period shows `0` only when sources were read and hold no calls in that period

#### Scenario: Credits used but no local records
- **WHEN** no source on any machine has a call for the account in Last 30 days and the account's AI credits show use this month
- **THEN** every row shows `Unknown`, not `0`, and the status line says how many credits were used with no local record

#### Scenario: Calls without Copilot billing data
- **WHEN** the Copilot CLI store holds calls without Copilot billing data, for example made with the person's own provider keys
- **THEN** those calls are left out of every total

#### Scenario: Ambiguous account
- **WHEN** a machine's Copilot config lists more than one login, a non-github.com host or no login, or a GitHub token or a non-github.com `COPILOT_GH_HOST` or `GH_HOST` is set in the collector's environment
- **THEN** that machine's Copilot CLI, Infinitary without a registry login, a1 and pi calls count for no account
- **AND** when no source counts for the account, the card shows one muted line saying why, naming the login the records belong to when one is known

#### Scenario: Midnight rollover
- **WHEN** local midnight passes after a token period was read and no new read has succeeded yet
- **THEN** that period shows as unknown, not as the previous day's value
- **AND** the next successful read replaces it

#### Scenario: Bounded session reading
- **WHEN** a1 or pi keep thousands of session files, some large
- **THEN** files not modified in the longest period are not opened, unchanged files are served from a per-file cache of numbers keyed by size and modification time, and grown files are read from their last offset
- **AND** a run that exceeds its read budget answers indexing for that source instead of a partial number, and the next collection continues

#### Scenario: Private and unmodified store
- **WHEN** token periods are collected
- **THEN** only per-period sums, counts and an attributed login leave the collectors, never prompts, content, session identifiers, paths or request identifiers, and no secret file is opened
- **AND** no store's data is modified or copied; only SQLite's own read locks and WAL sidecar files are used

### Requirement: Pinned Copilot token periods
A pinned Copilot token period SHALL use the existing pin model and sidebar widget. It SHALL show only the Copilot icon and the account's compact total over machines, with no period text or percent sign, the same under every machine. Its hover row SHALL give the account, the period and the exact number on one line. Token pins SHALL coexist with percentage pins, keep last-known values within their period, show `---` whenever the card shows Unknown, and leave existing saved pins unchanged.

#### Scenario: Pin a period
- **WHEN** the person pins Last 7 days on the Copilot card
- **THEN** the sidebar shows the Copilot icon with `6.1M`, in the same style and order rules as pinned percentages, whichever machine the picker shows
- **AND** its hover row reads Copilot, the account, `Last 7 days` and the exact token count with digit grouping

#### Scenario: Mixed pins in a narrow sidebar
- **WHEN** token pins and Claude or Codex percentage pins are pinned together and the sidebar is narrow
- **THEN** every pin keeps its own value and the existing compact fallback applies unchanged
- **AND** a single token pin shows only its icon and value, with no period caption and no progress bar

#### Scenario: Existing pins and retention
- **WHEN** Herdr starts with saved percentage or token pins, or a refresh fails after a token pin showed a value in the same period
- **THEN** saved percentage and token pins resolve as before
- **AND** the token pin keeps its last known value while the card has token rows, and shows `---` if none was ever known or its period has rolled over

#### Scenario: Card shows Unknown
- **WHEN** a token pin has a saved value in its period, including 0, and the card shows `Unknown` for that period because credits show use, the read sources add up to 0 while one is left out, or no source was read since midnight
- **THEN** the pin shows `---`, the same state as the card, never the saved value

## ADDED Requirements

### Requirement: Short Copilot token status and hovers
The Copilot card SHALL show no line between the divider and its token rows when every source is read and current. Otherwise it SHALL show one short status line naming the first cause and how many more, amber when the total is incomplete, with no tooltip. Every Copilot token tooltip SHALL be one short line; an Unknown value SHALL have none.

#### Scenario: Complete total
- **WHEN** every source on every connected machine is read in the current period
- **THEN** Today follows the divider with the card's normal spacing, with no scope or status line
- **AND** hovering a value shows only its exact total, for example `6,123,456 tokens`, or `At least 6,123,456 tokens` when incomplete

#### Scenario: Several causes
- **WHEN** one source is still being indexed and a connected machine is offline
- **THEN** one amber line names the first cause and how many more, for example `Laptop · a1: still being read +1 more`
- **AND** hovering that line shows no tooltip

#### Scenario: Offline only
- **WHEN** a machine went offline after a read in the current period and every other source is read
- **THEN** one muted line names it with the age of its last read, for example `Studio offline, last read 2h ago`

#### Scenario: Failed reader
- **WHEN** a machine's token reader fails, times out or answers in a format this version cannot read
- **THEN** its last good read and the time of that read are kept with a short reason, and the line names the tool with that age
- **AND** a reader that never succeeded is left out with that reason, not as not read yet, and a later successful read replaces it
