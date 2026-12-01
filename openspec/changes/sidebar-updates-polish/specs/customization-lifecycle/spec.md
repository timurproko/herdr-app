## MODIFIED Requirements

### Requirement: Single Custom customization update row
Custom Settings Updates SHALL retain native rows and add one herdr-custom row with a short verified installed revision when known, short status and one action slot. Unknown revision SHALL show only herdr-custom. The slot SHALL retain native-matching Check now, Update, Retry update, Recover update and busy/current feedback. Running status SHALL name the component and known active remote machine using native wording. No extra rows or controls SHALL be added; busy state SHALL disable only this row.

#### Scenario: Current or newer published main
- **WHEN** a successful check compares the verified desktop installation with published main
- **THEN** equality shows Up to date with local HH:MM check time
- **AND** a different or unknown installed revision shows Update available and Update
- **AND** deferred offline peer work can independently offer Update without changing the current desktop description or raising availability badges

#### Scenario: Recently requested check confirms current
- **WHEN** a user-requested custom check succeeds and confirms the installed revision is current with no deferred peer work
- **THEN** its action slot shows disabled ✓ Up to date with the native rows' markup, styling and recent-check condition
- **AND** the confirmation uses the native three-second recent-request window, refreshed during checking on the existing 300 ms cadence, before returning to Check now
- **AND** the Up to date description and check time remain after the confirmation expires

#### Scenario: Idle or busy row
- **WHEN** the custom row has no recent successful current check or an operation is in progress
- **THEN** it retains Check now otherwise, Update for safely retryable deferred peer work after a successful check, Checking… during a check and Updating… during an update
- **AND** an old cached current result alone does not start a new confirmation

#### Scenario: Failed check or missing revision
- **WHEN** the published-main check fails or no trustworthy installed revision exists
- **THEN** failure shows a short retry message rather than claiming current status
- **AND** the revision is never inferred from a source checkout HEAD
- **AND** failures and unknown outcomes do not show the current confirmation and retain their action and safety guards, with eligible unknowns using only the separately confirmed Retry update path

#### Scenario: Title across all update states
- **WHEN** the row is checking, update available, updating, failed or up to date
- **THEN** a known revision retains its existing seven-character suffix and an unknown revision adds no suffix or trailing space to herdr-custom
- **AND** no tooltip, footer or menu repeats the revision unknown placeholder
- **AND** an unknown revision cannot produce an up-to-date claim, even if a cached check says no update is available
- **AND** unknown-update-outcome and failure diagnostics retain their meaning

#### Scenario: Concise running description
- **WHEN** Custom is launching an update, waiting for its launch receipt or running the local update, including when no other machines exist
- **THEN** the row description names herdr-custom using the existing native update-progress wording and normal description sentence punctuation
- **AND** the running description no longer substitutes this machine, other machines or a target commit for the component name
- **AND** verified target tracking remains authoritative internally, with the disabled Updating… button, layout, other phase text and update logic unchanged

#### Scenario: Target becomes known after launch
- **WHEN** Custom is launching, waiting for a launch receipt or running without a trustworthy target yet
- **THEN** its description still names herdr-custom without inventing a target revision or machine
- **AND** later target evidence does not remove the component name or weaken provenance checks

#### Scenario: Only other machines need updating
- **WHEN** an explicit update is catching up other machines and this computer is already verified current for the update target
- **THEN** progress names herdr-custom and, while a captured remote target is active, uses the native remote-update phrase with that machine's display name
- **AND** without a known active peer it shows named component progress without inventing a machine or claiming local work is running
- **AND** unknown desktop currency never claims that only other machines need updating

### Requirement: Reload-independent bounded update result
An update SHALL run independently of the mod it replaces, with a finite deadline and one latest durable status/result/log under the selected Herdr home. Reload, closing Settings or duplicate clicks SHALL NOT cancel or repeat it. Missing results SHALL NOT imply success or automatic replay. No daemon, scheduler or job history SHALL be introduced. Replacement of an open Updates view SHALL preserve that section and reconcile truthful row feedback without exporting navigation state as preferences.

#### Scenario: Page replaced during deploy
- **WHEN** deployment replaces Settings or the user closes and reopens it
- **THEN** the same update continues independently and the row reattaches to its status
- **AND** its description retains named component progress and any attributable active remote-machine display name using native wording, with the unchanged disabled Updating… action until a result is known
- **AND** verified target and peer-only scope remain tracked without reusing a previous run's active machine

#### Scenario: Open Updates view replaced
- **WHEN** an update started from Updates replaces the still-open Settings view, while the runner is active or has just finished
- **THEN** the dialog remains on Updates without requiring another navigation click
- **AND** a pending or running update never flashes a stale actionable Update or Up to date result
- **AND** completion reconciles the verified revision and published-main check, retaining failure and partial-outcome feedback and the evidence-based unknown-result recovery rules

