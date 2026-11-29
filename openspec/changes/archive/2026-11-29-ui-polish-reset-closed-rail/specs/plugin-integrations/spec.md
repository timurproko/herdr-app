# Spec Delta

## ADDED Requirements

### Requirement: Warm Git recovery remains live
A shown eligible Git panel SHALL retain last-good rows through transient failure and recover without another user event when healthy reads resume. An outage notice claiming Retrying SHALL correspond to an eligible scheduled retry or an in-flight read. A timed-out or abandoned read SHALL NOT indefinitely prevent replacement dispatch or publication.

#### Scenario: Warm timeout followed by healthy GitHub
- **WHEN** a shown ordinary or coordinator panel has loaded rows, a subsequent read times out, and GitHub then returns a successful fresh response
- **THEN** automatic retry dispatches and publishes the updated PR facts without clearing known rows during the wait
- **AND** the successful replacement clears its applicable outage notice without clearing an unrelated failing scope

#### Scenario: Abandoned warm task
- **WHEN** a shown panel's reading task ends without settling its JavaScript promise or cleanup
- **THEN** its obsolete logical ownership cannot indefinitely block a scheduled or explicitly requested replacement
- **AND** a late obsolete reply cannot overwrite the fresh replacement or prematurely release a native execution reservation

#### Scenario: Prolonged retry notice
- **WHEN** the panel shows GitHub is not responding. Retrying.
- **THEN** the applicable eligible demand has a scheduled retry or a read in flight rather than an idle latched notice
- **AND** hidden, disabled, superseded and folded demand still follows existing authority and admission guards

### Requirement: Git outage retains visible manual recovery
For a shown eligible repository context, Git's header Refresh SHALL remain visible through transient failures, retry waits and active reads, and usable except during its short manual feedback window. Activation SHALL demand a real fresh read through existing shared admission, with at most one latest replacement for busy demand, rather than merely repainting stale cached content.

#### Scenario: Refresh during outage
- **WHEN** the shown ordinary or coordinator list retains rows and a retry notice, including without header hover
- **THEN** header Refresh is visibly present and pointer or keyboard activation outside its manual feedback window forces an eligible fresh read
- **AND** repeated busy activations do not create a per-click queue or permit obsolete publication

### Requirement: Completed pull requests have no fallback agent robot
Closed and merged PR rows SHALL NOT show a title-line fallback agent robot, its interaction target or reserved title slot, even if a linked agent remains live. Open and draft PRs SHALL retain existing robot eligibility and guarded navigation. This rule SHALL apply to ordinary, pinned, coordinator and transition-row rendering without changing stage controls.

#### Scenario: Linked agent remains open after completion
- **WHEN** a closed or merged PR still has an otherwise valid related live agent
- **THEN** its row has no fallback robot, robot tooltip, focus target or title reservation
- **AND** the corresponding open or draft fixture retains its existing eligible fallback robot

### Requirement: Git read notices remain pinned below the list
Ordinary and coordinator Git SHALL place applicable plain read-status and actionable notices in a non-overlapping footer pinned below the independently scrolling list. With no applicable notice, the footer SHALL reserve no space. Existing notice scope, wording and recovery semantics SHALL remain; empty text and cold Loading SHALL retain their body positions.

#### Scenario: Short list with an outage notice
- **WHEN** a Git panel has a few PR rows and an applicable retry, sign-in, missing-CLI, access or interrupted-read notice
- **THEN** the notice sits at the panel's bottom content edge rather than immediately after its last row
- **AND** no duplicate notice remains in the list body and no empty repository header is introduced

#### Scenario: Long independently scrolling list
- **WHEN** a Git panel has more rows than fit and an applicable read notice
- **THEN** the rows scroll in the viewport above the notice while the footer remains visible and stationary
- **AND** footer text can wrap without overlapping rows or header tools at 100% and 130% zoom

#### Scenario: Notice recovery and scope
- **WHEN** a successful read clears its last applicable notice, or the notice no longer applies to the current context
- **THEN** its footer content disappears and, if no notices remain, all reserved footer height is reclaimed by the list
- **AND** unrelated still-applicable failures remain truthful and recovery removes no sibling failure

## MODIFIED Requirements

### Requirement: Git refresh remains usable during work
Git Refresh SHALL remain enabled at normal contrast during background reads. Manual activation SHALL demand real fresh reads with at most one latest replacement and reuse the shared Usage Refresh rotation, disabled treatment and short feedback timer. The timer SHALL restore clickability even if the read is abandoned. Shared execution admission and authority guards SHALL remain; other panels SHALL remain unchanged.

