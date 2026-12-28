# Customization lifecycle delta

## MODIFIED Requirements

### Requirement: Reload-independent bounded update result
An update SHALL run independently of the mod it replaces, with a finite deadline and one latest durable status/result/log under the selected Herdr home. Reload, closing Settings or duplicate clicks SHALL NOT cancel or repeat it. Missing results SHALL NOT imply success or automatic replay. No daemon, scheduler or job history SHALL be introduced. Replacement of an open Updates view SHALL preserve that section and reconcile truthful row feedback without exporting navigation state as preferences.

#### Scenario: Settings closes before the customization launch receipt
- **WHEN** Settings closes after the person starts or confirms a herdr-custom update but before the updater acknowledges launch
- **THEN** the app-owned handoff still submits the accepted action once and records its receipt independently of Settings
- **AND** a missing receipt retains the existing deadline, unknown-outcome and recovery rules

#### Scenario: Page replaced during deploy
- **WHEN** deployment replaces Settings or the user closes and reopens it
- **THEN** the same update continues independently and the row reattaches to its status
- **AND** its description retains named component progress and any attributable active remote-machine display name using the shared wording, with the unchanged disabled Updating… action until a result is known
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
The row's explicit Update SHALL use existing per-plugin actions and safety rules, processing this computer first and connected peers sequentially in inventory order. Running status SHALL name herdr-plugins and any known active remote machine using shared update wording. The row SHALL retain plain completion, failure and unknown feedback. Failures SHALL NOT prevent remaining machines being attempted; uncertain writes SHALL NOT replay automatically.

#### Scenario: Multiple pending updates
- **WHEN** Update is activated with pending updates on this computer and two connected peers
- **THEN** existing plugin update actions run for this computer first and then each peer in inventory order, without overlapping machine updates
- **AND** each action uses its captured machine rather than the currently selected Settings machine
- **AND** the row names herdr-plugins in progress, adds `on` and the active remote machine's display name, and keeps disabled Updating feedback without provider remarks or completed-provider counts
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

### Requirement: Settings-independent plugin batch ownership
An explicitly accepted herdr-plugins batch SHALL run for the lifetime of its app owner, independent of Settings navigation and dismissal. Settings windows SHALL show the same current run or final result and SHALL NOT start or replay it on entry. Only failures recorded while Settings is closed SHALL use the existing corner notification for this background run, at most once per batch.

#### Scenario: Settings closes during a batch check
- **WHEN** the person closes Settings during the batch's inventory read or a remote target's preflight check and opens Updates again
- **THEN** the same batch continues, shows the captured active machine while that target is in progress, and publishes its final result
- **AND** neither reopening nor the abandoned Settings view starts another write

#### Scenario: Settings closes during a write or between machines
- **WHEN** the person closes Settings or changes section during the first write or between two targets
- **THEN** the app receives and verifies that write's result and attempts the later targets in order, independently of the section, window and selected machine

#### Scenario: Two Settings windows
- **WHEN** Settings opens in a second window during a batch or both windows try to activate Update
- **THEN** both windows reflect one shared run with one writer per target and the same final result

#### Scenario: Failure with Settings closed
- **WHEN** a batch records one or more failures or uncertain outcomes while no Settings window is open
- **THEN** the existing corner notification reports a short batch failure or uncertainty once, without raw diagnostics
- **AND** the result stays visible on reopen; a successful background batch creates no success notification

### Requirement: Expiring plugin batch owner without write replay
An abandoned plugin batch SHALL stop showing as running within 15 seconds of the last live-owner witness for newly started batches while the app can process timers. This shorter owner bound SHALL NOT replace the existing operation deadlines or lift uncertain-write protection. Expiry SHALL redraw an open Updates page without interaction and SHALL NOT dispatch or resume any write.

#### Scenario: App exits or crashes before dispatch
- **WHEN** the batch owner is gone during a preflight check or with queued targets
- **THEN** no further target dispatches under that batch, including after app restart or late callbacks
- **AND** the row stops showing running at owner expiry and distinguishes not attempted work from any confirmed results

#### Scenario: App exits or crashes with a write in flight
- **WHEN** the app owner stops before it can verify a submitted write and a later app instance observes the expired owner record
- **THEN** the row reports the submitted action as unknown, preserves confirmed results, and does not restart queued work
- **AND** the existing write ownership and reconciliation gates prevent a second writer while the submitted outcome remains unresolved

#### Scenario: Live app wakes after the owner lease expires
- **WHEN** sleep or a blocked UI prevents a live owner from renewing its lease and the foreground runs again
- **THEN** the resumed owner does not renew or dispatch another write under the abandoned token
- **AND** a potentially running command still excludes a second writer on its machine, even if a version check sees new files or the original lease expires

#### Scenario: Owner lease expires with Updates open
- **WHEN** Updates shows a running batch whose owner lease expires before a task exit callback arrives
- **THEN** the open page redraws to the reconciled result without a page switch, click or reopen
- **AND** an obsolete owner cannot renew its lease, publish late progress, or dispatch another action
