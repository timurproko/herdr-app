# Spec Delta

## MODIFIED Requirements

### Requirement: Cold Git bootstrap precedes remembered folding
Shown enabled Git SHALL complete bounded initial discovery and first reads before remembered folding gates group work. Bulk disclosure SHALL be disabled during first Loading. Saved folds SHALL apply to authoritative sections. Coordinator Loading SHALL end within sixty seconds without authoritative progress, using last-known rows and existing failure feedback, never invented emptiness. Retry cycles SHALL NOT renew this bound; hidden or sleeping apps resume checks on their next lifecycle turn.

#### Scenario: Restart with every section saved collapsed
- **WHEN** ordinary or coordinator Git starts without session PR facts and every repository is saved collapsed
- **THEN** first discovery and normal bounded first reads run despite the saved folds, while bulk disclosure is inert for pointer and keyboard activation
- **AND** Loading is replaced atomically by eligible headers with real counts and saved collapsed bodies, or by authoritative empty/error feedback, and bulk disclosure becomes usable
- **AND** neither fake zero-count headers nor partial successful sections appear beside cold Loading

#### Scenario: Quiet or failed first read
- **WHEN** initial work is deferred, superseded, fails, or loses its task before producing authoritative content
- **THEN** Loading requires active work or a scheduled eligible retry and terminal failures expose existing actionable recovery feedback
- **AND** coordinator Loading ends at the no-progress bound even when a read remains pending or retries remain scheduled
- **AND** hidden, disabled, offline or unverified contexts do not gain read authority from bootstrap

#### Scenario: No read can be admitted
- **WHEN** a shown coordinator has unresolved first inventory but no eligible admission or continuation
- **THEN** it leaves Loading for the existing applicable failure feedback by the bound instead of waiting for a user event
- **AND** Refresh remains usable and a later eligible successful read replaces feedback with coherent rows or authoritative empty content

#### Scenario: A dispatched read never settles
- **WHEN** a coordinator read or its native task never delivers completion or JavaScript cleanup
- **THEN** the panel ends Loading by the bound and retires only obsolete logical demand, not the native execution reservation
- **AND** late replies cannot overwrite a replacement or restore authority after a scope, machine, owner/home or enable-generation change

### Requirement: Shared transient Git read recovery
Every Git panel read SHALL share transient GitHub server, rate and transport recovery, retaining presentation with capped exponential backoff and jitter. Coordinator cold Loading SHALL obey its finite no-progress bound and confirmed coordinator rate limits SHALL expose the existing rate-limit notice. Retry-After and quota reset deadlines SHALL bound automatic retries from below. Admission, coalescing, visibility, disclosure and context guards SHALL remain; actions SHALL NOT replay.

#### Scenario: GraphQL server incident
- **WHEN** any pull list, targeted PR, count, check, discovery or association read receives "gh: Something went wrong while executing your query on 2026-11-29T07:50:03Z. Please include `D878:2B671B:14B16B3C:1F474793:6B0BD92A` when reporting this issue."
- **THEN** no panel text, tooltip or toast contains that message or request ID, previously shown content remains and the read retries silently
- **AND** a group that has never loaded remains in normal Loading without invented data or a red notice until the coordinator's no-progress bound requires existing failure feedback

#### Scenario: Transport and HTTP failures
- **WHEN** an eligible read receives HTTP 500, 502, 503 or 504, timeout, connection reset, DNS/network-unreachable failure or gh unexpected EOF
- **THEN** shared classification produces quiet retry semantics rather than immediate error text or a negative repository/PR fact
- **AND** retry delays grow exponentially with jitter to a sixty-second client cap, without holding an execution reservation during the wait

#### Scenario: Rate timing
- **WHEN** a read receives primary, secondary or abuse rate limiting with Retry-After or an absolute quota reset time
- **THEN** no automatic retry starts before the latest applicable server deadline or the existing fifteen-minute rate floor
- **AND** repeated failures extend shared cooldown without request fan-out, and the existing single explicit manual bypass remains bounded
- **AND** a coordinator shows the existing rate-limit notice and last-known rows, without leaving cold Loading active for the cooldown or claiming a GitHub outage

