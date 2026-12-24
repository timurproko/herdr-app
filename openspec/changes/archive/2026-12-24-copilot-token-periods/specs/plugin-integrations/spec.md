## ADDED Requirements

### Requirement: Copilot token periods
The Copilot Usage card SHALL show tokens for Today, Last 7 days and Last 30 days, labelled Copilot CLI and read on every collection from the collected machine's own Copilot CLI usage store, independently of the quota fetch. Periods SHALL use the viewer's local calendar days and include today. Each row SHALL show a compact value with its unit, a pin and no bar. Unknown data SHALL NOT show as zero.

#### Scenario: Readable store with one login
- **WHEN** the machine's Copilot CLI usage store is readable, its config lists exactly one github.com login matching the card's account login or id without case, and no GitHub token or other GitHub host is set in the collector's environment
- **THEN** the card shows Today, Last 7 days and Last 30 days as input plus output tokens, for example `6.1M tokens`, labelled Copilot CLI
- **AND** the hover text says that calls under an environment token or by a since logged-out login also count

#### Scenario: Quota report reused, held or failed
- **WHEN** the Copilot quota report is reused from this or another machine, held by a rate limit, rejected, expired, without a quota login, or missing
- **THEN** that run still reads the machine's own store and updates its token periods
- **AND** the token periods are kept apart from quota reports, so a reused report never carries another machine's tokens

#### Scenario: Store missing, unreadable or changed
- **WHEN** the store is absent, locked, lacks the expected table or columns, holds unparsable times, or the machine's Node has no built-in SQLite
- **THEN** the rows show that tokens are unavailable, with a reason naming the missing capability or file, and no number
- **AND** a period shows `0` only when the store was read and holds no calls in that period

#### Scenario: Calls without Copilot billing data
- **WHEN** the store holds calls without Copilot billing data, for example made with the person's own provider keys
- **THEN** those calls are left out of every total
- **AND** the hover text says how many calls were left out

#### Scenario: Ambiguous account
- **WHEN** the machine's Copilot config lists more than one login, a non-github.com host or no login, or a GitHub token or a non-github.com `COPILOT_GH_HOST` or `GH_HOST` is set in the collector's environment
- **THEN** no token number is shown under any account
- **AND** the card shows one muted line saying why the calls cannot be tied to the account

#### Scenario: Midnight rollover
- **WHEN** local midnight passes after a token period was read and no new read has succeeded yet
- **THEN** that period shows as unknown, not as the previous day's value
- **AND** the next successful read replaces it

#### Scenario: Private and unmodified store
- **WHEN** token periods are collected
- **THEN** only per-period sums leave the collector, never prompts, session identifiers, paths or request identifiers
- **AND** the store's data is never modified or copied; only SQLite's own read locks and WAL sidecar files are used

### Requirement: Pinned Copilot token periods
A pinned Copilot token period SHALL use the existing pin model and sidebar widget. It SHALL show only the Copilot icon and compact value, with no period text or percent sign. Its tooltip SHALL give the account, the period and the exact number. Token pins SHALL coexist with percentage pins, keep last-known values within their period, and leave existing saved pins unchanged.

#### Scenario: Pin a period
- **WHEN** the person pins Last 7 days on the Copilot card
- **THEN** the sidebar shows the Copilot icon with `6.1M`, in the same style and order rules as pinned percentages
- **AND** its hover row reads Copilot CLI, the account, `Last 7 days` and the exact token count with digit grouping

#### Scenario: Mixed pins in a narrow sidebar
- **WHEN** token pins and Claude or Codex percentage pins are pinned together and the sidebar is narrow
- **THEN** every pin keeps its own value and the existing compact fallback applies unchanged
- **AND** a single token pin shows only its icon and value, with no period caption and no progress bar

#### Scenario: Existing pins and retention
- **WHEN** Herdr starts with saved percentage pins, or a refresh fails after a token pin showed a value in the same period
- **THEN** saved percentage pins resolve as before
- **AND** the token pin keeps its last known value, and shows `---` only if none was ever known or its period has rolled over