#### Scenario: Repeated activation during a held read
- **WHEN** the person activates Refresh during a background ordinary or coordinator read, then repeats activation
- **THEN** the first accepted activation requests genuinely fresh replacement demand, and the shared manual feedback interval rejects repeated pointer and keyboard activation
- **AND** after that short interval a new activation is possible even if the old read has not settled, with no per-click request queue or duplicate concurrent reads
- **AND** obsolete results cannot overwrite the latest demand and last-good content remains visible

#### Scenario: Automatic refresh is interruptible
- **WHEN** background or automatic work is active without current manual feedback
- **THEN** header Refresh remains enabled at normal contrast without icon rotation
- **AND** activating it starts the shared manual feedback and fresh-read demand rather than merely repainting cached content

#### Scenario: Manual feedback and bounded re-enabling
- **WHEN** a manual header Refresh is accepted
- **THEN** its icon rotates and is briefly disabled using the same shared component and 600 ms feedback timing as Usage, including for quick success or failure
- **AND** read completion and failures are processed immediately rather than delayed for visual feedback
- **AND** the timer independently releases the manual feedback lock if the read is still pending or abandoned, and retired context callbacks cannot affect a newer feedback scope

### Requirement: Header-position Git body feedback
Ordinary and coordinator Git SHALL place list-replacing empty and non-read informational text at the first repository header text's left edge and vertical position, with the same single-line row height at the current zoom. Applicable read failures and status notices SHALL use the pinned notice footer instead. Shared feedback in other panels SHALL remain unchanged.

#### Scenario: Empty tab replaces a repository list
- **WHEN** Open or Closed has no qualifying PRs and its empty text replaces the first repository header
- **THEN** the message text has the same x and y position and single-line row height as the header text at 100% and 130% zoom
- **AND** switching tabs or receiving content does not add a feedback-specific offset

#### Scenario: Error or information replaces the list
- **WHEN** a Git panel has an actionable read failure or plain read-status notice, with or without loaded rows
- **THEN** that notice appears in the pinned footer rather than replacing a body header or following the final row
- **AND** long errors remain readable without overlapping rows or hiding actions
- **AND** non-repository explanations and other non-read informational body messages retain the first header-position anchor

#### Scenario: Existing loading presentation
- **WHEN** unresolved cold data shows pulsing Loading or a warm list refreshes
- **THEN** the existing cold dot/text placement and lack of repository headers remain unchanged, and warm work retains its list with only the stationary under-header breathing line
- **AND** no global change moves Files or another panel's messages

### Requirement: Machine-scoped automatic reset selection
Settings Usage SHALL offer an ordinary Automatic reset toggle row, off by default, with no chevron or tinted rounded panel. Its switch alone SHALL show or hide separate standard Plugins-style provider groups below it. Selection SHALL remain machine-local and bound to exact account and reset scope; newly discovered types SHALL remain unchecked. The UI SHALL reuse existing components without extra explanatory messages, buttons or options.

#### Scenario: Initial and per-machine settings
- **WHEN** the person opens Usage settings on a machine without saved automatic-reset choices
- **THEN** Automatic reset is off and no reset type is selected
- **AND** switching machines shows only the destination machine's settings

#### Scenario: Provider and account inventory
- **WHEN** Automatic reset is on and Claude or Codex reports several accounts or several credits of one type
- **THEN** Claude and Codex each have a standard collapsible group with a title, right-side selected-type summary and trailing chevron
- **AND** each account's email appears on its own top-aligned line at the group's left content edge, with its native reset checkboxes directly beneath, indented one step and left-aligned checkbox then label
- **AND** spacing between accounts is greater than spacing within an account; no account label or checkbox stack is right-aligned or vertically centred against the other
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
- **AND** the layout reuses shared Settings spacing and provider summary and trailing-column geometry while keeping each account's children beneath its email
- **AND** operating the switch does not accidentally operate a provider disclosure, nor does folding change authorization

#### Scenario: Complete setting separators
- **WHEN** Automatic reset is enabled with collapsed or expanded provider groups
- **THEN** the switch and both provider groups read as one setting between the normal Settings dividers, with the lower divider after Codex and before Percentages
- **AND** there is no setting divider separating the switch from Claude and the off state retains an ordinary switch-row divider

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