#### Scenario: Recovery and lifecycle retirement
- **WHEN** a retry succeeds or its panel demand is hidden, disabled, folded or superseded
- **THEN** success clears the applicable failure episode and publishes a coherent replacement; retired demand cannot dispatch or overwrite another context
- **AND** an unrelated successful read cannot prematurely clear another failing read's episode, while equivalent live subscribers still share work

#### Scenario: Association uncertainty
- **WHEN** a footer, discovery or selected-PR association read fails transiently during same-repository navigation
- **THEN** the previous coherent list and pin remain while existing guarded retry resolves the destination
- **AND** failure is not published as an absent PR, null association or permission to focus an unverified agent

### Requirement: Sanitized Git read feedback and private debug evidence
Git feedback SHALL NOT render raw stderr, request IDs or arbitrary exception text. Genuine sign-in, missing CLI and access/not-found conditions SHALL show immediate plain notices; confirmed coordinator rate limits SHALL use the existing rate notice. Coordinator no-progress expiry SHALL use existing failure feedback. Complete failures SHALL remain private debug evidence, excluding credentials and successful data. Shared diagnostics SHALL remain sanitized; logging failure SHALL NOT affect recovery.

#### Scenario: Actionable authentication failure
- **WHEN** gh returns a real HTTP 401, bad credentials or not-logged-in failure
- **THEN** the panel shows a short sign-in instruction, retaining known content without disguising the condition as an outage or endlessly retrying it
- **AND** repository/account context remains truthful without credentials or raw tool output

#### Scenario: Unknown error text and successful user data
- **WHEN** an unrecognized read failure includes gh stderr, an exception or a request ID
- **THEN** no raw fallback text is rendered, and the full failure is retained in private debug evidence rather than misclassified as proof of absence
- **AND** successful PR titles or bodies quoting error text remain unchanged and cannot trigger retry classification

#### Scenario: Prolonged outage
- **WHEN** server or network retries fail continuously for at least five minutes in the current read scope
- **THEN** at most one neutral "GitHub is not responding. Retrying." line is permitted without replacing last-good content; coordinator cold Loading still obeys its shorter finite bound
- **AND** rate cooldown alone does not assert an outage; recovery removes the line and context replacement cannot inherit another scope's outage age

## ADDED Requirements

### Requirement: Coordinator upgrade view state preserves first-load progress
Coordinator Git SHALL restore client-local scope and disclosure without treating saved preferences as loaded inventory or fresh authority. Absent scope SHALL mean tasks; explicit tasks or all SHALL retain their choice. Pre-scope saved folds SHALL migrate as expanded-default exceptions without rewriting rollback data. All valid scope/fold combinations SHALL finish cold loading locally and on ready remote machines under the same bounded-loading contract.

#### Scenario: Upgrade from pre-scope persistence
- **WHEN** a coordinator starts from the actual persisted disclosure record produced before PR 138, with no scope record, either no folds or individual saved folds, and several linked repositories
- **THEN** its default task inventory is read and published before remembered folds gate later refreshes
- **AND** all represented repositories with qualifying PRs appear as rows or real folded headers, not endless Loading or a false empty tab

#### Scenario: Saved new-format combinations
- **WHEN** a coordinator restarts with absent, tasks or all scope and expanded, Collapse all or individual fold exceptions
- **THEN** the chosen scope and folds survive while first reads make progress for Open and Closed
- **AND** scope switching, refresh and repository expansion retain the existing bounded pagination, quiet initialized folds and independently verified worker authority

#### Scenario: Remote and local identity isolation
- **WHEN** equivalent saved state is opened for a local coordinator or a ready pc2 coordinator with several task-linked repositories
- **THEN** reads and publications match that exact source identity without depending on its owner's shell working directory
- **AND** remote failures never substitute local reads, rows or action authority
