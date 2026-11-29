# Spec Delta

## MODIFIED Requirements

### Requirement: Machine-scoped automatic reset selection
Settings Usage SHALL offer an Automatic reset toggle, off by default, whose enabled row itself expands the provider/account/type checkbox inventory. Selection SHALL remain machine-local and bound to exact account and reset scope; newly discovered types SHALL remain unchecked. The UI SHALL reuse existing components without extra explanatory messages, buttons or options.

#### Scenario: Initial and per-machine settings
- **WHEN** the person opens Usage settings on a machine without saved automatic-reset choices
- **THEN** Automatic reset is off and no reset type is selected
- **AND** switching machines shows only the destination machine's settings

#### Scenario: Provider and account inventory
- **WHEN** Automatic reset is on and Claude or Codex reports several accounts or several credits of one type
- **THEN** the area groups rows by provider and account and shows one checkbox per reported reset type, not one per credit
- **AND** a newly reported model reset is unchecked even if Full reset is selected
- **AND** unknown or unavailable inventory creates no guessed reset types or authority
- **AND** account labels are indented beneath their provider and checkboxes one further standard Settings nesting step beneath their account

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
- **THEN** its row has no disclosure chevron or inventory list
- **AND** no separate Resets header row is shown

#### Scenario: Enabled collapsed disclosure state
- **WHEN** Automatic reset is enabled and the person collapses its block
- **THEN** the Automatic reset row shows its switch followed by the standard trailing disclosure chevron and hides the inventory
- **AND** the current disclosure memory remains scoped to the page, field and selected machine as before
- **AND** no separate Resets header or divider between the row and inventory is shown

#### Scenario: Enabled expanded disclosure state
- **WHEN** Automatic reset is enabled and its disclosure is expanded
- **THEN** the nested provider/account/checkbox list appears directly below the Automatic reset row inside the same block, with no separating line
- **AND** the switch and standard trailing chevron remain beside each other on that row
- **AND** operating the switch does not accidentally operate the disclosure, nor does folding change authorization

#### Scenario: Accessible disclosure and checkboxes
- **WHEN** the person navigates Automatic reset with a keyboard or screen reader
- **THEN** the switch, disclosure and native checkboxes retain accessible names and independent operation
- **AND** keyboard activation can expand and collapse the block and its accessible disclosure state matches the visible state
- **AND** callbacks captured for another machine, disabled feature or obsolete inventory cannot change consent

#### Scenario: Disabled setting and portable preferences
- **WHEN** the toggle is off, Usage is disabled, or Check usage is off for the machine
- **THEN** no automatic reset is submitted and saved selections are preserved
- **AND** account-scoped automatic authorization and spend receipts are not exported as portable preferences
