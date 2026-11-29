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
