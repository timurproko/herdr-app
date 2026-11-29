# Spec Delta

## MODIFIED Requirements

### Requirement: Truthful repository-scoped pull request read notices
The coordinator Git overview SHALL render at most one actionable PR-read failure notice per repository in the selected tab. Transient remote/network failures and rate refusals SHALL remain quiet, retaining last-good presentation or cold Loading. Only genuine sign-in, missing CLI and access/not-found conditions SHALL produce immediate plain read notices. Confirmed missing task PRs SHALL remain absent without UI. No read notice SHALL echo raw tool output.

#### Scenario: One live open PR and three finished merged PRs
- **WHEN** a verified coordinator records one live Open or Draft PR and three finished-task Merged PRs in the same repository, each merged within 24 hours
- **THEN** Open shows only the live PR and Closed shows the three merged PRs without historical worker robots
- **AND** successful reads produce no failure notices in either tab, with repository and global counts of Open 1 and Closed 3

#### Scenario: Failed refresh of known closed history
- **WHEN** precise change evidence invalidates previously loaded historical Merged or Closed facts and replacement reads fail without confirming absence
- **THEN** actionable failures produce no notice in Open and at most one scoped plain read notice in Closed, while transient failures and rate refusals remain quiet
- **AND** last-good eligible rows and counts remain, while expired historical rows and their row-specific failures do not reappear

#### Scenario: Historical failure before state is known
- **WHEN** an initial read fails actionably for a recorded historical-only PR whose GitHub state has not been established, without confirming its absence
- **THEN** at most one history-load notice appears in that repository's Closed section, with no per-PR error line under Open
- **AND** no state, completion date or count is invented for the unread PR

#### Scenario: GitHub answered with a refusal
- **WHEN** GitHub answers a PR read with a genuine access or authentication refusal rather than a rate limit or transient failure
- **THEN** the notice uses short plain wording for the actionable condition rather than raw stderr or a GitHub outage claim
- **AND** several failures in that repository still produce at most one notice in the applicable tab

#### Scenario: Local process failure or timeout
- **WHEN** a Git read exceeds its local command timeout
- **THEN** its last-good eligible PR facts remain or its cold first read stays Loading, with silent bounded retry rather than an immediate notice
- **AND** a genuinely missing gh executable remains actionable, while unrelated abnormal local execution failures are logged and never mislabeled as GitHub outages or echoed verbatim

#### Scenario: Current account cannot resolve the repository
- **WHEN** GitHub explicitly refuses access to the repository or PR with the current login rather than establishing that the recorded PR is missing
- **THEN** the notice identifies access with the current GitHub account rather than a GitHub connectivity outage
- **AND** the panel does not switch the login or discard healthy rows

#### Scenario: Genuine connectivity failure
- **WHEN** applicable PR reads fail because the GitHub connection cannot be established, resets, ends unexpectedly or times out at the transport boundary
- **THEN** last-good rows, counts and layout remain without an immediate error notice and cold first reads retain normal Loading
- **AND** retries remain bounded and other repositories' valid rows remain visible without account switching or automatic enrollment

#### Scenario: Partial recovery and folded sections
- **WHEN** some failed reads recover or a repository section is folded
- **THEN** recovered actionable failures are removed from the summary without hiding remaining applicable actionable failures
- **AND** existing folding and selected-tab notice eligibility remain unchanged, with no folded-group retries or count changes caused by transient failure

#### Scenario: Confirmed missing finished-task PR
- **WHEN** GitHub authoritatively reports that an exact recorded historical-only task PR does not exist
- **THEN** the PR contributes no row, count, notice, neutral hint, tooltip or empty repository header in either tab, even if it previously had cached facts
- **AND** its canonical repository and number are remembered for the app session so manual refresh, webhook invalidation, hide/show and coordinator or panel recreation do not repeatedly request it
- **AND** first confirmation emits one sanitized customization-log line identifying that repository and number, with no raw command output, credentials or task inventory

#### Scenario: Mixed historical results
- **WHEN** a repository's recorded historical links contain both found PRs and confirmed missing PRs
- **THEN** only the found eligible rows contribute to presentation and counts, with no missing-history notice
- **AND** a different repository with the same PR number is independent of the remembered absence

