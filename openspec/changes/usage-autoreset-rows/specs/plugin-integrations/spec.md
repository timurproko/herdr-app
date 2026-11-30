# Spec Delta

## MODIFIED Requirements

### Requirement: Machine-scoped automatic reset selection
Settings Usage SHALL offer an ordinary Automatic reset toggle row, off by default, with no chevron or tinted rounded panel. Its switch alone SHALL show or hide separate standard Plugins-style provider groups below it. Selection SHALL remain machine-local and bound to exact account and reset scope; newly discovered types SHALL remain unchecked. Known account/reset-type rows SHALL remain listed regardless of current reset availability, preserving saved consent. Each type SHALL show its known current automatic-reset availability as plain muted N available text aligned with the provider header's selected summary column; unknown counts SHALL be omitted. The UI SHALL reuse existing components without extra explanatory messages, buttons or options.

#### Scenario: Initial and per-machine settings
- **WHEN** the person opens Usage settings on a machine without saved automatic-reset choices
- **THEN** Automatic reset is off and no reset type is selected
- **AND** switching machines shows only the destination machine's settings

#### Scenario: Provider and account inventory
- **WHEN** Automatic reset is on and Claude or Codex reports several accounts or several credits of one type
- **THEN** Claude and Codex each have a standard collapsible group with a title, right-side selected-type summary and trailing chevron
- **AND** each account's email appears on its own top-aligned line at the group's left content edge, with its native reset checkboxes directly beneath, indented one step and left-aligned checkbox then label
- **AND** spacing between accounts is greater than spacing within an account; no account label or checkbox stack is right-aligned or vertically centred against the other
- **AND** each known reset type has one checkbox per account, not one per credit
- **AND** a newly reported model reset is unchecked even if Full reset is selected
- **AND** unknown or unavailable inventory creates no guessed reset types or authority, but cannot erase already-known choices

#### Scenario: Readable reset names
- **WHEN** reset inventory includes known or unfamiliar reset types
- **THEN** the Usage dialog and Usage settings display identical readable type names from a shared presentation policy
- **AND** the Claude reset whose provider field is seven_day_overage_included is displayed as Fable reset, matching the verified Fable weekly limit, while Full reset remains Full reset
- **AND** unfamiliar type names replace underscores with spaces and use sentence case rather than exposing raw identifiers
- **AND** presentation changes do not change consent identity, applicability or eligibility

#### Scenario: Existing selections survive naming corrections
- **WHEN** a saved selected reset type receives a corrected readable display name
- **THEN** its existing machine-local selection remains selected under the same account and semantic reset identity
- **AND** reset coverage, spending eligibility, timing and unknown-type authority remain unchanged

#### Scenario: Off disclosure state
- **WHEN** Automatic reset is off
- **THEN** only its ordinary Settings row and switch are shown, without a chevron, tinted rounded panel or provider details
- **AND** no separate Resets header row is shown
- **AND** hiding the details preserves account consent and each provider's remembered fold

#### Scenario: Enabled collapsed disclosure state
- **WHEN** Automatic reset is enabled and the person collapses a provider group
- **THEN** the Automatic reset row remains ordinary with only its switch and the provider header keeps its summary and standard chevron while hiding its account rows
- **AND** folding one provider does not fold the other, disable Automatic reset or change consent
- **AND** fold memory is scoped to page, field, selected machine and provider within the Settings view
- **AND** the groups initially use the standard collapsed default and re-enabling restores remembered folds rather than forcing them open

#### Scenario: Enabled expanded disclosure state
- **WHEN** Automatic reset is enabled and a provider group is expanded
- **THEN** that provider's account rows appear inside the same standard panel as its header, below the ordinary Automatic reset row
- **AND** the layout reuses shared Settings spacing and provider summary and trailing-column geometry while keeping each account's children beneath its email
- **AND** operating the switch does not accidentally operate a provider disclosure, nor does folding change authorization

#### Scenario: Complete setting separators
- **WHEN** Automatic reset is enabled with collapsed or expanded provider groups
- **THEN** the switch and both provider groups read as one setting between the normal Settings dividers, with the lower divider after Codex and before Percentages
- **AND** there is no setting divider separating the switch from Claude and the off state retains an ordinary switch-row divider

#### Scenario: Selected-type summary
- **WHEN** a provider header is displayed
- **THEN** its existing right-side summary slot shows N selected, counting distinct checked reset types across its stable known accounts regardless of zero or unknown availability
- **AND** duplicate grants and malformed or unrecognized saved identities do not inflate that count
- **AND** the header summary adds no spending, balance, eligibility or timing information

#### Scenario: Provider without accounts
- **WHEN** Automatic reset is on but a provider has no known accounts or supported reset choices
- **THEN** its standard group header remains with 0 selected and an independently operable chevron
- **AND** expansion shows no fabricated account or checkbox rows and no additional explanatory copy
- **AND** another provider's valid accounts remain usable

