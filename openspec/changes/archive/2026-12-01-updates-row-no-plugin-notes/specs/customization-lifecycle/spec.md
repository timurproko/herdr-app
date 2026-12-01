# Spec Delta

## MODIFIED Requirements

### Requirement: Connected-machine plugin updates row
Settings Updates SHALL show one `herdr-plugins` row directly below `herdr-custom` using the same row and action-slot presentation. Its status SHALL use plain update-result wording without plugin-specific remarks, setup/install notes, skipped-provider notes or additional controls. Existing Herdr actions, explanation and notification-dot behavior SHALL remain unchanged.

#### Scenario: Crew update on another machine
- **WHEN** a connected peer's installed Crew tool has a confirmed available update
- **THEN** the row says `Update available.` without naming individual plugins or machines
- **AND** its single action is Update for all connected pending plugin updates

#### Scenario: No pending updates or unconfirmed evidence
- **WHEN** an authoritative completed check confirms no pending plugin update on this computer or any connected machine
- **THEN** the row remains visible with exactly `Up to date. Checked at HH:MM.` using the local completion time and a Check now action after brief explicit-check button confirmation
- **AND** missing tools, optional recommendations and failed checks are not presented as pending updates
- **AND** merely opening Updates, checking or reconnecting does not install anything

#### Scenario: Unknown or failed first check
- **WHEN** there is no completed discovery, inventory fails, or no provider has a known result or positively identified ordinary absence
- **THEN** the row uses `Not checked.` or `Check failed. Try again.` and Check now rather than inventing an up-to-date claim or successful check time
- **AND** confirmed pending facts survive uncertain rechecks and continue contributing to the existing dots

#### Scenario: Optional provider cannot be probed
- **WHEN** a provider is positively identified as not installed or not set up on its execution machine
- **THEN** its ordinary absence adds no status remark, warning, action change or notification marker
- **AND** a completed discovery with only current or ordinarily absent providers shows exactly `Up to date. Checked at HH:MM.`, including when every provider is absent
- **AND** genuine permission, identity, timeout, transport and other unknown check failures remain visible as `Check failed. Try again.` rather than being inferred to mean missing setup
- **AND** an unavailable provider does not prevent later providers or machines from being checked

#### Scenario: Explicit check and busy feedback
- **WHEN** Check now is used
- **THEN** it requests read-only discovery across this computer and connected peers through the existing single-flight path
- **AND** only its button changes to disabled Checking feedback while the unexpired scan runs, retaining the previous description
- **AND** completion replaces the status with the authoritative plain result without adding controls or changing native or customization check scheduling

### Requirement: One explicit local-first plugin batch update
The row's explicit Update SHALL use existing per-plugin actions and safety rules, processing this computer first and connected peers sequentially in all-machine inventory order. Its status SHALL use plain updating, completion, failure or unknown-outcome wording without plugin-specific remarks. Failures SHALL NOT prevent remaining machines from being attempted, and uncertain writes SHALL NOT be automatically replayed.

#### Scenario: Multiple pending updates
- **WHEN** Update is activated with pending updates on this computer and two connected peers
- **THEN** existing plugin update actions run for this computer first and then each peer in inventory order, without overlapping machine updates
- **AND** each action uses its captured machine rather than the currently selected Settings machine
- **AND** the row says `Updating.` with disabled Updating feedback, without naming the active plugin, machine or completed-provider counts, while duplicate clicks cannot start another batch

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

### Requirement: Quiet plugin update failure wording
The plugins update row SHALL keep genuine check failures, update failures and unknown update outcomes visible using fixed short plain sentences matching sibling update-row patterns. It SHALL NOT expose provider-specific remarks, machine names, raw host/transport errors or internal repair instructions. Positively identified ordinary missing setup SHALL NOT be treated as failure; unknown failures SHALL NOT be inferred to mean missing installation.

#### Scenario: Crew check fails on this computer
- **WHEN** Crew cannot be checked on this computer, including a host context failure
- **THEN** the description is `Check failed. Try again.`
- **AND** provider/machine remarks, exception messages and host repair instructions do not appear in the description