#### Scenario: Missing live-task PR
- **WHEN** an unfinished task records a PR that GitHub confirms missing, including a PR also linked by finished tasks
- **THEN** the PR contributes no row, count, notice, neutral hint, tooltip, worker control or empty repository header in either tab
- **AND** repeated refreshes within five minutes do not re-request it; the next eligible existing shown-panel refresh after five minutes may recheck it once, without a new timer or concurrent duplicate read
- **AND** a corrected recorded URL can be read immediately without clearing unrelated remembered absences, and a successful later read can display the now-existing PR normally
- **AND** repeated missing confirmations still emit only the first sanitized customization-log line for that exact repository and number in the session; finishing the task restores session-long historical suppression

### Requirement: Non-destructive same-context PR refresh presentation
Same-context refresh SHALL retain rows, pins and pagination until replacement is ready. Pending reads, verification and transient failures SHALL NOT replace known rows with empty states. Coordinator return/background updates SHALL use the under-header line, no body Loading or Stale label. Returns SHALL reuse bounded compatible runtime presentation. Different identities SHALL invalidate incompatible facts; retained context SHALL NOT authorize reads or worker actions.

#### Scenario: Delayed manual or webhook refresh
- **WHEN** a manual, webhook, reconnect or show-time refresh is pending for the displayed repository or coordinator home
- **THEN** known rows stay mounted without a temporary empty list or replacement Loading content
- **AND** replacement facts apply directly, preserving expanded webhook depth and resetting manual pagination only when the replacement page is ready

#### Scenario: Transient root or PR read failure
- **WHEN** a same-context Git-root probe or PR refresh fails transiently without authoritative evidence of a changed or absent repository
- **THEN** last-good rows, pin, counts, pagination and association remain exactly as shown without an immediate failure notice
- **AND** existing guarded retries resume normally on success without a blank intermediate frame or treating uncertainty as authoritative absence

#### Scenario: Loading and fleet verification
- **WHEN** the panel has unresolved first reads or the same coordinator home temporarily loses fresh verification
- **THEN** previously shown compatible rows remain with only the under-header moving line for pending work, no body Loading and no Stale text anywhere
- **AND** cold verification uses the ordinary top-left pulsing dot and Loading wording without the moving line or repository headers/counts, extra Verifying header, invented PRs, skeleton values or partial success sections

#### Scenario: Off and on with slow or failed first verification
- **WHEN** a verified coordinator list is switched off and back on and the first current read is slow, interrupted or fails
- **THEN** off uses ordinary Git and clears inventory; on shows standard top-left Loading for the current candidate, never Not a git repository while verification is pending or awaiting retry
- **AND** no previous inventory returns across off/on and retained presentation grants no reads or worker navigation

#### Scenario: Negative completes before toggle without a panel render
- **WHEN** authoritative absence completes without a Git render, then attachment is switched off/on and new verification is pending or fails
- **THEN** top-left Loading appears without old inventory or Stale resurrection
- **AND** only current fresh verification can populate the list

#### Scenario: Changed coordinator owner with verification pending
- **WHEN** a previous owner has a positive or negative result and a different labelled owner begins verification
- **THEN** the current candidate shows top-left Loading rather than ordinary folder Git or the previous inventory
- **AND** only a witnessed authoritative negative matching current dependency identity can suppress Loading

#### Scenario: Authoritative context or membership change
- **WHEN** a different machine, folder or coordinator home is selected, a repository is definitively absent, or authoritative PR/task membership changes
- **THEN** incompatible rows are removed or replaced rather than retained as facts for the destination
- **AND** legitimate pin navigation, task-history expiry and requested folds or tab changes remain allowed layout changes

#### Scenario: Bounded runtime return memory
- **WHEN** a previously visited coordinator is selected again within the same runtime and enable generation
- **THEN** only that exact machine, owner, home and selected-tab previously shown presentation can be restored, subject to current eligibility and fresh action verification
- **AND** the cache is bounded, starts no hidden reads, and persists no PR/task inventory to disk, portable preferences or restart state
- **AND** Git, Crew or attachment disablement and authoritative ownership loss invalidate affected cached presentations

### Requirement: Selected-tab batched Git refresh
Ordinary Git refresh SHALL read only the selected tab's pages, refreshing pending numeric checks even with unchanged head/summary and reusing unchanged settled details. Cooldown retries SHALL re-evaluate current demand. Events SHALL retain main's immediate lifecycle without debounce or inactive-window pause. Enrollment SHALL retain its configuration/Refresh triggers and reuse shared quiet recovery for transient failures. Shown-open safety SHALL retain existing 45/120-second cadences.

