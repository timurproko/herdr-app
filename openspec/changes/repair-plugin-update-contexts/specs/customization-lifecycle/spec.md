# Spec Delta

## ADDED Requirements

### Requirement: Callback-safe plugin update checks
Plugin update discovery and explicit update preflight, action and recheck SHALL use valid host callback contexts. Local and remote checks, repeated checks and passive checks SHALL complete without reusing expired host contexts, while preserving machine identity, existing scheduling and obsolete-result guards.

#### Scenario: Local and remote providers across repeated checks
- **WHEN** discovery checks this computer and a connected peer and another check is requested after completion
- **THEN** each provider uses its intended machine and valid host execution context on both checks
- **AND** completion releases busy feedback without a stale-context exception

#### Scenario: Passive check after an hour
- **WHEN** the existing mounted-chrome scheduler triggers discovery after an hour without a manual check
- **THEN** it receives the current callback context and performs read-only discovery without expired context reuse
- **AND** it does not arm explicit Up to date button confirmation or change native or customization cadence

#### Scenario: Explicit update crosses asynchronous boundaries
- **WHEN** a verified pending update passes preflight, runs its declared action and is rechecked
- **THEN** progress and completion use valid callback contexts on every target machine
- **AND** cancellation, single-flight and uncertain-write guards remain effective without automatic replay

### Requirement: Quiet plugin update failure wording
The plugins update row SHALL display fixed short failure sentences naming the provider and machine, never raw host, transport or internal error text, including retained errors from older code. Positively identified missing runtimes SHALL be described as not set up, not as unknown check failures. Unknown failures SHALL NOT be inferred to mean missing installation.

#### Scenario: Crew check fails on this computer
- **WHEN** Crew cannot be checked on this computer, including a host context failure
- **THEN** its failure sentence is `Could not check Crew on This computer.`
- **AND** exception messages and host repair instructions do not appear in the description

#### Scenario: Missing Trello runtime on a connected peer
- **WHEN** the provider supplies structured evidence that Trello's runtime is missing on pc2
- **THEN** its sentence is `Trello is not set up on pc2.`
- **AND** no update or installation is offered merely because the runtime is missing

#### Scenario: Unknown failure is not missing-runtime evidence
- **WHEN** Trello cannot be probed because of an unknown, identity, permission, timeout or transport failure
- **THEN** its failure sentence is `Could not check Trello on pc2.` for that peer
- **AND** the row does not claim Trello is uninstalled or disclose internal error text

#### Scenario: Explicit plugin update fails
- **WHEN** a plugin action fails or its completion cannot be verified
- **THEN** the row uses short provider/machine failure or unknown-outcome wording without exposing the underlying exception
- **AND** successful outcomes on other machines remain represented and an uncertain write is never automatically replayed

### Requirement: Evidence-only plugin Update action
The plugins row SHALL offer Update only for connected targets with verified pending-update evidence, including previously verified evidence retained across uncertain checks. Failed or unknown checks and missing runtimes alone SHALL NOT create pending availability. Without such evidence its idle action SHALL be Check now; existing busy guards SHALL remain effective.

#### Scenario: Failed first check has no verified availability
- **WHEN** a first provider check fails or reports unknown availability, even if its result includes an update callback
- **THEN** it creates no pending update, Update button or availability dot
- **AND** the idle action is Check now

#### Scenario: One verified update and an independent failure
- **WHEN** a connected provider has a verified pending update while a different provider or machine cannot be checked
- **THEN** Update remains available only for the verified pending target
- **AND** the failure is named quietly and does not become another update target

#### Scenario: Previously confirmed availability survives uncertainty
- **WHEN** a target with a previously verified pending update fails its recheck
- **THEN** its retained verified availability can still offer Update and contribute to existing dots
- **AND** explicit Update performs fresh preflight and never dispatches an unverified action or replays an uncertain write

#### Scenario: Existing feedback remains intact
- **WHEN** these checks run with verified installed bundle provenance or complete successfully with no updates
- **THEN** the title retains its short installed revision, descriptions remain unchanged while checking, and successful explicit no-update checks retain three-second Up to date confirmation
- **AND** failed, passive and obsolete checks do not invent successful-check confirmation

### Requirement: Consistent display-only update names
The user-facing update labels SHALL be `herdr-custom` and `herdr-plugins` across Settings, corner update notifications, existing What's new/tooltips and current documentation. Verified version/commit suffixes SHALL remain unchanged. This display-only change SHALL NOT rename repositories, package names, storage keys, update sources or runtime paths, or alter update behavior.

#### Scenario: Known and unknown revisions
- **WHEN** either customization update row renders in any state
- **THEN** a verified installed commit retains the existing seven-character suffix, such as `herdr-custom 8d17794` or `herdr-plugins 8d17794`
- **AND** unknown provenance renders only the corresponding new display label without a suffix or trailing space

#### Scenario: Related user-facing update surfaces
- **WHEN** an existing corner update notification, What's new surface or tooltip names either customization component
- **THEN** it uses the same new display label as Settings and current documentation
- **AND** this rename adds no notification or What's new control and leaves existing suffix formatting and actions unchanged

#### Scenario: Update identity remains stable
- **WHEN** checks, updates or release navigation run after the display rename
- **THEN** they use the same repositories, packages, shared/storage keys, update sources and runtime paths as before
- **AND** no stored state migration, repository rename or update-source substitution occurs

## MODIFIED Requirements