#### Scenario: Missing Trello runtime on a connected peer
- **WHEN** the provider supplies structured evidence that Trello's runtime is missing on pc2 and the other providers are current or ordinarily absent
- **THEN** the completed row says exactly `Up to date. Checked at HH:MM.`
- **AND** no warning, update or installation action or notification dot is created merely because the runtime is missing

#### Scenario: Unknown failure is not missing-runtime evidence
- **WHEN** Trello cannot be probed because of an unknown, identity, permission, timeout or transport failure
- **THEN** the description is `Check failed. Try again.`
- **AND** the row does not claim Trello is uninstalled or disclose provider/machine remarks or internal error text

#### Scenario: Explicit plugin update fails
- **WHEN** a plugin action fails or its completion cannot be verified
- **THEN** the row uses a short plain update-failure or unknown-outcome sentence without exposing the provider, machine or underlying exception
- **AND** successful outcomes on other machines remain represented in the underlying result and an uncertain write is never automatically replayed

### Requirement: Evidence-only plugin Update action
The plugins row SHALL offer Update only for connected targets with verified pending-update evidence, including previously verified evidence retained across uncertain checks. Failed or unknown checks and missing runtimes alone SHALL NOT create pending availability. Without such evidence its idle action SHALL be Check now; existing busy guards SHALL remain effective.

#### Scenario: Failed first check has no verified availability
- **WHEN** a first provider check fails or reports unknown availability, even if its result includes an update callback
- **THEN** it creates no pending update, Update button or availability dot
- **AND** the idle action is Check now

#### Scenario: One verified update and an independent failure
- **WHEN** a connected provider has a verified pending update while a different provider or machine cannot be checked
- **THEN** Update remains available only for the verified pending target
- **AND** the genuine failure stays visible in plain failure wording without naming the plugin or machine and does not become another update target

#### Scenario: Previously confirmed availability survives uncertainty
- **WHEN** a target with a previously verified pending update fails its recheck
- **THEN** its retained verified availability can still offer Update and contribute to existing dots
- **AND** explicit Update performs fresh preflight and never dispatches an unverified action or replays an uncertain write

#### Scenario: Existing feedback remains intact
- **WHEN** these checks run with verified installed bundle provenance or complete successfully with no updates
- **THEN** the title retains its short installed revision, descriptions remain unchanged while checking, and successful explicit no-update checks retain three-second Up to date confirmation
- **AND** failed, passive and obsolete checks do not invent successful-check confirmation

## ADDED Requirements

### Requirement: Plugin discovery is independent of Settings navigation
Plugin discovery SHALL run through existing mounted-chrome background check opportunities or explicit Check now, never because Settings opens, Updates is entered or a machine selector changes. Navigation SHALL immediately display cached results and the ordinary idle action unless a real check, update or recent explicit-check confirmation is active. Native and customization scheduling SHALL remain unchanged.

#### Scenario: Open and revisit Updates with a cached result
- **WHEN** Settings opens directly on Updates, reopens, or switches to Updates with a cached current plugins result and no active operation or recent explicit-check confirmation
- **THEN** the row immediately shows that exact cached checked-at description and enabled Check now
- **AND** navigation starts no plugin discovery even if the cached result is old

#### Scenario: Machine selection is presentation only for Updates
- **WHEN** the Settings machine selector changes between this computer and pc2 and the person enters Updates
- **THEN** selection and navigation start no plugin discovery and preserve cached machine-scoped facts
- **AND** subsequent discovery still checks the captured local and connected-machine inventory rather than substituting the selected machine

#### Scenario: Scheduled discovery
- **WHEN** the existing mounted-chrome background check opportunity is due and the shared discovery guard admits a check
- **THEN** read-only plugin discovery starts without Settings being open and shows disabled Checking feedback only while that check runs
- **AND** completion replaces cached facts without arming explicit successful-check confirmation or deploying anything

#### Scenario: Explicit discovery
- **WHEN** the person presses the enabled Check now button
- **THEN** discovery starts through the same shared guarded path, bypassing its ordinary freshness deadline
- **AND** the button shows disabled Checking feedback only during the check and successful completion retains the existing brief Up to date confirmation

#### Scenario: First opening without a result
- **WHEN** Updates opens before any plugins result exists and no scheduled check is active
- **THEN** the row shows `Not checked.` with enabled Check now, matching the ordinary unchecked state
- **AND** opening alone starts no discovery and invents no successful result
