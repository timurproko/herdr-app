## ADDED Requirements

### Requirement: Copilot token periods
The Copilot Usage card SHALL show tokens for Today, Last 7 days and Last 30 days, read only from the collected machine's Copilot CLI usage store. Periods SHALL use the viewer's local calendar days and include today. Each row SHALL show a compact value with its unit, a pin and no progress bar. Unknown data SHALL NOT show as zero.

#### Scenario: Readable store with one login
- **WHEN** the machine's Copilot CLI usage store is readable and its config lists exactly one github.com login matching the card's account
- **THEN** the card shows Today, Last 7 days and Last 30 days as input plus output tokens, for example `6.1M tokens`
- **AND** a caption says the numbers cover Copilot CLI on that computer

#### Scenario: Store missing, unreadable or changed
- **WHEN** the store is absent, locked, lacks the expected table or columns, or the machine's Node cannot open it
- **THEN** the rows show that tokens are unavailable, with the reason, and no number
- **AND** a period shows `0` only when the store was read and holds no calls in that period

#### Scenario: Several logins or none
- **WHEN** the machine's Copilot config lists more than one login, a non-github.com host, or no login
- **THEN** no token number is shown under any account
- **AND** the card shows one muted line saying the CLI does not record which login made each call

#### Scenario: Remote machine
- **WHEN** usage is collected for a remote machine, or another machine's fresh report is reused for the same account
- **THEN** token periods come only from the collected machine's own store
- **AND** a reused report from another machine carries no token periods

#### Scenario: Private facts
- **WHEN** token periods are collected
- **THEN** only per-period sums leave the collector, never prompts, session identifiers, paths or request identifiers
- **AND** the store is opened read-only and never written, copied or locked

### Requirement: Pinned Copilot token periods
A pinned Copilot token period SHALL use the existing pin model and sidebar widget. It SHALL show the Copilot icon and compact value without a percent sign. Its tooltip SHALL give the account, the period and the exact number. Token pins SHALL coexist with percentage pins, keep last-known values like them, and leave existing saved pins unchanged.

#### Scenario: Pin a period
- **WHEN** the person pins Last 7 days on the Copilot card
- **THEN** the sidebar shows the Copilot icon with `6.1M`, in the same style and order rules as pinned percentages
- **AND** its hover row reads the account, `Last 7 days` and the exact token count with digit grouping

#### Scenario: Mixed pins in a narrow sidebar
- **WHEN** token pins and Claude or Codex percentage pins are pinned together and the sidebar is narrow
- **THEN** every pin keeps its own value and the existing compact fallback applies unchanged
- **AND** a single token pin shows its value and period caption without a progress bar

#### Scenario: Existing pins and retention
- **WHEN** Herdr starts with saved percentage pins, or a refresh fails after a token pin showed a value
- **THEN** saved percentage pins resolve as before
- **AND** the token pin keeps its last known value, and shows `---` only if none was ever known