#### Scenario: Accessible disclosure and checkboxes
- **WHEN** the person navigates Automatic reset with a keyboard or screen reader
- **THEN** the switch, provider disclosures and native checkboxes retain accessible names and independent operation
- **AND** Enter or Space operates the focused switch or provider group and each group's accessible disclosure state matches its visible state
- **AND** checkboxes identify their account and reset type unambiguously
- **AND** callbacks captured for another machine, disabled feature, off toggle or obsolete inventory cannot change consent or disclosure memory

#### Scenario: Disabled setting and portable preferences
- **WHEN** the toggle is off, Usage is disabled, or Check usage is off for the machine
- **THEN** no automatic reset is submitted and saved selections are preserved
- **AND** account-scoped automatic authorization, private inventory and spend receipts are not exported as portable preferences

#### Scenario: Exhausted types remain selectable
- **WHEN** a known account's last reset of a type is consumed or a successful provider read establishes no available resets
- **THEN** the account and all its known reset-type rows remain listed with their previous checked or unchecked values
- **AND** the exhausted type displays 0 available without an error, message or disabled checkbox
- **AND** saved selections survive group folding, toggle cycling, view recreation and app restart

#### Scenario: Known and unknown count text
- **WHEN** current provider facts establish one or several automatically usable credits of a known type
- **THEN** its row shows 1 available or the corresponding N available total once per type rather than per grant
- **AND** the text uses the same muted style and right-hand column as N selected without moving the header chevron
- **AND** unknown, failed or stale availability shows no count rather than a guessed zero or retained positive number

#### Scenario: Empty coverage is not hidden or spendable
- **WHEN** a known reset type has no proven automatic-reset coverage
- **THEN** its row remains visible and selectable with 0 available for automation
- **AND** neither its name nor saved selection creates coverage or permission to submit a reset

### Requirement: Visible authoritative automatic reset completion
A confirmed automatic reset SHALL use the existing success-notification pattern to identify the machine, provider, account and reset type once. A successful authoritative follow-up read after either an automatic or manual reset SHALL update every Usage consumer for that exact account from the same fresh facts, including the pinned sidebar, an open or subsequently opened Usage dialog and Settings automatic-reset availability. It SHALL require neither manual Refresh nor invented refilled values. Manual reset success SHALL remain silent. Obsolete completions SHALL NOT publish another target's values or start disabled follow-ups.

#### Scenario: Successful automatic reset
- **WHEN** an automatic Claude or Codex reset is confirmed for a captured machine and account
- **THEN** one success toast identifies that automatic spend without adding a Settings or dialog message, button or option
- **AND** a successful follow-up read updates that account's dialog quotas, reset inventory, Settings availability and existing pinned sidebar immediately, preserving pins, inspected account and unrelated reports

#### Scenario: Follow-up failure
- **WHEN** a confirmed reset's follow-up read fails or becomes obsolete
- **THEN** the app does not invent refilled quotas or retry spending
- **AND** existing failure and last-known-value treatment remains, current availability is unknown and any notification asserts only the confirmed spend rather than successful quota refresh

#### Scenario: Reset while dialog is closed
- **WHEN** either a manual or automatic reset completes its authoritative follow-up while a Usage dialog is absent or closed
- **THEN** opening the dialog afterwards shows the same fresh account quotas as the footer and matching fresh Settings availability without pressing Refresh
- **AND** no pre-reset cached account snapshot is restored by opening the dialog

#### Scenario: Reset while dialog is open
- **WHEN** either a manual or automatic reset completes its authoritative follow-up with the same account shown in an open dialog
- **THEN** that dialog, footer and Settings availability update from the same successful reading without reopening or pressing Refresh
- **AND** there are no separate consumer reads or optimistic full-quota values

#### Scenario: Known account copies and delayed pre-reset reads
- **WHEN** a reset account also has an older cached display on another machine or a pre-reset reading arrives after the successful follow-up
- **THEN** no Usage consumer regresses to that account's older pre-reset facts
- **AND** display reconciliation preserves unrelated reports and never grants another machine authority to spend from borrowed facts

## ADDED Requirements

### Requirement: Zero-availability automatic resets remain dormant
A selected reset type with zero known availability SHALL remain selected and SHALL NOT cause a reset submission or new informational message. A later successful current target-machine reading that establishes eligible available resets SHALL resume normal automatic evaluation without requiring the person to reselect that type. All existing scope, depletion, freshness and at-most-once admission requirements SHALL still apply.

#### Scenario: Zero credits and later replenishment
- **WHEN** a selected type has zero available resets while a covered quota is depleted
- **THEN** no reset attempt is made and consent remains unchanged
- **AND** a later authoritative positive availability read can trigger that same selection when all existing automatic-reset guards permit it

#### Scenario: Inventory memory is not action evidence
- **WHEN** a known type is retained from earlier inventory or saved consent while current availability is unknown
- **THEN** the row remains listed without count text
- **AND** retained inventory and selection alone cannot authorize an automatic reset
