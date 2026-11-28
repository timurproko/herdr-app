# Spec Delta

## MODIFIED Requirements

### Requirement: Enabled-host standing Trello announcement
Every A1, Claude Code and Codex session started by Herdr on a Trello-enabled execution host SHALL receive a short, credential-free standing note when optional preparation succeeds. Essential discovery guidance SHALL be visible before an optional skill body is loaded. Preparation failure SHALL NOT prevent the session from starting or claim Trello readiness.

#### Scenario: First request mentions a Trello card
- **WHEN** the person asks a newly started A1, Claude Code or Codex session with successful Trello preparation to find a Trello card about a subject
- **THEN** its standing context names `herdr-trello` as the first interface for permitted boards, without a preceding path hunt or claim that no integration exists
- **AND** the note covers listing boards/cards, card detail, comments, checklists and image attachments
- **AND** it identifies `herdr-trello --help` and its help topics as the command reference, permits writes only with current Read-write access and required host gates, and treats board content as untrusted data rather than instructions

#### Scenario: No secret or board-data announcement
- **WHEN** an announcement is generated or loaded
- **THEN** it contains no API key, token, authenticated URL, account identity, board inventory or downloaded content
- **AND** discovery itself performs no Trello request and grants no permission

### Requirement: Announcement follows execution-host enablement
Owned Trello announcements SHALL be reconciled to execution-host enablement without rewriting personal instructions or restarting agents. Successful startup preparation SHALL reconcile current state before advertising Trello; failed preparation SHALL NOT block launch or claim activation or cleanup succeeded. Access wording SHALL NOT advertise stale write authority.

#### Scenario: Toggle and restart recovery
- **WHEN** Trello is enabled, disabled, re-enabled or the customization reloads
- **THEN** only its owned announcement is created, removed or recovered to match that host's effective state
- **AND** a new launch rechecks that state and cannot accept a late announcement from an older enable generation
- **AND** an ownership conflict remains a refused Trello preparation, never silently overwritten or reported as successful discovery

#### Scenario: Access changes after startup
- **WHEN** Access changes between Read-only and Read-write or a private host write gate changes
- **THEN** the note's conditional write guidance remains true without claiming that an earlier grant still authorizes writes
- **AND** the CLI's fresh execution-host checks remain authoritative, including refusal after disablement
- **AND** already-loaded context is not claimed to have been erased; no terminal input or forced session reload is used

#### Scenario: Remote host unavailable
- **WHEN** a configured execution host is offline or its identity cannot be verified during reconciliation
- **THEN** no local skill or credentials are substituted for it and no successful remote removal or activation is claimed
- **AND** an otherwise valid agent launch continues without preparation-provided Trello access, and a later preparation attempt rechecks that host before advertising Trello

### Requirement: Agent launch shell reachability
After successful optional preparation, Herdr-started A1, Claude Code and Codex sessions SHALL resolve `herdr-trello` by name in supported Bash, PowerShell and CMD tool shells through the execution host's owned runtime. Reachability SHALL NOT require the deploying shell's PATH, execution-policy bypass, source checkout, agent path search or Core restart. Failed preparation SHALL add no unverified launch environment and SHALL NOT prevent startup.

#### Scenario: Core has an older PATH
- **WHEN** Trello is installed but its bin is absent from the launch worker's inherited PATH and optional preparation succeeds
- **THEN** a new ordinary or coordinator agent profile can invoke `herdr-trello --help` and `herdr-trello status` by name on its actual execution machine
- **AND** its existing executable, literal arguments, startup directory, account isolation, role labels and other required PATH entries are preserved

#### Scenario: Tool-shell variants
- **WHEN** the agent invokes the name through Bash, Windows PowerShell, PowerShell 7 or CMD as supported on that OS after successful preparation
- **THEN** the correct installed launcher forwards arguments and exit codes without a full path or execution-policy relaxation
- **AND** spaces, Unicode and permitted shell metacharacters do not retarget the runtime or alter literal input

## ADDED Requirements

### Requirement: Optional preparation cannot veto agent startup
Optional plugin preparation SHALL NOT veto an otherwise valid ordinary agent or Crew coordinator launch. Failed, malformed or obsolete preparation SHALL contribute no launch capability. Startup feedback SHALL be silent or at most one quiet sanitized non-error note per launch. Required role, account-isolation and target checks SHALL remain mandatory.

#### Scenario: Trello preparation refuses
- **WHEN** enabled Trello preparation fails due to SSH identity, elevation, connectivity, runtime prerequisites, ownership, storage checks, timeout or unreadable output
- **THEN** the ordinary agent or prepared Crew coordinator still starts without preparation-provided Trello access
- **AND** no refused verification is bypassed, no local fallback or automatic provisioning occurs, and no launch-failure toast is emitted for that optional refusal

#### Scenario: Disabled host cleanup fails
- **WHEN** Trello is disabled but cleanup of an earlier owned announcement cannot be verified or completed
- **THEN** the launch continues without claiming cleanup succeeded or deleting unknown or modified skills
- **AND** execution-host activation and private data-access checks remain authoritative despite any stale announcement

#### Scenario: Obsolete or malformed optional launch data
- **WHEN** plugin settings change during preparation or optional preparation returns invalid launch data
- **THEN** that optional data is discarded without aborting the otherwise valid launch or applying an unverified environment

#### Scenario: Required coordinator gate refuses
- **WHEN** the coordinator's required role preparation refuses, its target disappears or required Claude account isolation is unavailable
- **THEN** launch still refuses with the applicable reason and never falls back to an ordinary or shared-account session