#### Scenario: Navigation and dismissal remain deliberate
- **WHEN** the person changes section or explicitly dismisses Settings before replacement
- **THEN** restoration does not force Updates over their newer selection or reopen the dismissed dialog
- **AND** a new dialog honors its requested destination or the ordinary Look default
- **AND** remembered navigation is not included in portable preference snapshots

#### Scenario: Reused native overlay ID
- **WHEN** native or backdrop dismissal or a Desktop restart reuses a previous Settings overlay ID
- **THEN** a new opening honors its requested destination or the Look default rather than borrowing the old opening's selection
- **AND** only the initiating opening's distinct identity permits update-triggered restoration while its job is pending or running, or for two minutes after completion
- **AND** openings without that identity do not restore a section from the native overlay ID

#### Scenario: Deadline or lost completion
- **WHEN** the update exceeds its deadline, crashes or leaves no final result
- **THEN** the row reports outcome unknown with a log path unless matching settled terminal evidence proves a precise outcome
- **AND** it never automatically replays; another deployment remains blocked while prior work is active or unresolved, except through the explicit quiescence-checked unknown-retry confirmation

### Requirement: One explicit local-first plugin batch update
The row's explicit Update SHALL use existing per-plugin actions and safety rules, processing this computer first and connected peers sequentially in inventory order. Running status SHALL name herdr-plugins and any known active remote machine using native update wording. Completion, failure and unknown outcomes SHALL remain quiet plain feedback. Failures SHALL NOT prevent remaining machines being attempted; uncertain writes SHALL NOT replay automatically.

#### Scenario: Multiple pending updates
- **WHEN** Update is activated with pending updates on this computer and two connected peers
- **THEN** existing plugin update actions run for this computer first and then each peer in inventory order, without overlapping machine updates
- **AND** each action uses its captured machine rather than the currently selected Settings machine
- **AND** the row names herdr-plugins in progress, adds the active remote machine's display name with the native remote-update phrase, and keeps disabled Updating feedback without provider remarks or completed-provider counts
- **AND** duplicate clicks cannot start another batch

#### Scenario: Failed or disconnected machine during update
- **WHEN** one machine refuses, disconnects or returns an uncertain update outcome
- **THEN** the same row retains a short plain failure or unknown-outcome status without plugin-specific remarks, navigating away or adding a block
- **AND** remaining machines are still attempted and confirmed successes remain represented in the underlying result
- **AND** a timeout or missing result is not reported as success or automatically retried

#### Scenario: Recheck replaces stale availability
- **WHEN** a captured pending update is no longer pending before its turn, or an update action finishes
- **THEN** authoritative plugin checks determine the resulting pending state
- **AND** already-current targets are not updated unnecessarily and successful invocation alone does not invent currency
- **AND** existing per-plugin enablement, confirmation and execution-safety restrictions remain effective

#### Scenario: Successful batch result
- **WHEN** the batch completes and authoritative rechecks confirm all connected targets are current or ordinarily absent
- **THEN** the single row shows exactly `Up to date. Checked at HH:MM.` with the successful check time and returns to Check now after any applicable standard recent-check feedback
- **AND** plugin availability dots clear without changing independently required native or customization dots

## ADDED Requirements

### Requirement: Consistent named component update progress
Existing progress surfaces for herdr-custom and herdr-plugins SHALL name the updating component. Remote progress SHALL reuse native Herdr's exact remote-update phrasing with the captured active machine's display name. Unknown active targets SHALL NOT fabricate a machine. Settings descriptions SHALL retain full-stop punctuation; busy action labels and update guards SHALL remain unchanged. This change SHALL NOT introduce new notifications or progress surfaces.

#### Scenario: Local component progress
- **WHEN** either component is updating locally or launching before an active machine is established
- **THEN** its existing progress status names herdr-custom or herdr-plugins rather than saying only Updating
- **AND** it does not append a remote-machine phrase for local or unknown work

#### Scenario: Remote progress follows the actual operation
- **WHEN** the active update moves to another captured machine while Settings selects a different machine
- **THEN** the progress uses native Herdr's remote wording with the active update machine's display name, not the current Settings selection or raw route identifier
- **AND** a late previous-run result cannot rename the active target

#### Scenario: Existing corner progress
- **WHEN** an existing corner notice or toast reports progress for either component
- **THEN** it uses the same component identity and native remote phrasing as the Settings status for that operation
- **AND** no extra toast is added if the component previously had no corner progress surface

#### Scenario: Failure wording remains quiet
- **WHEN** a named running update completes, fails or becomes uncertain
- **THEN** its existing authoritative completion, quiet failure or unknown-outcome feedback replaces progress
- **AND** raw provider diagnostics are not exposed and named progress never authorizes a retry or claims success
