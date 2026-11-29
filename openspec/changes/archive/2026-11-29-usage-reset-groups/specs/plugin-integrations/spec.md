# Spec Delta

## MODIFIED Requirements

### Requirement: Machine-scoped automatic reset selection
Settings Usage SHALL offer an ordinary Automatic reset toggle row, off by default, with no chevron or tinted rounded panel. Its switch alone SHALL show or hide separate standard Plugins-style provider groups below it. Selection SHALL remain machine-local and bound to exact account and reset scope; newly discovered types SHALL remain unchecked. The UI SHALL reuse existing components without extra explanatory messages, buttons or options.

#### Scenario: Initial and per-machine settings
- **WHEN** the person opens Usage settings on a machine without saved automatic-reset choices
- **THEN** Automatic reset is off and no reset type is selected
- **AND** switching machines shows only the destination machine's settings

#### Scenario: Provider and account inventory
- **WHEN** Automatic reset is on and Claude or Codex reports several accounts or several credits of one type
- **THEN** Claude and Codex each have a standard collapsible group with a title, right-side selected-type summary and trailing chevron
- **AND** each account uses a normal row with its email at the same left edge as the group's other row titles and its native reset checkboxes stacked in that row's right-hand control area
- **AND** each reported reset type has one checkbox per account, not one per credit
- **AND** a newly reported model reset is unchecked even if Full reset is selected
- **AND** unknown or unavailable inventory creates no guessed reset types or authority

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
- **AND** the layout reuses shared Settings rows, spacing, summary and trailing-column geometry without new alignment values
- **AND** operating the switch does not accidentally operate a provider disclosure, nor does folding change authorization

#### Scenario: Selected-type summary
- **WHEN** a provider header is displayed
- **THEN** its existing right-side summary slot shows N selected, counting distinct currently displayed checked reset types across its accounts
- **AND** duplicate grants and saved selections absent from current inventory do not inflate that count
- **AND** the summary adds no spending, balance, eligibility or timing information

#### Scenario: Provider without accounts
- **WHEN** Automatic reset is on but a provider has no accounts with reported reset choices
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
- **AND** account-scoped automatic authorization and spend receipts are not exported as portable preferences
