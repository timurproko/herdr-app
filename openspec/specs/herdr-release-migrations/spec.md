# herdr-release-migrations Specification

## Purpose
Give maintainers actionable, attributable compatibility reports when public Herdr App or Core releases advance, without changing native updates or runtime compatibility policy.

## Requirements

### Requirement: Independent public release discovery
Scheduled and manual discovery SHALL compare public App and Core release identities independently with merged review evidence. Reviewed profiles, pinned source contracts, stock baselines and native originals SHALL retain distinct meanings. A missing source or failed discovery SHALL NOT mean current or compatible.

#### Scenario: App advances independently
- **WHEN** the App feed names a newer stable release and Core remains at a reviewed release
- **THEN** discovery selects the new App and records the unchanged Core as context
- **AND** it records separate host, document, baseline and native-patch review coverage

#### Scenario: Core advances independently
- **WHEN** Core advances while App does not
- **THEN** discovery selects a Core migration without requiring a new App tag
- **AND** records generation, required RPC contracts and available source provenance

#### Scenario: Partial or invalid upstream evidence
- **WHEN** a feed fails, a tag is missing or moved, a source tree is truncated, or version/checksum evidence is invalid
- **THEN** the report identifies that failure and blocks only dependent checks
- **AND** independently discovered new releases remain reportable without claiming the missing component is current

### Requirement: Scoped attributable candidate evidence
A migration report SHALL identify reviewed and candidate versions, immutable source commits, retrieved evidence hashes and the customization consumers. It SHALL include unified upstream hunks for consumed public API/commands, tab-move document dependencies and every registered native patch surface. Candidate evidence SHALL NOT silently replace reviewed evidence.

#### Scenario: Palette and feedback source changed
- **WHEN** a new App changes both registered native frame surfaces
- **THEN** the report compares each candidate with every registered reviewed original and lists exact changed hunks and local patch files requiring review
- **AND** it distinguishes source equality from installed-binary patch applicability

#### Scenario: Baseline coverage is missing
- **WHEN** a candidate has no reviewed stock baseline
- **THEN** the report names the missing coverage and offers separately marked candidate hashes with provenance
- **AND** it neither substitutes an older baseline nor certifies the candidate as reviewed

### Requirement: Complete honest check results
Every migration step SHALL report passed, failed, blocked or skipped, with command or operation, reason and detailed evidence. Checks SHALL cover required host APIs/commands/import boundaries, tab-move source and synthetic regressions, native-original matching, baseline coverage and supported tests. Static or synthetic success SHALL NOT claim native execution or continuity.

#### Scenario: One compatibility check fails
- **WHEN** a candidate removes a consumed API or changes a reviewed native original
- **THEN** the affected check fails with the symbol or surface and consumer paths
- **AND** independent checks continue, with prerequisite failures explicitly blocking dependent checks

#### Scenario: Native evidence cannot be checked remotely
- **WHEN** only public source evidence is available and there is no authorized disposable native host
- **THEN** the report marks binary applicability and native interaction validation blocked or skipped with the reason
- **AND** a passing fixture suite does not erase these limits or a needs-review source result

### Requirement: One controlled draft proposal per release identity
Automation SHALL open at most one draft proposal per candidate release identity and target the repository default branch. Its report SHALL contain file-specific migration actions and evidence suitable for agent handoff. Reruns SHALL preserve existing body checkboxes and agent commits; a newer proposal SHALL add an idempotent supersession comment to older open proposals, not close or merge them.

#### Scenario: Repeated scheduled discovery
- **WHEN** the same candidate is discovered after its proposal exists
- **THEN** automation reuses that proposal and never creates a duplicate or rewrites its branch or delivery checklist
- **AND** refreshed reports identify the exact reviewed base and evaluated head

#### Scenario: Newer release supersedes an agent-owned proposal
- **WHEN** a newer candidate is proposed while an older proposal has migration commits
- **THEN** the older proposal receives one supersession notice linking the new proposal
- **AND** its commits, checklist, draft status and open state remain untouched