#### Scenario: Open shown after Closed was visited
- **WHEN** Open is shown and refresh, webhook or reconnect occurs after Closed rows have loaded
- **THEN** Closed row pages are not reread and last-good Closed totals remain until an authoritative totals/state update arrives
- **AND** a later Closed selection can lazily reconcile its demanded membership without clearing cached final facts first

#### Scenario: Current demand after cooldown
- **WHEN** a Closed page or append is rate-refused and Open is selected before the retry fires
- **THEN** recovery reads Open rather than the hidden Closed tab
- **AND** an already-loaded selected destination retains its expanded depth

#### Scenario: Unchanged checks on any refresh trigger
- **WHEN** an existing row is refreshed and its head and rollup summary are unchanged
- **THEN** known settled check contexts are reused, but pending numeric checks are reread on event, manual, list, targeted and safety paths
- **AND** new rows or changed heads/summaries fetch bounded details under the same read lease without overwriting unrelated row fields

#### Scenario: Main event and window lifecycle
- **WHEN** three repository events are separately dispatched inside two seconds to a shown panel, including an inactive window
- **THEN** main's immediate event path invokes three repository-batched refreshes rather than one debounced refresh
- **AND** enrollment remains per-repository configuration or explicit Refresh work, with failed transient reads recovering through the shared quiet retry policy rather than an independent enrollment scheduler

#### Scenario: Effective repository default changes
- **WHEN** remote gh-resolved routing changes while remote URLs remain unchanged
- **THEN** the canonical agent repository cache is invalidated and rechecked
- **AND** unchanged effective routing still reuses verified identity without a GitHub lookup each footer tick

## ADDED Requirements

### Requirement: Shared transient Git read recovery
Every Git panel read SHALL use one shared failure policy for transient GitHub server, rate and transport failures, retaining presentation and retrying silently with capped exponential backoff and jitter. Retry-After and quota reset deadlines SHALL be lower bounds on automatic retries. Existing execution admission, coalescing, visibility, disclosure and context guards SHALL remain authoritative; actions SHALL NOT be replayed.

#### Scenario: GraphQL server incident
- **WHEN** any pull list, targeted PR, count, check, discovery or association read receives "gh: Something went wrong while executing your query on 2026-11-29T07:50:03Z. Please include `D878:2B671B:14B16B3C:1F474793:6B0BD92A` when reporting this issue."
- **THEN** no panel text, tooltip or toast contains that message or request ID, previously shown content remains and the read retries silently
- **AND** a group that has never loaded remains in normal Loading without invented data or a red notice

#### Scenario: Transport and HTTP failures
- **WHEN** an eligible read receives HTTP 500, 502, 503 or 504, timeout, connection reset, DNS/network-unreachable failure or gh unexpected EOF
- **THEN** shared classification produces quiet retry semantics rather than immediate error text or a negative repository/PR fact
- **AND** retry delays grow exponentially with jitter to a sixty-second client cap, without holding an execution reservation during the wait

#### Scenario: Rate timing
- **WHEN** a read receives primary, secondary or abuse rate limiting with Retry-After or an absolute quota reset time
- **THEN** no automatic retry starts before the latest applicable server deadline or the existing fifteen-minute rate floor
- **AND** repeated failures extend shared cooldown without request fan-out, and the existing single explicit manual bypass remains bounded

#### Scenario: Recovery and lifecycle retirement
- **WHEN** a retry succeeds or its panel demand is hidden, disabled, folded or superseded
- **THEN** success clears the applicable failure episode and publishes a coherent replacement; retired demand cannot dispatch or overwrite another context
- **AND** an unrelated successful read cannot prematurely clear another failing read's episode, while equivalent live subscribers still share work

#### Scenario: Association uncertainty
- **WHEN** a footer, discovery or selected-PR association read fails transiently during same-repository navigation
- **THEN** the previous coherent list and pin remain while existing guarded retry resolves the destination
- **AND** failure is not published as an absent PR, null association or permission to focus an unverified agent

### Requirement: Sanitized Git read feedback and private debug evidence
Git read feedback SHALL never render raw command stderr, request IDs or arbitrary exception text. Only genuine sign-in, missing CLI and access/not-found conditions SHALL show immediate short plain notices. Complete failure text SHALL remain available only in a private local debug log, excluding credentials and successful response data. Shared diagnostics and ordinary episode logs SHALL remain sanitized; logging failure SHALL NOT affect recovery.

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
- **THEN** at most one neutral "GitHub is not responding. Retrying." line is permitted without replacing last-good content or cold Loading
- **AND** rate cooldown alone does not assert an outage; recovery removes the line and context replacement cannot inherit another scope's outage age