### Requirement: Single Custom customization update row
Custom Settings Updates SHALL retain its native rows and add one herdr-custom row with a short verified installed revision when known, a short status and one action slot. Without a verified revision, its title SHALL be only herdr-custom. The slot SHALL show Check now, Update, Retry update, Recover update or busy/current feedback matching the native rows. It SHALL NOT add machine rows, news, settings or rollback controls. Checking and updating SHALL disable only that row's action.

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
- **WHEN** Custom is launching an update, waiting for its launch receipt or running the local update with a known published target, including when no other machines exist
- **THEN** the row description says Updating this machine to followed by that target's first seven characters and a full stop, such as `Updating this machine to 4c4bff1.`
- **AND** the target comes from the update check or the active run's target receipt, never from an invented value or unverified installed revision
- **AND** its disabled Updating… button and row layout remain unchanged, and every other phase text, timing and update logic remain unchanged

#### Scenario: Target becomes known after launch
- **WHEN** Custom is launching, waiting for a launch receipt or running without a trustworthy target yet
- **THEN** its description is `Updating.` without an ellipsis
- **AND** it switches to the target-aware description as soon as the update flow supplies the target

#### Scenario: Only other machines need updating
- **WHEN** an explicit update is catching up other machines and this computer is already verified current for the update target
- **THEN** the running description says Updating other machines to followed by the seven-character target and a full stop, such as `Updating other machines to 4c4bff1.`
- **AND** if the peer-only scope is known but its target is not yet known, the description is `Updating other machines.` without an ellipsis
- **AND** unknown desktop currency never claims that only other machines need updating

### Requirement: Connected-machine plugin updates row
Settings Updates SHALL show one `herdr-plugins` row directly below `herdr-custom` in the Herdr list, using the same row and action-slot presentation. It SHALL summarize connected-machine plugin availability, checks and batch outcomes in its status text, without a separate Plugins heading, section or machine rows. Existing Herdr update actions, explanation and notification-dot behavior SHALL remain unchanged.

#### Scenario: Crew update on another machine
- **WHEN** a connected peer's installed Crew tool has a confirmed available update
- **THEN** the row says Update available and identifies Crew and that peer in a concise one- or two-line status without machine switching
- **AND** its single action is Update for all connected pending plugin updates

#### Scenario: No pending updates or unconfirmed evidence
- **WHEN** an authoritative completed check confirms no pending plugin update on this computer or any connected machine
- **THEN** the row remains visible with `Up to date. Checked at HH:MM.` using the local completion time and a Check now action after brief button confirmation
- **AND** missing tools, optional recommendations and failed checks are not presented as pending updates
- **AND** merely opening Updates, checking or reconnecting does not install anything

#### Scenario: Unknown or failed first check
- **WHEN** there is no completed discovery, inventory fails, or no provider can be checked
- **THEN** the row uses `Not checked.` or `Check failed. Try again.` and Check now rather than inventing an up-to-date claim or successful check time
- **AND** confirmed pending facts survive uncertain rechecks and continue contributing to the existing dots

#### Scenario: Optional provider cannot be probed
- **WHEN** at least one provider can be checked but another is not installed, not set up or cannot be probed on its execution machine
- **THEN** the row reports current or available results for the checked providers with their completion time and quietly names the provider and machine that could not be checked
- **AND** it does not claim that unchecked provider is current or show an overall Check failed description
- **AND** an unavailable provider does not prevent later providers or machines from being checked

#### Scenario: Explicit check and busy feedback
- **WHEN** Check now is used
- **THEN** it requests read-only discovery across this computer and connected peers through the existing single-flight path
- **AND** only its button changes to disabled Checking feedback while the unexpired scan runs, retaining the previous description
- **AND** completion replaces the status with the authoritative result without adding controls or changing native or customization check scheduling

### Requirement: Verified installed plugins revision
The plugins update row SHALL show a seven-character installed bundle commit beside its name when deployment ownership evidence verifies that revision. Unknown or changed provenance SHALL omit the revision rather than borrowing a checkout HEAD, published latest commit or an individual plugin tool version.

#### Scenario: Known installed bundle
- **WHEN** the installed plugin bundle has verified revision evidence
- **THEN** the row title is `herdr-plugins` followed by its short installed commit, matching Custom's title format
- **AND** checking for newer tool versions does not replace the installed bundle revision with the newest available version

#### Scenario: Missing or invalidated evidence
- **WHEN** installed provenance is missing or no longer matches the deployed ownership evidence
- **THEN** the row title is only `herdr-plugins`
- **AND** it does not invent a version or reuse stale revision evidence

### Requirement: Consistent four-row manual-check feedback
The Herdr, herdr-core, herdr-custom and herdr-plugins rows SHALL retain their previous descriptions during checks. A successful explicit no-update check SHALL briefly show the same disabled Up to date button confirmation for three seconds from completion, then Check now. Background checks and failed or obsolete checks SHALL NOT arm successful-check confirmation.

#### Scenario: Successful explicit check
- **WHEN** an explicit check finishes successfully without finding an update
- **THEN** the affected check buttons show Up to date confirmation for three seconds from completion before returning to Check now
- **AND** a previously up-to-date description changes only its successful checked-at time
- **AND** the plugins description uses `Up to date. Checked at HH:MM.` with the local completion time

#### Scenario: Check remains in flight
- **WHEN** a check is still running, including beyond three seconds
- **THEN** its check button remains disabled with Checking feedback
- **AND** its description preserves the exact previous text, including Not checked, failure or available status, instead of substituting Checking

#### Scenario: Available updates and failed checks
- **WHEN** a check finds an update or cannot establish currency
- **THEN** it shows the existing update-available or short failure sentence pattern and appropriate action without successful-check confirmation
- **AND** confirmed availability, update failures and uncertain-write safeguards are not erased to make feedback appear successful

#### Scenario: Passive or retired check
- **WHEN** a background check completes or an old check loses ownership
- **THEN** no explicit successful-check button confirmation is invented
- **AND** retired callbacks cannot update another check's description, confirmation period or action