### Requirement: Non-invasive safe automation
Discovery and proposals SHALL NOT deploy, change update channels, restart native processes, alter runtime eligibility or automatically approve new originals. Proposal writes SHALL use existing delivery credentials with narrowly scoped repository permissions. Candidate source SHALL be treated as data, never executed with write credentials. A read-only mode SHALL perform no GitHub or branch writes.

#### Scenario: Publication requires a hosted probe
- **WHEN** publication has not been explicitly activated using a successful hosted no-write probe of the current workflow revision
- **THEN** scheduled and manual runs cannot write proposals or labels
- **AND** maintainers can still run the hosted no-write probe

#### Scenario: Migration remains pending
- **WHEN** a newly detected version has an unresolved proposal
- **THEN** existing capability, generation and document-shape checks continue unchanged
- **AND** unknown native bytes retain advisory skips and native updates are not blocked

#### Scenario: Evaluation of downloaded source
- **WHEN** automation compares public candidate source and runs customization regressions
- **THEN** it does not execute downloaded upstream scripts or native binaries
- **AND** writer credentials are unavailable to the evaluation process

### Requirement: Reviewable migration handoff
A proposal SHALL provide the ordinary shared-delivery checklist, linked OpenSpec planning artifacts and an explicit continuation instruction naming its PR, branch, candidate identity and report. A maintainer SHALL authorize implementation; automation SHALL never merge, arm auto-merge or mark the proposal ready. Crew handoff SHALL require no new Crew capability or automatic agent spawning.

#### Scenario: Person asks an agent to migrate
- **WHEN** the person approves a generated proposal and starts an agent on its PR
- **THEN** the instruction tells the agent to continue that existing branch and OpenSpec change, resolve file-specific review items and tick outcomes through shared delivery
- **AND** a Crew worker in a separate task branch is told not to create a second migration PR or overwrite the proposal branch

### Requirement: Freeze and closed-proposal controls
`HERDR_UPGRADE_FREEZE_UNTIL` SHALL suppress scheduled writes until its UTC deadline; manual dispatch SHALL remain available. A migration proposal closed without a merge SHALL NOT suppress its release identity.

#### Scenario: Closed unmerged proposal
- **WHEN** a proposal for the newest release identity was closed without a merge
- **THEN** the next scheduled run reopens that proposal once on its existing branch, preserving its commits and checklist
- **AND** no duplicate proposal is created

#### Scenario: Newer release replaces a closed proposal
- **WHEN** a closed unmerged proposal exists and a different newer release appears
- **THEN** the newer identity gets its own draft proposal
- **AND** the closed proposal stays closed

#### Scenario: Missing branch for a closed proposal
- **WHEN** a closed unmerged proposal's branch no longer exists
- **THEN** the scheduled run fails with a request to restore the branch
- **AND** it creates neither a branch nor a duplicate proposal

#### Scenario: Active or malformed freeze
- **WHEN** a scheduled run sees an unexpired or malformed nonempty freeze variable
- **THEN** it proposes nothing and explains the freeze or configuration error
- **AND** a manual read-only run remains possible without changing the variable

### Requirement: Activation probe renewal
A merge that changes the migration workflow or tool files SHALL NOT end an explicit activation. The recorded manual probe SHALL stay the activation, and publication SHALL accept the newest successful hosted no-write probe of the current files on the default branch, manual or scheduled. A run SHALL write only after such a probe has finished.

#### Scenario: Stale probe is renewed
- **WHEN** publication is activated and no successful no-write probe of the current migration files exists
- **THEN** the next scheduled run runs the hosted no-write probe instead of an evaluation and writes nothing
- **AND** the run after it publishes without a new recorded run ID

#### Scenario: Renewal never replaces the activation
- **WHEN** publication is disabled or the recorded run is not a successful manual no-write probe on the default branch
- **THEN** no run renews the probe and no run writes proposals

#### Scenario: Overrides do not renew
- **WHEN** a run with refresh or version overrides finds the probe stale
- **THEN** it fails and names a default-branch run without overrides as the way to renew the probe
