# plugin-integrations Specification

## Purpose
Define how optional panels and external integrations compose with the workspace, stop work when disabled, and keep account and operational effects separate from public configuration.

## Requirements

### Requirement: Independent plugin lifecycle
The app SHALL expose independent plugin controls for Files, Git, Usage and optional external integrations. Disabling a plugin SHALL hide its entrypoints and stop new plugin work while preserving user preferences. Already-started work SHALL NOT initiate follow-up work or overwrite newer state after disablement.

#### Scenario: Both sidebar panels disabled
- **WHEN** the user disables both Files and Git
- **THEN** the sidebar and its toggle are hidden without deleting panel preferences or existing file-viewer tabs

#### Scenario: Usage disabled during collection
- **WHEN** Usage is disabled while a collector is in flight
- **THEN** its entrypoints disappear and no new collection is started
- **AND** a stale result cannot overwrite state from a later enable generation

### Requirement: Explicit file operations
Files SHALL resolve paths on the selected machine, reuse an unambiguous existing viewer in the current space, and require confirmation before recycling captured entries. Recycling SHALL use that machine's supported trash/recycle facility and SHALL have no permanent-delete fallback.

#### Scenario: Unsupported trash facility
- **WHEN** a confirmed file deletion cannot use a supported recycle facility
- **THEN** the app reports failure without retrying permanent deletion or another machine

#### Scenario: Existing file viewer
- **WHEN** the user opens a file with an unambiguous existing viewer for the same full path in the current space and machine
- **THEN** the app activates that viewer rather than creating a duplicate

### Requirement: Git and automation authority boundaries
Git SHALL present repository/PR/CI information for the captured repository, or the verified coordinator's task-linked repositories while fleet attachment is enabled. Its only GitHub write SHALL be a merge the person confirms in the details dialog. Webhook notices SHALL be authenticated invalidation hints, not fix authority. Automatic fix behavior SHALL default to off and require explicit user configuration plus independent evidence and policy gates before messaging an agent.

#### Scenario: Unconfigured automatic fix
- **WHEN** a CI failure notice arrives with automatic fix unconfigured
- **THEN** the app does not provision automation or send an agent a fix request

#### Scenario: Webhook authentication rejected
- **WHEN** a webhook request has an invalid signature
- **THEN** it is rejected without delivering an invalidation to authenticated subscribers
- **AND** source publication does not supply a bypass token or webhook secret

#### Scenario: Aggregate presentation grants no automation permission
- **WHEN** the coordinator overview displays task PRs from several repositories
- **THEN** merely displaying those links does not enroll repositories, change auto-fix scope or send any worker a message

#### Scenario: Only a confirmed person-started merge writes to GitHub
- **WHEN** a PR is merged from Git
- **THEN** the person clicked the merge button and confirmed it in the details dialog, and the merge ran on the panel's or verified coordinator's machine under the login the confirmation named
- **AND** no notice, refresh, webhook, agent or automation merges, queues, enables auto-merge or bypasses branch rules

### Requirement: Usage and account privacy
Usage and account integrations SHALL keep credential stores, live account selection, usage caches and session data machine-local. Credential access or refresh SHALL be disclosed as operational behavior, not described as a visual-only theme. Public examples SHALL NOT contain real account-linked pins or privileged automation choices.

#### Scenario: Fixture-only usage regression
- **WHEN** usage and account behavior is tested without configured providers
- **THEN** tests use isolated made-up account stores and mocked provider transport
- **AND** do not read or refresh the user's installed provider credentials

### Requirement: Optional companion compatibility
External companion actions SHALL require explicit feature configuration and verified prerequisites. Unsupported A1 protocols or stale exact-session identity SHALL refuse control without restarting agents, injecting input or mutating unrelated sessions. External private shell wiring SHALL NOT be required for base installation or represented as installed by deployment.

#### Scenario: Incompatible running A1 session
- **WHEN** a configured color/control integration encounters an unsupported protocol or stale session identity
- **THEN** it reports unavailability without modifying another session or restarting the existing agent

#### Scenario: Standalone install without private shell profiles
- **WHEN** the app is built and installed without external dotfiles-managed shell hooks
- **THEN** base layout and plugin configuration remain available
- **AND** optional shell-reporting limitations are documented rather than silently installing private profile integration

### Requirement: Verified fleet integration identity
Fresh fleet action bindings SHALL require a live Crew owner and exact machine-qualified task-terminal membership with matching home identity and labels. Closed-task PR reads SHALL require validated same-home verified status, not a former worker. Remembered last-verified identity SHALL permit presentation and space-only block ordering, not new Git inventory reads, cross-space colour writes, messaging, worker navigation or terminal movement. Unknown action identity SHALL fail closed.

#### Scenario: Existing Crew identity
- **WHEN** read-only Crew status identifies its home, a live owner terminal and task terminals matching live worker labels and the current space model
- **THEN** only the owner's actual coordinator space and that home's unique fleet space are related
- **AND** the same local terminal or task ID on another machine cannot join that pair

#### Scenario: Ambiguous or moved terminals
- **WHEN** a worker label disagrees with the task record, workers span several candidate fleet spaces, or the owner is missing or replaced
- **THEN** the app refuses new ambiguous attachment and aggregate actions
- **AND** completed authoritative evidence removes an invalid prior attachment, while an incomplete refresh alone does not erase remembered last-verified presentation
- **AND** a later response from the previous binding cannot restore it

#### Scenario: Presentation is not authorization
- **WHEN** a remembered attachment is visible before fresh live action identity is verified
- **THEN** the display permits nested child rows, matching badge colour, local folding and same-machine space-only block ordering, but not new aggregate reads, colour writes from a child's menu to the coordinator, worker focus, messaging or tab/terminal movement
- **AND** a direct colour write uses the captured native space identity independently of remembered attachment
- **AND** same-home closed-task reads still require independently verified owner/status provenance
- **AND** existing stale-binding and generation checks continue to refuse obsolete requests

#### Scenario: Remembered coordinator without current inventory
- **WHEN** attachment is enabled or restored from host-local memory before current status and inventory are verified
- **THEN** the selected remembered coordinator shows the standard Loading working bulb rather than ordinary folder Git or a restored prior-toggle PR inventory
- **AND** presentation memory contains no PR/task inventory, grants no action freshness and does not alter Crew ownership, task records or running agents

### Requirement: Coordinator task pull request overview
With attachment and Git enabled, a verified coordinator SHALL default to deduplicated task PRs from its Crew home's eligible live and closed tasks, using validated discovery when supported and recorded links otherwise. Task scope SHALL retain existing live and bounded-history eligibility and task counts. An explicit All choice SHALL instead use repository-wide pages for the same verified repository universe. Other spaces and attachment-off mode SHALL retain folder Git.

#### Scenario: Coordinator outside a repository
- **WHEN** the coordinator is selected in its non-repository home and eligible live or closed tasks have PRs in different repositories with task scope selected
- **THEN** the panel shows those task PRs grouped by repository instead of reporting that the coordinator home is not a repository
- **AND** unrelated PRs in those repositories are absent and no single PR is pinned as the coordinator's active PR

#### Scenario: Duplicate PR numbers and shared tasks
- **WHEN** different repositories both have PR number 12 or several eligible live or closed tasks share one PR
- **THEN** PRs in different repositories remain distinct and tasks sharing the same full PR identity produce one row and one count
- **AND** a live task takes precedence for the robot and worker navigation, while historical-only rows have neither
- **AND** row menus and CI facts retain the correct repository and URL

#### Scenario: Task eligibility and removal
- **WHEN** a task remains working or reported with its exact live worker terminal, including an idle, done or blocked agent
- **THEN** its known PR remains eligible in task scope, including a plan awaiting approval
- **AND** a completed closed task can retain its validated PR under the bounded history policy without a live former worker
- **AND** stopped, failed or absent non-closed task records do not gain historical eligibility

#### Scenario: Unreported tasks
- **WHEN** an eligible task has not reported yet and supported discovery supplies a canonical known PR URL
- **THEN** that PR is eligible without waiting for a report or changing recorded Crew state
- **AND** task scope does not guess links through branches, terminal footers, transcripts or repository-wide inventories
- **AND** the panel shows no generic incomplete-list notice or replacement explanation

#### Scenario: Uncluttered aggregate header
- **WHEN** the consolidated coordinator Git panel is displayed
- **THEN** its normal Git title and controls remain without the heading text `Recorded task PRs`
- **AND** the notice `Recorded PRs · possibly incomplete until tasks report` is absent entirely, with no replacement text
- **AND** repository-specific errors and setup or enrollment controls retain their existing purpose

#### Scenario: Newly recorded PR
- **WHEN** `crew status --all --json --discover-prs` supplies a newly recorded or discovered PR for an eligible task from the verified coordinator's home
- **THEN** the next local-context refresh adds that PR to task scope without a terminal restart or coordinator folder change
- **AND** the source remains isolated behind the existing bounded status-reader adapter

#### Scenario: Ordinary mode restored
- **WHEN** attachment is disabled or a non-coordinator space is selected
- **THEN** aggregate work stops and Git resumes its existing selected-folder behavior, including its ordinary pin, pagination and repository actions

### Requirement: Bounded aggregate reads and invalidation
Aggregate reads SHALL be read-only, machine-bound and limited to a shown enabled Git panel. New local task links SHALL trigger bounded repository-batched targeted reads. Events, explicit refresh and the shown-open safety fallback SHALL refresh mutable facts, reusing session-final facts. Selection, plugin or ownership changes SHALL invalidate stale subscribers and actions without duplicating a shared read. One repository's failure SHALL NOT erase valid rows from another.

#### Scenario: Refresh and repository events
- **WHEN** the panel opens, the user refreshes, or a relevant authenticated repository event arrives
- **THEN** it refreshes appropriate mutable linked PR state and checks and retains unaffected repository rows and cached final facts
- **AND** timer-based local Crew membership checks do not themselves periodically re-fetch unchanged GitHub PR or CI facts

#### Scenario: Hide, disable or switch during a request
- **WHEN** Git is hidden or disabled, Crew or attachment is disabled, or the selected coordinator binding changes during a read
- **THEN** no new aggregate follow-up read starts from that obsolete request
- **AND** its late result cannot populate the next context or authorize a stale agent-focus action
- **AND** another independently current subscriber can reuse the same correctly routed in-flight read without inheriting coordinator authority

#### Scenario: Repository unavailable
- **WHEN** one linked repository is inaccessible to that machine's GitHub login
- **THEN** the panel preserves other repositories' valid rows and reports a scoped incomplete result for actionable failures, while rate refusals remain quiet
- **AND** it does not switch accounts, install companions or enroll webhook repositories automatically

### Requirement: Crew project names preserve safe dots
Crew Projects settings SHALL derive registration names from folder basenames while preserving safe dots. Accepted names SHALL contain 1–40 lowercase ASCII letters, digits, dashes or dots, start with a letter or digit or with one dot followed by a letter or digit, contain no consecutive dots and end with no dot. Naming guidance SHALL describe these constraints. Existing valid dotted registrations SHALL remain visible and removable by their exact registered names.

#### Scenario: Dotted project folder
- **WHEN** the user adds `D:/Git/agentnumberone.dev` to Crew Projects
- **THEN** the app requests registration as `agentnumberone.dev` rather than `agentnumberone-dev`

#### Scenario: Dot folder keeps its dot
- **WHEN** Crew lists `xrbuild` for `D:/Git/xrbuild` and the user adds `D:/Git/xrbuild/.xrbuild`
- **THEN** the app requests registration as `.xrbuild`, distinct from `xrbuild`
- **AND** Settings shows the `.xrbuild` row and removing it requests removal of the exact name `.xrbuild`

#### Scenario: Dotted registration returned by Crew
- **WHEN** Crew lists a registration named `agentnumberone.dev` with its folder
- **THEN** Settings shows that folder as a project row
- **AND** removing or unticking it requests removal of the exact name `agentnumberone.dev`

#### Scenario: Invalid derived name
- **WHEN** a folder basename cannot produce a name under the naming policy
- **THEN** Settings reports the naming constraints without sending a registration request

#### Scenario: Name boundaries
- **WHEN** Settings derives a project name or interprets a listed registration
- **THEN** its accepted name satisfies the length, starting-character and dot restrictions, counting a leading dot within the 40 characters
- **AND** safe dots within the 40-character result are not replaced with dashes

### Requirement: Crew project refusals retain authority and origin
Settings SHALL summarize failed Crew project changes with concise, actionable, sentence-case text and full stops, never usage dumps or multiline raw output. Home-ownership refusals SHALL remain about Crew's home. Rejected names SHALL NOT trigger alternative-name retries or false success. Batch changes SHALL retain successes and identify failures. Full raw output SHALL appear only in existing diagnostics or logs, if available.

#### Scenario: Older Crew rejects dotted registration
- **WHEN** Crew refuses a requested dotted project name, including a response starting with `Usage:` after an optional `crew:` prefix
- **THEN** Settings shows `Could not add {folder}. Crew did not accept the project name {name}; update the Crew tool and try again.` when the installed tool is not known to be outdated
- **AND** when that machine's Crew tool is known to be outdated, it shows `Could not add {folder}. Update the Crew tool on {machine} and try again.` instead
- **AND** the app does not retry with a dash-only name or show the project as registered

#### Scenario: Crew home owned by another terminal
- **WHEN** an add or remove fails because Crew reports that its home is read-only and owned by another terminal
- **THEN** Settings summarizes the home-ownership refusal in one sentence and directs the user to the owning session
- **AND** the selected folder is shown only as the attempted operation's target, not as the owner-locked resource

#### Scenario: Partial batch failure
- **WHEN** one folder change fails while other selected changes succeed
- **THEN** Settings retains the successes, identifies each failed operation with concise guidance and refreshes Crew's authoritative list
- **AND** no failure includes a usage block or multiline command output

#### Scenario: Missing or non-repository folder
- **WHEN** Crew reports that the attempted folder is not a git repository or is missing
- **THEN** Settings names that cause in one sentence with guidance to choose an existing git repository

#### Scenario: Registration conflict
- **WHEN** Crew reports that the name already points at another folder, is taken, or the project is already registered
- **THEN** Settings summarizes the registration conflict in one sentence with guidance to use another name or the existing registration as appropriate

#### Scenario: Failed removal
- **WHEN** Crew refuses a Remove action from a row or an unticked folder
- **THEN** Settings applies the same concise presentation rules using the removal target, without an additional raw-output wrapper
- **AND** unfinished-task and pending-working-copy refusals retain their relevant recovery guidance

#### Scenario: Unrecognized command failure
- **WHEN** a project change fails with another command or transport error
- **THEN** Settings shows `Could not add {folder}.` or the corresponding removal text, followed only by the first output line trimmed to one sentence when present
- **AND** blank output keeps only the operation failure, and usage text is never included even when it appears later in the output

### Requirement: Shared authenticated relay lifecycle
The enabled Git integration SHALL own one authenticated relay connection per desktop relay scope, mounted with non-footer workspace chrome. Git's shown panel and Custom availability SHALL consume independent subscriptions without duplicate socket owners. Hiding Git SHALL stop its PR reads but SHALL NOT stop update hints. Disabling Git SHALL stop all relay subscriptions while independent Custom polling remains available.

#### Scenario: Hidden Git and unrelated selected repository
- **WHEN** Git is enabled with valid local relay setup and the Git panel is hidden or switches repositories
- **THEN** Custom's update subscription stays active for its fixed repository
- **AND** the panel performs no new hidden PR reads and does not reconnect or retarget the update transport

#### Scenario: Panel and update subscriptions overlap
- **WHEN** Git's panel and updates both need the same configured relay
- **THEN** they share one authenticated socket and receive independently filtered invalidations
- **AND** duplicate mounts, replacement and reconnect cannot leave parallel owners or stale publishers

#### Scenario: Git disabled or setup absent
- **WHEN** Git is disabled, local credentials are missing or invalid, the relay is absent, or the customization repository is not enrolled
- **THEN** Custom continues independent periodic and startup/idle catch-up without provisioning accounts, keys or webhooks
- **AND** disabled Git closes transport and rejects stale callbacks; absent or invalid setup does not retry on every render
- **AND** an otherwise valid relay with no matching repository enrollment produces no matching update hints and leaves polling as the fallback

### Requirement: Minimal validated merge notice metadata
The relay SHALL retain raw-body HMAC verification, authenticated subscriptions and bounded input, client and deduplication limits. Notices SHALL add only validated push ref or PR action, merged boolean and base branch needed for main filtering; credentials and full GitHub payloads SHALL NOT be forwarded. Old consumers SHALL remain compatible and notices without new fields SHALL NOT imply a merge.

#### Scenario: Matching main metadata
- **WHEN** an authenticated GitHub push or pull-request body contains valid branch and merge fields
- **THEN** subscribers receive only the existing repository, event and delivery metadata plus the minimal applicable fields
- **AND** no body text, account details, webhook secret or client token is published into shared state, preferences or logs

#### Scenario: Forged or malformed notice
- **WHEN** signature verification fails or optional merge fields have invalid types, lengths or shapes
- **THEN** invalid signatures deliver no notice and malformed fields never satisfy the update filter
- **AND** unrelated valid Git CI invalidation behavior is preserved

#### Scenario: Explicit relay rollout
- **WHEN** the application is installed without the person redeploying the old relay or enrolling this repository
- **THEN** periodic authoritative availability checks still operate
- **AND** no cloud deployment, enrollment, private-key sync or automatic credential repair occurs

### Requirement: Shared Git pull request metadata
Git SHALL share natural-width metadata across all row variants, without Owner badges. The byline SHALL flow left with constant gaps and trailing space. Status tasks, checks and review-decision text SHALL flow left; labels SHALL form a right-aligned group with intervening space and no preceding dot. Full wording SHALL remain while the line fits; actual overflow SHALL compact tasks/time before secondary clipping. Checks SHALL never shrink, wrap or truncate. Full values SHALL remain in tooltips.

#### Scenario: Ordinary and coordinator rows
- **WHEN** an owner-authored PR with tasks, checks and labels is displayed in either view and either tab
- **THEN** tasks and checks flow naturally from the left without an Owner badge, while assigned labels form an ordered group at the right content edge
- **AND** pinned, scrolling and motion-preview rows use the same presentation

#### Scenario: Natural lower-line spacing
- **WHEN** full number, author, time or status content fits the available line, including around 390px panel width
- **THEN** the byline and left status run use natural widths without stretched, percentage or equal-width cells
- **AND** constant gaps and dots separate present left-run groups, without leading, trailing or doubled dots; no dot separates that run from labels
- **AND** free status space lies between the left run and the label group, or at the end when no label exists
- **AND** overflow first shortens task wording or byline time before secondary clipping

#### Scenario: Missing metadata items
- **WHEN** a PR lacks tasks, checks or labels
- **THEN** only present left-run items and their separators occupy the left run, while any labels remain anchored to the right edge even when checks or tasks are absent
- **AND** no visible empty label placeholder, reserved right-hand label width or redundant separator is shown when there are no labels

#### Scenario: Task counts and review decision change
- **WHEN** a checklist changes between untouched, partial and complete, check counts change, or a separate review decision appears or disappears
- **THEN** present left-run items take their natural places as tasks, checks and separate review-decision text without changing title geometry, line positions or block height
- **AND** the label group's right edge does not move with those changes
- **AND** compact or clipped content remains available through full-value hover text

#### Scenario: Checks take priority at supported widths
- **WHEN** metadata renders at any supported panel width and zoom, including 280/320/360/390/480px at 75–200% zoom and explicitly 130%
- **THEN** the checks icon and full count remain contained, without clipping, ellipsis or wrapping, including one-, two- and three-digit totals such as 1/1, 3/10, 11/11, 99/99 and 101/101
- **AND** checks use their complete natural width before lower-priority content is clipped
- **AND** the matrix includes the screenshot's approximately 390px panel, with no shortening while the complete line fits

#### Scenario: Compact whole task progress
- **WHEN** the whole metadata line cannot fit with full task wording
- **THEN** the row uses a complete compact task fraction such as an icon with 2/2 before reducing secondary text
- **AND** remaining overflow reduces separate review-decision text first and label text next, while checks remain complete and the compact task fraction stays whole
- **AND** clipping stays within the fixed-height line with no overlap or lone ellipsis; full task progress, labels and review values remain available in tooltips

### Requirement: GitHub label presentation
Git PR cards SHALL display only assigned managed delivery-workflow stage labels, collapsed into the existing single bottom-right chip. All other GitHub labels SHALL be absent from card content and tooltips, with no empty label reservation. Managed captions, aliases, precedence, assigned-colour text, raised fill, 6px side padding, availability and guarded actions SHALL remain unchanged. The strip SHALL stay bounded and right-aligned without extra row height.

#### Scenario: Under review label
- **WHEN** a PR has the label named `🤖 Under review` with GitHub colour `840479`
- **THEN** the row displays one plain `Review` chip at the bottom-right content edge, without an emoji, outline or separator dot before the group
- **AND** no duplicate title-line stage or stage tooltip appears
- **AND** its readable purple text derives from that assigned hex while the existing subtle raised fill and 6px side padding remain unchanged, rather than becoming an ordinary GitHub-colour pill

#### Scenario: Several labels in a narrow panel
- **WHEN** assigned labels include several managed aliases and unrelated labels beside the preceding metadata
- **THEN** only the winning managed stage appears in the bounded single-height strip, with existing alias collapse and deterministic precedence
- **AND** unrelated labels do not consume visible or measurement width, cause task compaction or enter clipping-summary tooltips
- **AND** existing stage overflow and whole-task compaction rules remain unchanged without overlap or a lone ellipsis

#### Scenario: Different hues and extreme colours on dark palettes
- **WHEN** managed labels with green, amber, purple, red, blue, near-black or near-white colours appear on a dark panel palette
- **THEN** managed stages derive their text from the assigned hex with the existing enabled-text contrast safeguard, while retaining unchanged raised fill and no outline
- **AND** colours of unrelated labels neither create a pill nor affect stage colour selection

#### Scenario: Light palette and palette changes
- **WHEN** the effective panel palette is light or changes between light and dark
- **THEN** managed-stage text remains readable against its existing raised chip fill without changing that fill
- **AND** unrelated labels remain hidden without requiring a restart

#### Scenario: Shared rendering and invalid colour
- **WHEN** labels appear in ordinary or coordinator views, in either tab, or in pinned, held and motion-preview rows
- **THEN** all use the same workflow-only presentation without changing left-run spacing or row geometry
- **AND** an invalid or missing managed colour uses the existing neutral theme fallback rather than hiding its stage
- **AND** native measurement probes and motion-preview controls remain noninteractive

#### Scenario: Stable right content anchor
- **WHEN** rows with different task progress, check widths, absent checks or absent tasks display assigned labels at the same panel width and zoom
- **THEN** the managed chip retains its established reduced trailing gap, not the panel border
- **AND** adding or removing unrelated labels adds no separator, placeholder or width reservation and does not alter line geometry or row height
- **AND** removing the final managed label removes the entire right-hand label reservation even if unrelated labels remain assigned

#### Scenario: Dependency and repository-specific labels
- **WHEN** a PR has only labels such as `dependencies`, `github_actions` or arbitrary repository-specific names
- **THEN** its card shows none of those labels as pills, buttons, hover text, accessibility text or hidden measurement text
- **AND** tasks, checks, separate review-decision content and ordinary PR actions remain unchanged

### Requirement: Labels share PR data refresh
PR labels SHALL be obtained with existing PR reads rather than additional per-row requests. Mutable PR labels SHALL refresh with other row facts on panel opening, manual refresh, reconnect and relevant webhook invalidation, including pull_request labeled and unlabeled actions. Session-final rows SHALL reuse cached labels unless precise change evidence invalidates them. Stale replies SHALL NOT restore labels in another context, and unchanged PRs SHALL NOT acquire periodic label polling.

#### Scenario: Existing repository and targeted reads
- **WHEN** a PR is loaded through a paginated repository list, an older active-PR lookup or a coordinator task lookup
- **THEN** its assigned label names and colours are included in that same PR read
- **AND** no additional label request is started for the row

#### Scenario: Label added or removed
- **WHEN** a relevant authenticated pull_request labeled or unlabeled event identifies a loaded PR as changed
- **THEN** the corresponding existing refresh path updates its labels from authoritative PR data
- **AND** removing the final label removes its visible pills and any now-redundant separator without changing the line height or leaving a visible placeholder or horizontal reservation

### Requirement: Consistent visible Git metadata separators
PR metadata separators SHALL use one visibly larger but muted dot treatment with equal spacing on both sides and vertical centring against adjacent text and icons. This treatment SHALL apply to every PR metadata separator in the Git panel, including the number/author byline and status items.

#### Scenario: Byline and status separators
- **WHEN** a PR row displays its number/author byline and multiple status metadata items
- **THEN** each dot uses the same size, muted colour, balanced spacing and vertically centred placement
- **AND** ordinary and coordinator views show the same separator treatment

### Requirement: Collapsible coordinator repository sections
Nonempty coordinator sections SHALL inherit the initially expanded global default with local exceptions. Headers SHALL show canonical repository, last-known selected-tab eligible task PR count and chevron, with existing section and Agents count/spacing styles. Names SHALL truncate only on overflow, with a full-name tooltip then. After bootstrap, folding SHALL quiet PR reads and retain counts until expansion. Notice-only sections SHALL have no header.

#### Scenario: First display
- **WHEN** a repository has known selected-tab PRs, no saved individual exception and appears in the coordinator overview
- **THEN** its section follows the saved global disclosure default after initial bootstrap, or starts expanded when no global choice exists, with the corresponding section chevron
- **AND** its header shows canonical repository name and last-known selected-tab count immediately before the chevron, with the same number style and number-to-chevron gap as an Agents group header

#### Scenario: Collapse and expand one repository
- **WHEN** the user clicks a nonempty repository header or its chevron
- **THEN** only that repository section toggles, using the existing section interaction and visual style
- **AND** its name, last-known count and chevron remain visible while body rows and scoped errors or repository-specific diagnostics are hidden when folded
- **AND** reopening immediately requests its normal eligible refresh and restores retained rows and scoped notices without changing the Open/Closed tab or selecting a PR
- **AND** the single enrollment footer remains visible independently of section folding

#### Scenario: Fold state survives panel changes
- **WHEN** an initialized repository is collapsed and the user changes Open/Closed tabs, refreshes, changes coordinator selection, or closes and reopens the panel without a later bulk toggle
- **THEN** it retains its local folded state independently of other repositories and starts no repository PR refresh while folded, except bounded cold bootstrap when no initialized presentation exists
- **AND** panel recreation restores saved state through the same local persistence mechanism as Spaces machine folding, deferring its read gate until cold bootstrap completes when needed
- **AND** this UI state is not exported as a portable preference or written to Crew records

#### Scenario: Counts update while collapsed
- **WHEN** events, task-link updates, manual Refresh or local lifecycle work concern an initialized folded repository
- **THEN** its header retains its last-known count for the selected tab, without new PR reads or count-only reads
- **AND** switching Open/Closed uses that tab's last-known count and eligibility without reading the folded repository or asserting unknown totals as complete
- **AND** expanding refreshes eligible PR facts and reconciles counts under the ordinary history and membership rules
- **AND** folding does not create an empty-list message solely because all known sections are folded

#### Scenario: Long repository name
- **WHEN** a canonical repository name is rendered in a wide or narrow panel
- **THEN** it uses all width not reserved for the count, chevron and existing header insets
- **AND** fitting names have no repeat-only tooltip, while overflowing names truncate with the full canonical name on hover
- **AND** count and chevron geometry remains stable for one-, two- and three-digit values

#### Scenario: Incomplete repository count
- **WHEN** a visible repository has authoritative selected-tab rows plus unresolved admitted identities
- **THEN** its number is the known eligible selected-tab row count, with existing loading hover and accessibility feedback identifying incomplete knowledge rather than an asserted complete total
- **AND** unread identities invent no PR state or count, while complete visible counts have no repeat-only count tooltip
- **AND** a repository with only an applicable initial failure notice has no header or count

### Requirement: Non-destructive fleet status refresh
Refreshing fleet status SHALL distinguish pending or failed transport from a completed relationship result. Starting a read or receiving a read error SHALL NOT overwrite a previously verified binding with an authoritative absence. Successful status/binding replacement SHALL publish atomically, and obsolete read completions SHALL NOT replace newer facts. Retained display SHALL be bounded to persisted exact pair identities, not renewed action freshness.

#### Scenario: Error after a verified result
- **WHEN** a refresh fails after the same machine published a verified pair
- **THEN** the persisted verified pair remains available for identity-scoped presentation without being replaced by a fresh empty binding or expiring merely due to elapsed time
- **AND** the failure does not reset verification age or bypass live identity checks

#### Scenario: Fresh negative result
- **WHEN** a current successful read and coherent live model establish that no eligible pair exists
- **THEN** consumers observe the completed negative result, not the older cached pair
- **AND** a retry or result from a superseded generation cannot restore old ownership

#### Scenario: Shared refresh entrypoints
- **WHEN** Git manual refresh, existing relay invalidation, Spaces lifecycle or periodic Crew refresh runs
- **THEN** all consumers observe the same non-destructive refresh policy
- **AND** no extra healthy polling loop, companion or cross-machine inference is introduced; bounded unverified-fleet recovery uses the existing periodic lifecycle without a second scheduler

### Requirement: Stale coordinator presentation without action authority
When strict fleet action context is unavailable, the coordinator SHALL retain its shown same-home list with only the under-header moving line for pending reconciliation, no body Loading and no Stale label. Cold context SHALL show top-left Loading below Open/Closed. Retained context SHALL NOT authorize GitHub reads or worker navigation. Fresh verification SHALL restore operation or replace invalid context. PR/task inventory SHALL NOT persist for restart.

#### Scenario: Status unavailable beyond action freshness
- **WHEN** a status read fails or times out after strict action freshness expires while the verified pair's native spaces still exist
- **THEN** the sidebar stays attached and previously shown Git rows, counts and folds remain with the moving line while reconciliation is pending, no body Loading and no Stale label
- **AND** no new aggregate read or robot navigation uses the retained context as authorization
- **AND** Stale, the removed task heading and the generic incomplete-list notice do not appear in the header
- **AND** the line stops when work finishes or fails rather than animating solely because a retry deadline or unresolved total remains

#### Scenario: Cold restart before verification
- **WHEN** the selected coordinator is restored from durable pair identity but no task/PR facts have been verified in this runtime
- **THEN** Git shows its standard top-left Loading text and pulsing dot without repository headers/counts or the moving line, rather than switching to folder-based non-repository mode or showing partial sections
- **AND** only a fresh verified same-home status result can start task-linked GitHub reads

#### Scenario: Different selected space or confirmed home change
- **WHEN** the user selects another space or a completed read disproves or changes coordinator/home ownership
- **THEN** stale rows are not displayed or reused as facts for the unrelated destination
- **AND** ordinary folder Git and existing stale-generation guards remain intact

### Requirement: Bounded finished-task pull request history
Completed tasks from the verified coordinator's Crew home SHALL contribute validated Open/Draft PRs without live workers, including closed tasks and reported tasks whose terminals ended or disappeared. Historical-only Merged/Closed PRs SHALL appear only within 24 hours of GitHub completion. Live sources SHALL win deduplication and retain worker navigation. Completed nonlive records SHALL grant no worker action; fresh owner/status and bounded reads remain required.

#### Scenario: Worker finishes before merge
- **WHEN** a same-home task becomes closed and loses its live worker while its validated task PR remains Open or Draft on GitHub
- **THEN** that PR remains in the coordinator's Open tab and repository/global counts
- **AND** it has no worker robot or navigation unless another eligible live task shares it
- **AND** finishing the final worker does not discard same-home PR history while its verified coordinator remains live

#### Scenario: Conservative Closed history
- **WHEN** a historical-only task PR is Merged or Closed on GitHub
- **THEN** it appears in the Closed tab and counts only within 24 hours of its authoritative merge/close timestamp
- **AND** older or undated historical closed PRs do not appear or leave empty repository headers
- **AND** PRs still linked by eligible live tasks retain normal Closed behavior regardless of age

#### Scenario: Live task shares a historical PR
- **WHEN** several completed tasks and an eligible live task link the same repository and PR number
- **THEN** the panel fetches, displays and counts one full PR identity and retains the live task's navigation control
- **AND** closing that live task removes its worker navigation but does not remove an otherwise eligible historical PR
- **AND** a stale captured callback cannot navigate to the former worker

#### Scenario: No recorded PR or wrong home
- **WHEN** a reviewer or scout has no PR, a task link is malformed, or status does not belong to the verified coordinator's crew home and owner
- **THEN** that record adds no historical row, count or worker target
- **AND** matching task names, repository names or local terminal IDs on another machine cannot bypass provenance checks

#### Scenario: Existing bounded reader and refresh
- **WHEN** historical candidates are read or updated by the shown enabled aggregate panel
- **THEN** recorded-only status includes completed tasks through the advertised fleet view when available or legacy --all JSON, with separate lower-priority discovery when supported, retaining response-size, task-count and finite transport bounds
- **AND** targeted GitHub reads retain their concurrency and batch bounds
- **AND** webhook/manual refresh and the eligible state-and-check fallback handle mutable PR transitions without repository-wide inventory, while unchanged final facts are reused and historical expiry needs no GitHub request

#### Scenario: Reported task outlives its terminal
- **WHEN** fresh same-home status reports a completed task as reported but its terminal has ended or been removed
- **THEN** that task's PR is admitted as read-only history rather than blocking the entire coordinator on Loading
- **AND** no terminal, adoption, colour or navigation authority comes from that completed record
- **AND** a still-working task with incomplete native membership remains unverified, and a still-live reported terminal must retain exact native membership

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

### Requirement: Single coordinator enrollment footer
The coordinator Git panel SHALL show at most one non-shrinking **Add this repo** footer below its scrolling repository sections, using the shared quiet sidebar action row. Choices SHALL be confirmed unenrolled canonical owner/name values, deduplicated in rendered section order, including folded sections. Unknown membership SHALL stay quiet; zero choices SHALL remove the row. Global missing setup SHALL take precedence. Ordinary Git SHALL use the same action-row appearance without a choice menu.

#### Scenario: Zero, one or several unenrolled repositories
- **WHEN** existing membership facts confirm zero, one or several rendered repositories as unenrolled
- **THEN** zero choices produces no enrollment footer and one or several choices produces exactly one footer with a dropdown
- **AND** the dropdown always opens a repository-choice menu, even with exactly one choice
- **AND** enrolled, unknown and pending repositories never appear as choices

#### Scenario: Section order and duplicate links
- **WHEN** several PRs or tasks share repository identities and repository sections have an established render order
- **THEN** each confirmed unenrolled repository appears once by canonical owner/name in exactly that section order, regardless of folding or Open/Closed row availability

#### Scenario: Folded sections and long scroll content
- **WHEN** all repository sections are folded or a long PR list is scrolled
- **THEN** the footer remains outside the scroll area and visible at the panel bottom without shrinking away
- **AND** scoped PR errors and genuinely repository-specific stale or error notices remain within their repository bodies

#### Scenario: Enrollment completes or setup becomes missing
- **WHEN** the normal notice lifecycle confirms enrollment or changes global setup readiness
- **THEN** enrolled repositories leave future picker choices and enrollment of the final choice removes the footer
- **AND** missing global setup replaces enrollment presentation with the existing one global setup notice

### Requirement: Shared account-style choice presentation
Enrollment and status-bar accounts SHALL share the muted 12px chevron, text-relative gap, upward popup anchor, menu shift and menu surface, bounds, rows and highlights. Accounts SHALL retain their existing pill geometry. Enrollment SHALL instead use the shared quiet sidebar footer row, with its plus glyph, message and functional chevron on one vertical centre. Account operations SHALL remain independent.

#### Scenario: Actual caller presentation parity
- **WHEN** both callers render their interactive triggers and choice menus
- **THEN** their shared choice presentation uses the same chevron glyph, 12px size, inherited muted colour and 6px text-to-chevron gap
- **AND** both use an upward popup with matching 180px minimum width, 360px maximum width, 280px maximum height, row height, insets, hover/highlight and selected-slot geometry
- **AND** the complete enrollment row is the trigger, with the shared plus glyph rather than a separate info icon

#### Scenario: Compact enrollment card matches ordinary Git
- **WHEN** the ordinary repository enrollment action and coordinator enrollment footer render with the same theme, zoom and sufficient width
- **THEN** their row height, horizontal insets, icon size and icon-to-message gap match the shared sidebar footer treatment
- **AND** the coordinator plus, Add this repo text and trailing chevron have one common vertical centre without a taller wrapper
- **AND** ordinary Git has no inert chevron and the status-bar account control retains its existing appearance

#### Scenario: Native opener and dismissal
- **WHEN** the user presses the enrollment trigger with the left mouse button or dismisses its open menu
- **THEN** the opener press reaches native popup handling rather than being stopped by the trigger
- **AND** Escape and a backdrop click close the menu without opening Settings or changing enrollment

#### Scenario: Saved choice is not a permanent highlight
- **WHEN** an account menu opens by pointer or the pointer leaves a previously hovered account or enrollment row
- **THEN** there is no index-derived persistent row fill; a known current account retains only its trailing checkmark
- **AND** intentional keyboard navigation supplies a transient highlight independently of saved account selection, without a new account operation

### Requirement: Captured enrollment Settings navigation
The coordinator enrollment picker SHALL capture choices and coordinator/home/view scope without membership or GitHub reads or enrollment. Entries SHALL stay stable while open, with local keyboard index and focus. Choosing SHALL close the menu and open Git repository Settings after revalidating captured scope and eligibility. Render/event validation SHALL agree despite irrelevant coordinator cwd; obsolete menus SHALL close rather than retarget or shift entries under the pointer.

#### Scenario: Keyboard and pointer choices
- **WHEN** the menu is opened and the user hovers a row, presses Up/Down or presses Enter
- **THEN** hover and keyboard movement use the shared row highlights and local choice index, and Enter chooses the highlighted captured repository
- **AND** the chosen row closes the popup and opens Settings with section `plugins`, plugin `git`, pluginSection `repository`, and pluginSearch equal to that captured canonical repository
- **AND** opening and choosing add no membership or GitHub read and never enroll a repository

#### Scenario: Refresh, membership or context replacement
- **WHEN** refresh invalidates eligibility, membership/configuration changes, a tab/view changes, another coordinator/home is selected, or Git is hidden or disabled after opening
- **THEN** obsolete callbacks cannot open Settings for another repository or coordinator
- **AND** invalidated menus close and require reopening instead of changing their entries under the pointer
- **AND** a repository choice must still belong to the captured presentation and be confirmed unenrolled before navigation

#### Scenario: Native coordinator render and click agree
- **WHEN** a coordinator row is rendered without its shell cwd and clicked while the live resolver includes that cwd for the same selected source
- **THEN** the whole row opens its captured repository-choice menu and choosing reaches the filtered Repositories destination
- **AND** Tab followed by Enter or Space opens the same menu, while Escape or outside dismissal opens no Settings
- **AND** coordinator identity normalization does not relax ordinary repository-directory or held-source validation

### Requirement: Validated task PR discovery results
The app SHALL accept discovery only for top-level version 1 with valid per-task status, URL, source and reason combinations. Known results SHALL provide canonical HTTPS GitHub PR links. None SHALL mean no PR on that read; unavailable SHALL mean unknown. Malformed task PR facts SHALL become unavailable for that task without blocking healthy tasks, never evidence of absent tasks, ownership or PRs. Identity validation SHALL remain strict.

#### Scenario: Known result before the first report
- **WHEN** a valid v1 status has a working task with no recorded PR and a known canonical discovery URL from GitHub
- **THEN** the sanitized task and generic pull links contain that URL
- **AND** worker identity, home binding, deduplication and captured navigation rules are unchanged

#### Scenario: Partial discovery budget
- **WHEN** a v1 read returns known and none results alongside unavailable results with reason budget-exhausted
- **THEN** known links remain usable and each none/unavailable distinction remains available in the generic pull context
- **AND** unavailable tasks add no invented PR and no immediate follow-up lookup or retry loop

#### Scenario: Strict discovery schema
- **WHEN** a v1 task result omits a required field, has a wrong type or contradictory field combination, or supplies a noncanonical or unsafe known URL
- **THEN** that task contributes unavailable PR knowledge with no guessed link while healthy task results can still publish
- **AND** malformed owner or native task identity still refuses verification rather than granting another task or home authority

### Requirement: Bounded discovery compatibility
Verification SHALL use recorded-only status, preferring an explicitly advertised fleet view. PR discovery SHALL be separate lower-priority work after verified recorded inventory is available, never blocking attachment or first inventory. Capability probes SHALL be cached by CLI path and modification time across repeated reads and mod copies. Unknown discovery versions SHALL remain recorded-only; only exact unsupported-flag refusals SHALL permit bounded capability fallback.

#### Scenario: Older Crew ignores the flag or uses an unknown version
- **WHEN** discovery succeeds without metadata or with an unsupported version
- **THEN** the app uses recorded links from that payload without another read and does not assert confirmed none
- **AND** no generic incomplete-list text is restored

#### Scenario: Older Crew explicitly refuses the flag
- **WHEN** the installed Crew status command explicitly rejects the discovery flag as unsupported
- **THEN** at most one bounded plain recorded-only fallback supplies data
- **AND** failure of that fallback remains unavailable without another immediate attempt

#### Scenario: Timeout or authentication failure
- **WHEN** machine transport times out or status fails for authentication or another non-capability reason
- **THEN** no capability fallback or immediate discovery retry is started
- **AND** failure cannot publish none or renew verification freshness; eligible verification recovery retains its bounded delay

#### Scenario: Slow and superseded discovery
- **WHEN** separate PR discovery consumes its extra budget or completes after plugin, preference, owner or read-generation replacement
- **THEN** already-verified attachment and recorded inventory remain available independently of discovery
- **AND** finite command bounds and shared liveness still coalesce healthy reads, while obsolete results cannot publish links, change bindings or authorize workers

#### Scenario: Repeated reads of the same installation
- **WHEN** verification, discovery, toggles or module copies read the same CLI path with unchanged modification time
- **THEN** they reuse previously observed capability evidence instead of running help per read
- **AND** a changed CLI path or modification time causes a fresh bounded probe before selecting the advertised view

#### Scenario: Recorded verification precedes discovery
- **WHEN** recorded-only status succeeds while Git inventory is needed and separate discovery remains pending or fails
- **THEN** the pair is verified and recorded task links can populate first inventory without waiting for GitHub discovery
- **AND** later enrichment cannot renew verification age, change pair identity or discard unchanged discovered links during the next recorded refresh

### Requirement: Selected-tab coordinator repository visibility
Coordinator Git SHALL withhold cold partial successes until first reads settle, with top-left pulsing Loading below Open/Closed and no headers, counts or warm line. Warm return/refresh SHALL retain the list with the under-header line, no body Loading and in-place completion. Actionable notices SHALL appear immediately, without headers for zero-PR selected-tab sections. Eligibility SHALL precede folding; enrollment SHALL use full eligible inventory independently of section visibility.

#### Scenario: Open and Closed contain different repositories
- **WHEN** one repository has only Open or Draft task PRs and another has only eligible Merged or Closed task PRs, with no unresolved task PRs
- **THEN** Open shows only the first repository section and Closed shows only the second
- **AND** omitted sections leave no header or chevron, and switching tabs preserves internal scoped totals without tab badges

#### Scenario: Genuine selected-tab notice without rows
- **WHEN** a repository has no eligible selected-tab rows but has an applicable actionable PR-read notice
- **THEN** its notice appears immediately without a repository header, count or chevron, both during and after cold Loading, regardless of saved folding
- **AND** a failure scoped only to the other tab does not keep an otherwise empty section visible
- **AND** this explicit failure exception never becomes an empty Loading-only section

#### Scenario: History ages out
- **WHEN** a historical-only Merged or Closed PR is outside the existing 24-hour history limit or lacks a valid completion date
- **THEN** that PR and its expired row-specific failure do not keep a section visible
- **AND** other eligible rows or genuine applicable notices can still keep a section visible once admitted, while unresolved work remains represented by panel Loading

#### Scenario: Folded repository disappears and returns
- **WHEN** a repository is folded, becomes ineligible in the selected tab and later reappears through a tab switch or updated PR facts
- **THEN** its saved folded state is restored
- **AND** folding an eligible section alone does not produce an empty state or change counts

#### Scenario: Empty settled tab
- **WHEN** no repository has an eligible row or applicable read notice and no unresolved work remains in a settled verified tab
- **THEN** ordinary Git's No open pull requests or No closed pull requests appears once at the first repository header text position without empty repository headers
- **AND** pending or unverified work uses one standard panel Loading text indication instead of a false empty state

#### Scenario: Hidden section remains an enrollment choice
- **WHEN** a confirmed unenrolled repository has eligible PRs only in the other tab
- **THEN** the single pinned enrollment footer still includes it in canonical inventory order
- **AND** hiding its section does not enroll it, remove its fold state, or initiate or cancel reads

#### Scenario: Mixed successful repositories and a quietly deferred cold repository
- **WHEN** no compatible sections have previously been shown and admitted links include unread PRs in one repository while healthy siblings have supplied rows
- **THEN** only one standard top-left pulsing dot and Loading text appear as body inventory feedback, with successful sibling headers and rows withheld until all admitted first reads settle
- **AND** queued, in-flight and quietly deferred work remain unresolved; genuine applicable failures may show their scoped notice immediately below Loading without repository headers or counts
- **AND** no error or rate-limit wording, placeholder PR, per-repository Loading flash or falsely complete global total is introduced
- **AND** no under-header line appears while body Loading is shown

#### Scenario: Retry fills the existing section
- **WHEN** the existing cooldown expires while the panel remains shown, enabled and freshly verified, and its automatic retry succeeds
- **THEN** the complete eligible selected-tab success sections appear together when no unresolved first reads remain, without requiring a new event or manual refresh
- **AND** previously shown compatible section identities, folds, reveal depth and scroll anchors remain stable without clearing healthy last-good rows
- **AND** confirmed missing PRs, other-tab-only rows and expired history leave no empty section, while top-left Loading remains until unresolved work finishes

#### Scenario: Return to a previously visited coordinator
- **WHEN** the user returns to the same coordinator machine, owner, home and enable generation during the same runtime
- **THEN** the last compatible previously shown selected-tab sections, rows, counts and folds are shown immediately while current verification or membership reconciliation runs
- **AND** pending reconciliation uses only the stationary under-header breathing line, with no header bulb, body Loading or Stale label, and completion stops the line and updates the list in place
- **AND** newly loading partial success sections are withheld until first reads settle, while actionable notices appear immediately
- **AND** authoritative removals, state transitions and expiry reconcile without restoring incompatible facts or granting stale worker actions

#### Scenario: One cold repository fails while others load
- **WHEN** one admitted repository has an actionable first-read failure and other repositories have pending or deferred first reads
- **THEN** one top-left pulsing Loading indication remains and the failed repository's applicable scoped notice appears beneath it without any repository header or count
- **AND** successful partial sections remain withheld; when all remaining reads succeed, confirm absence or fail actionably, eligible successes and headerless failure-only notices appear and Loading disappears
- **AND** actionable failures without authoritative PR state keep internal totals uncertain rather than inventing exact totals, even after the body Loading disappears

#### Scenario: Background refresh of an already shown list
- **WHEN** the coordinator list is on screen and known PR facts refresh without new unread membership or lost verification
- **THEN** existing sections and rows remain mounted without body Loading or Stale text, and only the under-header line animates throughout pending work
- **AND** new unread membership or pending verification also uses the line only; it stops and the list updates in place when the update finishes
- **AND** new partial success sections are withheld until first reads settle, while current authoritative removals, history expiry and state transitions remain effective

### Requirement: Stable pull request block geometry
Every PR block SHALL retain fixed state-icon and title anchors, three fixed line boxes and a 74px height at a given width and zoom, without a robot slot. Agent presence SHALL NOT change title boundaries. Left-run lower-line items MAY move horizontally in fixed order as facts arrive; labels SHALL retain their right anchor. Absent groups SHALL reserve no width. The metadata line SHALL retain its height even when empty, without placeholders.

#### Scenario: Agent appears or finishes
- **WHEN** otherwise identical rows have or lack a related live agent, including a coordinator task whose worker finishes
- **THEN** their title truncation boundaries, line positions and block heights match
- **AND** neither row has a robot, blank robot reservation or hidden clickable control

#### Scenario: Late optional data
- **WHEN** checks, tasks, assigned labels, author details, review decisions or merge-conflict facts arrive or are removed after first paint
- **THEN** the state-icon and title anchors and all three line boxes retain their geometry without adding or removing lines
- **AND** present left-run elements flow in fixed order at natural widths, shortening only on whole-line overflow while checks remain complete and assigned labels remain right-anchored

#### Scenario: Row variants and zoom
- **WHEN** ordinary, pinned, scrolling, coordinator and motion-preview rows render in Open or Closed at 75%, 100%, 125%, 130%, 150% or 200% zoom
- **THEN** each uses the same logical line and slot geometry for its available width
- **AND** optional content changes preserve the list's vertical rhythm and label right anchor at every zoom

#### Scenario: Whole relative time in the byline
- **WHEN** the full number, author and verbose relative time run cannot fit the available byline width
- **THEN** a complete compact relative time such as 27m ago is shown instead of a mid-word truncation
- **AND** full author, action and relative-time values remain in the byline tooltip while the number, author and time remain left-aligned with constant separator gaps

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

### Requirement: Pending checks fallback without live coverage
Shown Open/Draft PRs SHALL use 45-second safety reads while checks are pending or unknown, even when enrolled; settled rows SHALL retain 45-second unenrolled and 120-second enrolled state/check reads. Known Closed/Merged rows SHALL stay session-cached. Failures SHALL retain values with bounded backoff and at least 15 minutes for rate refusals. Hidden, disabled, offline and superseded contexts SHALL stop safety reads; window activity alone SHALL NOT gate reads.

#### Scenario: Pending checks settle
- **WHEN** a shown Open/Draft PR has pending checks and its fallback read returns settled checks
- **THEN** the count updates in place and the fallback continues reading that shown open PR's state and checks at its settled cadence
- **AND** a confirmed empty rollup is settled rather than unknown but does not stop an open row's state refresh

#### Scenario: Failure and visibility
- **WHEN** a fallback read fails or the panel is hidden, disabled or its machine goes offline
- **THEN** its last displayed value remains and failures back off before another eligible read
- **AND** hidden, disabled or offline contexts start no fallback reads and late replies cannot overwrite a new context

#### Scenario: Thin unchanged-row cycle
- **WHEN** shown PR heads and overall check summaries remain unchanged during a safety cycle
- **THEN** one bounded repository probe reads state, draft/completion/head facts and rollup summary, including up to 100 contexts for each pending or unknown row in that same request
- **AND** settled rows remain thin; changed heads or summaries can use the existing bounded detail follow-up under the same single-flight lease
- **AND** detailed pending counts use the full-detail newest-workflow and newest-attempt derivation, combining check runs and status contexts with SUCCESS, SKIPPED and NEUTRAL passed

#### Scenario: No events while pending counts advance
- **WHEN** GitHub advances a shown row from 2/10 to 5/10 to 10/10 without changing its head and with overall PENDING retained during the numeric progression, and no event arrives
- **THEN** successive successful 45-second probes publish the new numbers using one repository request per bounded chunk per cycle
- **AND** no raw aggregate replaces the newest-workflow derivation and no extra detail request is added for that already-pending row

#### Scenario: Secondary rate limit
- **WHEN** GitHub refuses a safety read with a secondary limit despite positive hourly quota
- **THEN** last-good facts remain and no immediate automatic retry occurs
- **AND** the next automatic attempt waits at least 15 minutes or a longer Retry-After value

#### Scenario: Settled open PR changes state
- **WHEN** a shown unenrolled PR with settled checks is merged, closed or converted to draft after its last successful refresh
- **THEN** the next successful fallback cycle reads its current state alongside checks and reconciles its row and totals
- **AND** settlement alone cannot leave it indefinitely in Open after closure

#### Scenario: Coordinator viewport selection
- **WHEN** a coordinator safety cycle selects eligible PRs
- **THEN** every revealed PR in an unfolded section of the selected tab is eligible, including rows below or above the visible viewport
- **AND** unrevealed rows, folded sections and the other tab remain excluded
- **AND** scroll input itself starts no inventory read or immediate extra probe, while ordinary safety selection stays unchanged

#### Scenario: Window changes during a safety request
- **WHEN** reveal, fold, tab, context or relevant inventory changes supersede a held safety selection, including changing away and back
- **THEN** its reply is rejected by the captured selection generation
- **AND** moving only the native viewport within an unchanged revealed selection does not invalidate that selection or change its normal cadence

#### Scenario: Final history retains pending checks without rereads
- **WHEN** a shown known Closed or Merged PR has pending or unknown checks
- **THEN** its last-known checks remain session-cached without a safety probe or detail reread
- **AND** Open/Draft rows still retain their normal state-and-check safety cadence

### Requirement: Completion-driven Git checks freshness
A shown, enabled Git panel with an enrolled repository and healthy relay SHALL refresh loaded PR state and numeric checks after relevant events, including during an in-flight refresh and without head/summary changes. Reconnect and reopening SHALL catch up. The app SHALL retain latest-workflow/rerun semantics, 45-second pending safety and 120-second enrolled settled safety, documenting latency and stale-data conditions.

#### Scenario: Completion and rerun update loaded rows
- **WHEN** authenticated check, status or workflow invalidation arrives for a loaded ordinary or coordinator repository after checks change
- **THEN** refreshed icon/count values match the latest authoritative checks, including partial completion and reruns, and include current PR state
- **AND** pinned, unpinned and explicitly linked older rows receive the refresh without requiring agent selection changes

#### Scenario: Completion during an in-flight read
- **WHEN** a relevant completion event arrives while the previous refresh is reading GitHub facts
- **THEN** a coalesced follow-up refresh consumes that invalidation rather than leaving the previous count indefinitely
- **AND** obsolete replies cannot overwrite facts in a different repository, machine or coordinator context

#### Scenario: Refresh timing and unavailable live updates
- **WHEN** refresh behavior is documented or reported
- **THEN** it distinguishes event receipt, request queue/read latency and GitHub data propagation from measured end-to-end latency
- **AND** it states that shown pending/unknown rows use 45-second safety regardless of enrollment, while settled enrolled rows use 120 seconds; hidden or disabled panels, unverified coordinator context and failed reads can retain stale facts until eligible fallback, catch-up or manual refresh
- **AND** it does not promise a bounded live-update delay when those prerequisites or successful reads are absent

### Requirement: Sanitized fleet verification diagnostics
Failed, unmatched and discarded fleet verification attempts SHALL retain a bounded machine-scoped reason, timestamp and attempted generation in runtime-only diagnostics. The customization log SHALL receive a bounded deduplicated line without raw command output, credentials, reports or task inventory. Late diagnostics SHALL NOT replace newer verification facts or grant action authority. Diagnostic persistence failure SHALL NOT prevent verification or recovery.

#### Scenario: Transport and status failures
- **WHEN** verification encounters a transport rejection, command timeout, nonzero Crew status exit, malformed response or unready native membership
- **THEN** its runtime diagnostic identifies the sanitized failure category, time and attempted generation
- **AND** timeout remains distinguishable from generic status failure without logging raw stderr or stdout

#### Scenario: No matching identity and obsolete reply
- **WHEN** a completed read has no owner, mismatching membership or no eligible fleet, or a reply is rejected as obsolete
- **THEN** diagnostics distinguish authoritative absence from uncertain membership and generation, lease or identity supersession
- **AND** an older reply cannot overwrite a newer success, current failure or retry deadline

#### Scenario: Repeated failures and recovery
- **WHEN** several mod copies or repeated retries encounter the same reason for the same machine and generation
- **THEN** runtime facts retain the latest occurrence but the log emits only the first line of that unchanged reason episode
- **AND** changed reasons or a new failure episode after recovery can produce a new line within the log's fixed size bound

#### Scenario: Existing verification feedback
- **WHEN** the selected coordinator has a relevant last verification failure
- **THEN** cold top-left Loading retains sanitized reason/time in its tooltip with the shared pulsing dot, without Stale text or notifications
- **AND** warm header activity and its tooltip are absent; bounded runtime diagnostics and the local log remain available without a replacement header tooltip
- **AND** a cold unverified coordinator candidate gains no attachment, PR inventory, GitHub-read permission or worker-navigation authority from that feedback

#### Scenario: Runtime privacy and retention
- **WHEN** diagnostics are retained across mod replacement or inspected by an agent
- **THEN** their bounded runtime facts and customization log remain readable locally and excluded from portable preferences
- **AND** recovery history does not become a durable authorization record or contain raw task, transcript or authentication data

### Requirement: Bounded unverified fleet recovery
An enabled fleet SHALL recover on its existing lifecycle without user action or another scheduler. Failures SHALL back off for 2 seconds, 5 seconds, then repeated 10 seconds from completion. Abandoned work SHALL become retryable within the current recovery interval regardless of initiating mod, never wait for a 45-second crash lease. Healthy bounded reads SHALL coalesce. Recovery SHALL stop on success, disablement or authoritative absence and SHALL NOT grant unverified operational authority.

#### Scenario: Failed or timed-out first read
- **WHEN** first verification fails or times out while attachment and Crew remain enabled and candidates remain applicable
- **THEN** a recovery attempt runs on the existing periodic lifecycle after the delay without a click, dialog close, topology change or unrelated lifecycle interaction
- **AND** a later successful read establishes first pairing and eligible coordinator Git context; a valid remembered presentation remains independent of read completion

#### Scenario: Repeated failures under load
- **WHEN** successive eligible attempts fail and native lifecycle events continue firing
- **THEN** delays progress through 2 seconds, 5 seconds and then repeated 10-second intervals without parallel healthy readers or lifecycle-driven early retries
- **AND** shared liveness and completion facts coalesce mounted mod copies, with the next delay beginning only after the current bounded attempt ends or is detected abandoned

#### Scenario: No slower recovery for retryable failures
- **WHEN** a local or ready remote machine has retryable verification failures, including transport errors or timeouts
- **THEN** no recovery delay exceeds the previous ten-second attempt cadence and no reason-specific slower interval is used
- **AND** an unready remote layout is gated until ready rather than assigned a longer retry interval
- **AND** a replacement module rejects persisted deadlines from the older slower policy

#### Scenario: Disable, success and no fleet
- **WHEN** verification succeeds, attachment or Crew is disabled, candidates disappear or a completed coherent result establishes no applicable fleet
- **THEN** the recovery chain stops and later lifecycle callbacks cannot start recovery for that obsolete scope
- **AND** later ordinary native membership changes or explicit enablement can initiate a new eligible verification
- **AND** disablement hides but preserves remembered pair identity, while authoritative absence clears invalid memory

#### Scenario: Startup and update replacement
- **WHEN** the app starts or replaces its mod graph after an update with attachment already enabled
- **THEN** mounted lifecycle startup starts or joins verification and resumes any eligible backoff independently of retired view callbacks
- **AND** a persisted abandoned read cannot suppress new verification for a full transport lease or count as witnessed success
- **AND** remembered pair presentation restores before the background read completes

#### Scenario: Changed generation while reading
- **WHEN** disable-enable, identity replacement or a newer generation supersedes a pending attempt
- **THEN** its completion records only a bounded discard diagnostic and cannot resurrect the old pair or retry chain
- **AND** the new eligible generation can run its own coalesced verification and recovery

#### Scenario: Initiating mod does not service recovery
- **WHEN** Settings or Git starts a read and its continuation or view disappears while another mounted Spaces copy continues lifecycle ticks
- **THEN** that lifecycle detects abandoned ownership or expired processing and makes a new attempt eligible within the current recovery interval plus one normal lifecycle tick
- **AND** recovery does not depend on the initiating copy's finally block, private maps or timers and does not overlap a healthy command still within its allowance
- **AND** a late reply cannot retire its successor, publish inventory or alter remembered presentation

#### Scenario: Real command takes several seconds
- **WHEN** the actual read-only Crew command takes four to five seconds and returns a supported real-home payload on App 0.1.18 and Core 0.1.22
- **THEN** a remembered pair stays visible immediately while first pairing and Git use Loading until verification completes
- **AND** a successful response publishes first pairing and verified inventory eligibility promptly after receipt without a 45-second lease wait
- **AND** a slow but live command is not mistaken for an abandoned reader merely because it exceeds the retry interval

### Requirement: Unambiguous repository account routing
Per-repository GitHub reads SHALL explicitly identify the canonical repository in a form understood by repository-aware CLI wrappers, independently of the working directory. App-supplied GH_REPO SHALL NOT be empty. Reads SHALL NOT switch global GitHub accounts, override explicit user credentials, or infer routing from repository names embedded only in API paths or request bodies.

#### Scenario: Coordinator home with multiple repositories
- **WHEN** a coordinator outside a Git repository reads task PRs for two repositories
- **THEN** each read explicitly identifies its own canonical repository to the CLI wrapper
- **AND** neither read depends on the coordinator folder, an unrelated worktree origin, or empty GH_REPO

#### Scenario: Repository GraphQL and API reads
- **WHEN** a per-repository read uses GraphQL or an API path rather than a PR command
- **THEN** the invocation also supplies repository context recognized by the wrapper and supported by that command
- **AND** a repository named only inside the query or API path does not count as explicit routing

#### Scenario: Complete page includes both totals
- **WHEN** a repository list read supplies rows and both Open/Closed totals
- **THEN** the panel applies that snapshot without an additional count-only CLI call
- **AND** expanded pages, stale responses and repository routing retain their existing bounds

#### Scenario: Explicit user credential
- **WHEN** the execution environment supplies an explicit GitHub token
- **THEN** the app does not replace it or change the active CLI account to make a read succeed
- **AND** any resulting access refusal remains an honest scoped failure

### Requirement: Identifiable GitHub access refusal
A GitHub access refusal SHALL identify the refused canonical repository and the known account or credential context. Unknown effective identity SHALL remain explicit. Credentials SHALL NOT appear in notices, logs or shared state. Authoritative missing task PRs SHALL produce no interface output, whether live or historical, and SHALL NOT imply a login problem; other missing resources SHALL retain truthful not-found diagnostics.

#### Scenario: Missing recorded pull requests
- **WHEN** GitHub reports an exact recorded task PR missing through PR resource resolution or a definitive missing-resource response to its targeted read
- **THEN** both finished-task-only and unfinished-task links produce no row, notice, hint or tooltip
- **AND** the absence starts no account diagnosis and does not describe an authentication or permission problem

#### Scenario: Obsolete refusal arrives
- **WHEN** a failed read completes after Git is disabled, the panel is hidden, or the captured repository, machine or request context changes
- **THEN** it starts no account-diagnosis follow-up for the obsolete request
- **AND** it cannot publish an error or remembered absence into the new context

#### Scenario: Several permission refusals in one refresh
- **WHEN** several PR reads in the same repository refresh receive real permission refusals
- **THEN** they reuse at most one effective-account diagnosis for that repository in that refresh
- **AND** a later refresh re-verifies the account rather than retaining an old login identity

#### Scenario: Inaccessible historical item
- **WHEN** a recorded historical task PR is genuinely inaccessible under the execution credential
- **THEN** its repository retains one applicable scoped notice with repository and account or credential context
- **AND** healthy rows and repositories remain displayed without automatic account switching or suppression of the refusal
- **AND** explicit permission or authentication failures, network errors, rate limits and timeouts are never remembered as missing PRs

#### Scenario: Account identity unknown
- **WHEN** the failed read does not establish the effective GitHub login
- **THEN** the notice names the repository and identifies the account as unknown or the credential context as unverified
- **AND** it does not assume a wrapper's owner mapping proves the server-authenticated login

### Requirement: Diagnosable coordinator render failures
Caught Git row failures SHALL log the actual error and failing component and show a fixed-height row-local fallback without blocking healthy rows. Other caught panel failures SHALL preserve native last-frame diagnostics. A native abort's surviving marker SHALL remain distinguishable from a caught exception. An incomplete frame SHALL receive at most one deferred retry; repeated failure SHALL NOT create a render loop or new read/focus authority.

#### Scenario: Caught failure while rendering mixed history
- **WHEN** Closed contains two repositories with mixed rows and notices and one row renderer throws
- **THEN** the log identifies its actual error and innermost row component and that row has a safe 74px fallback while healthy rows still render
- **AND** a non-row failure retains the host's last-good-frame fallback and actual diagnostic

#### Scenario: Native interruption leaves a surviving marker
- **WHEN** a native abort bypasses JavaScript catch/finally and a later render observes the prior component marker
- **THEN** the log identifies an incomplete render rather than inventing an exception or row-removal cause
- **AND** a deferred once-only retry can replace the stale frame after the interruption settles; repeated failure or view retirement cannot keep notifying

#### Scenario: Synchronous notice transport refusal
- **WHEN** the host begins a notice request inline during render and its transport fails synchronously
- **THEN** request fallback and notification happen only after yielding out of render
- **AND** healthy repository rows and section notices retain their ordinary presentation

#### Scenario: Row removal during render or pin motion
- **WHEN** accepted facts remove a merged PR from Open while a replacement is built or click-origin pin motion is waiting or moving
- **THEN** the next coherent render excludes the removed row and cancels incompatible motion without replaying focus
- **AND** surviving sections, rows, counts and geometry remain usable without an indefinitely stale frame

#### Scenario: Abandoned native read task
- **WHEN** a native read Task is definitively done but its root or page busy latch remains set because cleanup was interrupted
- **THEN** the next existing lifecycle/render releases that obsolete latch and permits one guarded replacement read
- **AND** a repeated interruption shows a truthful retry message with accessible manual Refresh even before root resolution, rather than looping
- **AND** rev-parse alone does not clear the root retry budget: complete branch resolution must succeed, and manual root authorization is consumed once independently of retained or expired GitHub rate credit
- **AND** only all-obsolete shared read leases/tails may be retired; healthy consumers, cached facts, rate cooldowns and stale-reply ordering remain intact

### Requirement: Bounded coordinator render work
Coordinator Open and Closed SHALL reveal ten presentation items initially and append ten near the bottom while keeping every revealed unfolded row of the selected mounted batch present. There SHALL be no viewport spacers or replacement-page footer. Pure row/measurement caches SHALL keep native render work within measured budgets; if 200 mounted rows exceed about 35ms, a measured safe cap SHALL use only one quiet end Show more row. Revealing SHALL start no GitHub inventory read.

#### Scenario: Native scrolling without a JavaScript event
- **WHEN** a native scrollbar drag, track click or keyboard action moves through the revealed content without a JavaScript callback
- **THEN** the viewport shows real mounted rows, never an empty virtual spacer
- **AND** totals still cover the complete inventory and enrollment stays outside the scroller

#### Scenario: Incremental reveal and fitting content
- **WHEN** the list nears its bottom on a received wheel, pointer-over-list or size event, or a post-batch layout check finds that it does not yet overflow
- **THEN** another ten known presentation items are revealed until content overflows, the inventory ends or the measured safe cap is reached
- **AND** dragging to the bottom without an observable event reveals the next batch on the next received event, not through a claimed scrollbar observer

#### Scenario: Atomic section reveal
- **WHEN** a reveal or safe-cap boundary would end with an unfolded repository header
- **THEN** the header is held for the next batch with at least its first row or visible notice, never rendered alone or together with body Loading
- **AND** after every reveal and state transition each rendered unfolded header has a row or visible notice beneath it
- **AND** settled sections with no eligible row or notice disappear after rows move tabs, expire or are authoritatively absent, while intentionally folded eligible sections keep their headers

#### Scenario: Long Closed inventory
- **WHEN** complete coordinator render builds are measured for 30, 60, 100 and 200 mounted PRs
- **THEN** measurements report actual built counts, cold/warm scope and any chosen cap, targeting below 20ms at 100 rows
- **AND** deterministic regressions bound per-row and mounted-tree operations/elements instead of asserting the obsolete viewport-window ceiling

#### Scenario: Measured safe mounted batch
- **WHEN** 200 mounted PR rows exceed the measured safe native build budget
- **THEN** each mounted batch is capped at 60 PRs and 100 presentation items, with one quiet end Show more control and no page counter or Previous control
- **AND** the control advances the batch, cycling the final batch back to the first so earlier rows remain reachable
- **AND** excess arrivals at a full row cap wait for a free slot or explicit batch cycle instead of evicting already revealed PRs

#### Scenario: Repeated row text and labels
- **WHEN** coordinator rows share natural-width metadata strings
- **THEN** native intrinsic widths are measured once per distinct zoom, style and string in a bounded cache, with at most one pending probe per snapshot
- **AND** current available line width still selects semantic shortening without guessed character budgets
- **AND** stale-context or prior-zoom callbacks cannot poison current measurements
- **AND** each row builds at most one managed stage chip, while unrelated assigned labels create no pills, measurement text or tooltip inventory

#### Scenario: Snapshot-safe row caching
- **WHEN** unchanged PR facts are rendered again
- **THEN** pure facts, strings, styles and text measurements may be reused while native elements and callbacks register in the current snapshot
- **AND** native build timings are not claimed as live desktop paint or input latency

#### Scenario: Refresh or appended facts while scrolled
- **WHEN** known rows arrive or same-context facts refresh
- **THEN** the surviving row anchor, folded sections, full internal counts and fixed row geometry are retained
- **AND** accepted native anchor requests unconditionally request a subsequent layout, even when both fade flags are unchanged
- **AND** a genuine context change cannot inherit incompatible facts or scroll requests

#### Scenario: Ordinary pins and older rows
- **WHEN** ordinary Git loads another cursor page, refreshes an expanded list or resolves an older active PR
- **THEN** its existing pagination, pinned row, no-jump row geometry and pin-motion behavior remain intact
- **AND** the shared scroll hints do not replace its existing explicit load or retry control

#### Scenario: Unresolved section within the existing watchdog budget
- **WHEN** unresolved repositories render or recover alongside collected facts
- **THEN** cold Loading and immediately visible actionable notices introduce no render-time measurement, notification or diagnostic IO, and repository headers wait until Loading disappears
- **AND** the 50 ms render watchdog and existing PR-row cap remain unchanged

### Requirement: Coherent pull request state transitions
Every successful row refresh SHALL read authoritative Open/Draft/Merged/Closed state with checks. Ordinary and coordinator views SHALL reconcile tab membership, state presentation and totals without duplicate identities or a clear-to-empty intermediate frame. Failed reads SHALL preserve last-good facts. Coordinator task-scope counts SHALL remain task-scoped; ordinary and coordinator All-scope counts SHALL remain repository-wide.

#### Scenario: Settled open row merges or closes
- **WHEN** a loaded PR with settled checks merges or closes and the next event, fallback or manual refresh succeeds
- **THEN** it leaves Open and appears in Closed with its authoritative merged/closed presentation, subject to task-history eligibility only in coordinator task scope
- **AND** both totals change in the same committed presentation while unaffected rows retain relative order and loaded content does not flicker to empty

#### Scenario: Reopened or draft row
- **WHEN** a refresh observes a Closed PR reopened or an Open PR converted to Draft
- **THEN** reopening moves the row to Open and updates both totals, while draft conversion updates its icon without changing Open membership or counts
- **AND** stale responses cannot restore its former state, duplicate a pin or overwrite another repository's facts

#### Scenario: History does not pin a merged row in Open
- **WHEN** a finished task's previously open PR is now merged or closed
- **THEN** task-scope retention uses its new GitHub completion timestamp and Closed eligibility rather than retaining its former Open membership
- **AND** unrelated row order, saved folds and ordinary pagination and pin geometry remain intact

### Requirement: Git trailing alignment with Spaces
Git SHALL align main-header tools, the Open/Closed options control and repository disclosures on the shared header icon-centre column measured from each panel's inner edge. Stage-to-row-right-edge gaps SHALL be halved locally without moving header icons. Highlights SHALL retain outer gutters, leading padding and radius. PR titles SHALL reserve no stage or robot space; captured actions and row geometry SHALL remain guarded.

#### Scenario: Complete panel alignment
- **WHEN** ordinary or coordinator Git panels render at 280, 320, 360, 390 or 480 logical pixels and 75%, 100%, 125%, 130%, 150% or 200% zoom
- **THEN** Close, the three-dots options control and every repository-chevron glyph have equal horizontal centre in panel-relative coordinates, and the stage-button-to-row-right-edge gap is half the previous value at that zoom
- **AND** Refresh and Pin keep the shared adjacent-tool spacing before Close
- **AND** complete-panel borders, list padding and target sizes are included rather than independently hardcoding per-row right padding
- **AND** Git and Spaces highlights retain equal 8px left and right panel/sidebar gutters and 6px corner radius, with leading content 8px inside the highlight

#### Scenario: Different glyph sizes
- **WHEN** controls contain different glyph sizes or preserve different existing hit-target sizes
- **THEN** each glyph remains centred on the shared column through a derived target inset
- **AND** literal glyph edges need not coincide, but their centres do
- **AND** no PR-row fallback robot target is introduced on that axis

#### Scenario: Missing agent, folded header and motion preview
- **WHEN** an agent is absent, a repository header folds or a PR is pinned, scrolled or shown as a motion-preview row
- **THEN** the shared icon axis and row/header heights and line positions are preserved without an empty stage or robot reservation
- **AND** the reduced stage trailing gap applies consistently in every row variant without moving header controls
- **AND** ghost controls remain noninteractive and existing captured actions remain guarded
- **AND** hover, selected/pinned and ghost highlights retain equal Spaces-derived left/right gutters and corner radius

#### Scenario: Text chips replace the robot
- **WHEN** otherwise identical rows show Build, Review, Approved, Ready or no managed label, with or without a live agent
- **THEN** managed stages appear only in the bottom-right label group and titles use the right content edge without overlap, a robot or an additional line
- **AND** all retain the existing 74px height and three fixed line boxes
- **AND** stages retain one common width fitted to the existing longest-caption set, their reduced gap does not move header icons in Git or other panels, and absent controls reserve nothing

### Requirement: Consistent Git list content gutters
Ordinary and coordinator Git panels SHALL align repository section highlights, notices, Loading/empty states, scroll fades and the bottom enrollment banner to the same 8px left and right outer gutters as PR row highlights. Inner padding SHALL remain separate from those outer gutters. Header chrome and the Open/Closed strip SHALL use the shared trailing-column contract without changing those gutters.

#### Scenario: Panel feedback and footer
- **WHEN** either Git view shows repository sections, read notices, Loading or empty feedback, scroll fades or an enrollment banner
- **THEN** each uses the same left and right outer content-column edges as row highlights, including ordinary and coordinator enrollment banners
- **AND** existing feedback semantics, enrollment actions, pagination, scrolling and vertical geometry remain unchanged
- **AND** changing the shared trailing-column inset moves trailing header/list controls without moving the outer highlights or feedback column

### Requirement: Shared Git scroll edge hints
Ordinary and coordinator Git lists SHALL reuse Spaces/Agents passive fade rendering and a pure scroll-metrics projection. At render, fades SHALL use the native scroll handle's actual offset, viewport and content. Fades SHALL disappear at their respective ends and never intercept input. Host-consumed scrollbar movement MAY delay their repaint until another event/render; this limitation SHALL be stated, not hidden by a guessed scroll observer.

#### Scenario: Start, middle and end
- **WHEN** a render samples either native list at its start, middle or final end
- **THEN** only the bottom fade appears at an overflowing start, both appear in the middle and only the top fade appears at the end
- **AND** fitting content shows neither fade and gradients retain the shared 40px height, scrollbar clearance and list background

#### Scenario: Layout and input changes
- **WHEN** scrollbar dragging or a track click changes the retained handle without invalidating JavaScript
- **THEN** mounted content stays visible and the next render/event samples its real position
- **AND** documented fade/reveal latency explicitly acknowledges the missing notification path without introducing polling

#### Scenario: Accepted anchor correction
- **WHEN** a same-height refresh queues a native anchor correction while the viewport remains in the middle or reaches an end
- **THEN** it requests a repaint unconditionally after queuing the correction and rejects obsolete requests
- **AND** geometry and fade flags remain coherent through the shared atomic projection without render-time notifications or focus allocation

### Requirement: Quiet GitHub rate refusal episodes
Any Git panel GitHub read refused for primary or secondary rate limits SHALL retain last-good rows, totals, pins and paging without an error notice, banner, replacement empty state or new Stale alarm. With no prior shown inventory it SHALL retain standard top-left Loading feedback without exposing cold partial success sections. Each refusal episode SHALL emit one sanitized customization-log line, never one per attempt. Actionable non-rate failures SHALL retain their existing notices.

#### Scenario: Every read path is quiet
- **WHEN** list, count, targeted, older/pinned, history, safety, check-detail, repository-resolution, account-diagnosis or panel auxiliary reads encounter a genuine rate refusal
- **THEN** refusal alone introduces no error UI or new stale alarm, and already shown rows and totals remain
- **AND** first-load unknown data stays top-left Loading with unknown-count semantics rather than settling as an empty list or exposing partial successful repositories
- **AND** unrelated existing actionable errors or fleet-verification waiting feedback are not falsely cleared or reclassified

#### Scenario: Bounded retry and manual bypass
- **WHEN** a refusal starts or extends a cooldown
- **THEN** automatic reads wait at least fifteen minutes or the longer Retry-After duration, even with positive hourly quota
- **AND** one explicit user Refresh can attempt one read during cooldown without starting a retry loop or fan-out after another refusal
- **AND** a refused manual read remains quiet and does not emit another line in the same episode

#### Scenario: Episode recovery and strict classification
- **WHEN** retries keep failing with rate refusal, then an admitted read succeeds, and a later read is rate-refused
- **THEN** the first episode logs only once and the later episode can log once after successful recovery
- **AND** authentication, permission, network, local process, timeout and malformed-response failures are not silenced merely because they mention rate-related text or return HTTP 403 without rate-limit evidence
- **AND** logs contain no tokens, raw replies or task inventories and logging failure never blocks retry or presentation

#### Scenario: Warm refusal in either panel mode
- **WHEN** a same-context coordinator or ordinary repository with loaded facts is refused during refresh
- **THEN** its last-good rows and counts remain without replacement Loading content, paging reset or new error UI
- **AND** existing cooldown recovery remains subject to current visibility, enablement, machine and context guards

### Requirement: Session-final Git facts and shared reads
Ordinary and coordinator views SHALL reuse session-cached Closed/Merged PR facts across refreshes and context recreation instead of rereading unchanged final rows. Compatible in-flight reads of the same routed repository SHALL be shared across both views. Cache keys SHALL isolate machine, repository and credential-routing scope; caches SHALL grant no coordinator or worker authority and SHALL NOT persist PR inventory as portable or restart state.

#### Scenario: Warm final history
- **WHEN** known final PRs are revisited by tab switch, manual refresh, reconnect, generic webhook, local membership refresh or hide/show
- **THEN** unchanged final rows and their labels/checks are reused without targeted history or detail reads
- **AND** coordinator task totals and twenty-four-hour eligibility are still computed from the current verified task membership and current time

#### Scenario: Changed final fact or reopen hint
- **WHEN** precise validated change evidence identifies a cached PR, such as a successful Open inventory that contradicts its Closed state
- **THEN** only affected cached facts are invalidated and reread authoritatively
- **AND** the hint itself cannot move a row, invent totals or grant worker authority
- **AND** generic check/push events do not invalidate every cached Closed row

#### Scenario: Shared compatible read and stale subscriber
- **WHEN** ordinary and coordinator views need overlapping compatible repository facts while a read is pending
- **THEN** they reuse the pending facts rather than issuing duplicate reads for the same PRs and shape
- **AND** each subscriber independently validates its scope before publication or follow-up, so a retired subscriber cannot cancel another current subscriber's authority or receive its results in a new context

#### Scenario: No relay redeployment dependency
- **WHEN** the panel uses the currently deployed relay with repository-only invalidations
- **THEN** batching, caching and quiet-refusal benefits remain available without a relay change
- **AND** cached final coordinator history is session-bound rather than polled for external reopen or metadata changes; precise hints remain a separately scoped optional follow-up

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

### Requirement: Informative pull request item tooltips
Git lower-line PR items SHALL show a tooltip only for a hidden, abbreviated or omitted full value, or additional known facts absent from visible text. Ordinary and coordinator views SHALL share this policy. Parent hover targets SHALL NOT restore repeat-only lower-line tooltips. Existing native title/header rendering and full-title hover SHALL remain unchanged, without title-width probes, a font override or custom truncation.

#### Scenario: Complete visible text
- **WHEN** a number, author, task phrase, check count, label name or review phrase is fully visible and no extra facts are supplied
- **THEN** that item and its parent hover targets show no tooltip that only repeats those visible words
- **AND** suppression does not remove accessibility labels or alter main's row, icon or separator geometry

#### Scenario: Compact or clipped item
- **WHEN** an item is semantically compacted, clipped or omitted
- **THEN** its tooltip supplies the full original value rather than only the visible abbreviation
- **AND** a completely hidden item remains recoverable on a surviving appropriate group hover target without redundant full-line text

#### Scenario: Informative time and check detail
- **WHEN** a relative time has a known exact timestamp or a check count has known failing or pending check names
- **THEN** its tooltip exposes those additional facts even if visible text fits
- **AND** complete relative time without an exact timestamp and a complete count without extra details have no repeat-only tooltip
- **AND** check names retain newest-workflow/rerun semantics without hover-triggered reads

#### Scenario: Clipped or omitted labels
- **WHEN** label names are clipped or omitted from the bounded coordinator strip
- **THEN** an informative group or surviving metadata tooltip exposes complete exact assigned names when hovering the pills or strip, without individual pill-width probes
- **AND** complete visible names have no repeat-only pill or group tooltip

#### Scenario: State and related agent descriptions
- **WHEN** a state icon or current live robot represents a semantic state or known agent identity absent from visible text
- **THEN** its tooltip may name that state, Merge conflicts or the known related agent
- **AND** unknown identities are not invented and absent/ghost targets gain no action authority

#### Scenario: Native titles remain unchanged on edit
- **WHEN** a short title is replaced by a long title on the same ID and allocated box without another size callback
- **THEN** its native truncation, inherited interface font and complete title tooltip remain available immediately
- **AND** title/header rendering uses no new width probe, prefix fitting, custom suffix or font override

### Requirement: Existing lower-line fit facts determine tooltips
Informative lower-line tooltips SHALL reuse the renderer's existing full/compact/clipped choices. Tooltip policy SHALL NOT add intrinsic probes, width caches, measurement scheduling, geometry changes or a separate layout calculation. Main's native title/header rendering, icon/dot offsets, mounted-row reveal/caps and stale-measurement guards SHALL remain intact.

#### Scenario: Snapshot construction
- **WHEN** a cold or warm ordinary/coordinator tree renders
- **THEN** tooltip decoration adds no native elements or intrinsic probes relative to the reference main renderer
- **AND** existing layout decisions determine hidden-value hover without withholding rows or starting reads

#### Scenario: Changed title without resize
- **WHEN** a title changes on the same element ID with no size callback
- **THEN** native truncation and complete-title hover update immediately without a measurement gate
- **AND** lower-line allocated geometry is not discarded by tooltip policy

### Requirement: Mounted pull request render cost
Cold fully mounted 30/60-row native render construction with informative tooltips SHALL cost no more than the reference current main plus 2 ms for the same workload. Benchmarks SHALL use real ordinary rendering and coordinator rendering with the existing mounted reveal model. Coordinator caps SHALL NOT be disabled or replaced by viewport virtualization in production.

#### Scenario: Actual mounted rows
- **WHEN** 30 or 60 ordinary/coordinator rows are benchmarked cold
- **THEN** every requested row is actually mounted, not only an initial ten-item reveal
- **AND** samples identify the main revision, failures and build-only scope; median cost remains within main plus 2 ms

#### Scenario: Main-relative regression
- **WHEN** the deterministic render-budget regression runs in both tabs
- **THEN** returned native elements and intrinsic probes equal the reference main counts
- **AND** larger coordinator inventories respect main's 60-row and 100-presentation-item safety caps

### Requirement: Bounded pending numeric confirmation recovery
Pending-row numeric freshness SHALL reflect successful numeric reads, not state-only or cached reads. After more than 90 seconds without numeric confirmation, the next eligible cycle SHALL demand fresh numbers past unchanged/coalescing shortcuts. Active reads SHALL retain single-flight guards. Cooldown-skipped reads SHALL retry at cooldown expiry without another event, retaining loaded data and quiet refusal handling.

#### Scenario: Overdue numbers behind an existing read
- **WHEN** a shown pending row's last successful numeric confirmation is older than 90 seconds or unknown
- **THEN** its next eligible probe requests fresh numeric facts rather than satisfying demand from an already-started read
- **AND** busy queues retry without overlapping active panel reads; state-only or cached success does not reset numeric age

#### Scenario: Cooldown expires without a new event
- **WHEN** a pending probe is skipped because a shared rate cooldown is nearly expired
- **THEN** it retries on the existing scheduler at that cooldown's expiry rather than extending the cooldown or waiting for another event
- **AND** rate refusal alone produces no error UI and preserves loaded rows

#### Scenario: Incomplete contexts remain uncertain
- **WHEN** a pending PR has more than 100 contexts and the bounded response reports another page
- **THEN** the read retains today's incomplete-context refusal and last-good facts instead of publishing a partial total

### Requirement: Durable scoped agent monitor repositories
The agent monitor SHALL derive its repository allowlist from the durable confirmed added repositories for the current relay and GitHub account, independently of disposable webhook-notice membership. Empty, missing or mismatched selections SHALL remain empty without legacy fallback. Existing configuration lifecycle paths SHALL propagate the current selection to reachable managed companions without requiring a preference re-save.

#### Scenario: Add or remove invalidates notice membership
- **WHEN** an approved Add or Remove updates confirmed added repositories and clears the webhook-notice cache
- **THEN** the monitor configuration contains the remaining confirmed repositories for the current relay and account
- **AND** the existing lifecycle synchronizes that selection into each reachable managed worker's configuration

#### Scenario: Final repository removed
- **WHEN** the last confirmed repository is removed from the current scope
- **THEN** reachable managed workers receive an empty allowlist and authorize no further messages for the removed repository
- **AND** legacy repository preferences or old notice membership cannot repopulate that allowlist

#### Scenario: Configure or credential refresh invalidates notices
- **WHEN** Configure or credential refresh clears notice membership without changing the relay and GitHub account selection
- **THEN** the monitor retains the durable confirmed selection rather than emptying its allowlist
- **AND** a changed relay or GitHub account admits only a durable selection matching the new scope

#### Scenario: Startup and restart
- **WHEN** the desktop starts or its customization code reloads with auto-fix already enabled and durable confirmed repositories present
- **THEN** the existing lifecycle synchronizes the matching selection without a preference re-save
- **AND** a restarted companion retains its written allowlist and existing duplicate receipts

#### Scenario: Explicit management configuration
- **WHEN** an explicit management operation builds a worker configuration from public desktop settings
- **THEN** it uses the same current relay and GitHub account selection as the desktop lifecycle
- **AND** missing or mismatched durable selection never falls back to notice membership or legacy repository preferences

#### Scenario: Idle agent after scope repair
- **WHEN** a verified idle agent in a confirmed repository has a completed failed latest workflow and idle is selected for delivery
- **THEN** the existing non-forced delivery policy sends exactly one CI message for unchanged failure evidence across cycles and companion restart
- **AND** an enabled persistent conflict independently produces exactly one conflict message for unchanged conflict evidence
- **AND** templates, receipts, ownership and routing to the verified PR agent remain unchanged without coordinator notification

### Requirement: Truthful bounded agent monitor diagnostics
Enabled monitoring SHALL NOT report healthy-ready when its scope is empty or every candidate is skipped. Local diagnostics SHALL retain at most 128 sanitized sent/suppressed entries identifying reason, time, repository, PR and target terminal where known. Diagnostics SHALL distinguish delivery acknowledgement from unknown submission, grant no message authority and add no toast or panel UI.

#### Scenario: No monitored repositories
- **WHEN** auto-fix is enabled with an empty allowlist
- **THEN** status identifies no monitored repositories instead of healthy-ready
- **AND** a bounded suppression entry records that reason with unknown repository, PR and terminal left explicitly empty rather than invented

#### Scenario: Agent state not selected
- **WHEN** every verified candidate agent is in a state excluded by the saved selection
- **THEN** status identifies suppressed monitoring and diagnostics record agent state not selected with each known repository, PR and terminal
- **AND** no message is sent, Working remains opt-in and Blocked remains excluded

#### Scenario: Workflow still running
- **WHEN** a candidate's latest workflow is still running, even with an individual failed job
- **THEN** diagnostics identify workflow still running and no early job alert is sent
- **AND** a cycle in which every candidate is skipped does not report healthy-ready

#### Scenario: Already sent evidence
- **WHEN** an existing receipt suppresses unchanged CI or conflict evidence
- **THEN** diagnostics identify already sent for that repository, PR and terminal without another message
- **AND** attempted or unknown receipts are not falsely described as confirmed successful delivery

#### Scenario: Sent and uncertain outcomes
- **WHEN** the existing transport acknowledges delivery or returns an uncertain submission outcome
- **THEN** diagnostics retain that outcome with its repository, PR and target terminal without changing receipt claims or retry rules
- **AND** a send acknowledgement does not assert that the agent started or completed a fix

#### Scenario: Bounded non-authoritative history
- **WHEN** suppression repeats, the worker restarts, or diagnostic persistence fails
- **THEN** journal retention stays bounded and repeated unchanged episodes are coalesced
- **AND** diagnostics remain separate from delivery receipts, contain no raw output, message text, transcript or credentials, and never relax a delivery gate
- **AND** diagnostic-write failure does not prevent ordinary verification or delivery, and read-only probes do not persist diagnostic history

### Requirement: Machine-scoped Crew update attention
A confirmed available Crew tool update SHALL be a non-optional unmet requirement for the selected machine. The row SHALL show `Outdated` using existing unmet-requirement styling, retain Update and the installed revision, and contribute to `N to fix` and any existing unmet-requirement indicators. Revision age alone SHALL NOT block coordinator launch or project actions.

#### Scenario: Outdated local or remote Crew
- **WHEN** the selected local or remote machine has an installed Crew revision confirmed behind the available revision
- **THEN** its Crew tool row shows Outdated and Update, with the existing non-optional unmet colour
- **AND** Requirements counts it as one to fix rather than one optional, independently of other machines
- **AND** existing plugin-card or navigation unmet-requirement indicators, if present, include it like other unmet requirements

#### Scenario: Current or unverified revision
- **WHEN** Crew is current or its update check fails or has unknown revision evidence
- **THEN** a current installation remains Ready and unknown or failed update evidence does not claim Outdated
- **AND** existing inspection errors and missing-installation states retain their existing meaning

#### Scenario: Optional tools remain optional
- **WHEN** another Crew prerequisite is genuinely optional
- **THEN** its Optional label, neutral styling and optional-only summary behaviour remain unchanged
- **AND** an outdated Crew tool still contributes to the non-optional count when both are present

#### Scenario: Actions with an old installed tool
- **WHEN** a coordinator launch or project action otherwise satisfies its existing guards but Crew is outdated
- **THEN** revision age alone does not refuse or disable that action
- **AND** existing installation, connection, ownership and capability refusals remain authoritative without a new update gate

### Requirement: Bounded repository read diagnostics
Git SHALL retain a bounded local runtime diagnostic per routed repository with read phase, occurrence time, quiet-refusal category and retry deadline. Evidence SHALL distinguish a fresh refusal from a cooldown-skipped read and remain inspectable without UI. It SHALL contain no raw replies, credentials, task inventory or paths, grant no authority and never block reads or rendering.

#### Scenario: Refusal followed by cooldown and success
- **WHEN** a repository's first targeted or ordinary read is rate-refused, skipped during cooldown, and later succeeds
- **THEN** diagnostic facts distinguish those phases and retain the sanitized last refusal time and absolute retry deadline after recovery
- **AND** bounded eviction limits repository retention and repeated skips do not create unbounded history or repeated episode logs

#### Scenario: Isolation, privacy and rendering
- **WHEN** local and remote repositories share names or a stale read finishes after a newer attempt
- **THEN** diagnostics remain machine/repository scoped and cannot overwrite newer phase facts or change read admission, counts or UI
- **AND** no diagnostic UI, portable export, render-time persistence or render-time notification is added

### Requirement: Declarative transient action inputs
Plugin cards SHALL support declared action forms with transient text and masked secret inputs through the common Settings renderer. Input values SHALL reach only the explicitly submitted action, never plugin settings, shared state, portable preferences, logs, deployment payloads or command arguments. Stored secrets SHALL NOT be returned to the form.

#### Scenario: Explicit submission only
- **WHEN** the owner types, blurs a field or presses Enter without invoking its declared submission action
- **THEN** no preference or private store is changed and no secret-bearing operation is started
- **AND** Install all and automatic checks cannot submit the form

#### Scenario: Masked input and action completion
- **WHEN** a secret field is rendered and its form is submitted
- **THEN** the value is masked, sent only to the captured action and cleared from editable form state on completion or failure
- **AND** only sanitized status or a non-secret hint can populate the resulting presentation

#### Scenario: Context retirement
- **WHEN** the card closes, its plugin is disabled, its machine changes or its form is cancelled
- **THEN** transient inputs are cleared and stale callbacks cannot submit, retarget or publish results into a later context
- **AND** an already-dispatched operation is not falsely reported as cancelled

#### Scenario: Generic declaration contract
- **WHEN** a plugin declares a transient action form
- **THEN** it uses shared kit controls without plugin-specific renderer branches
- **AND** persistence and preference import never invoke the action or restore its input values

### Requirement: Crew project folders register once
Settings SHALL NOT request registration of a folder that Crew already lists under another project name, and SHALL show that the folder is already added.

#### Scenario: Folder already registered under another name
- **WHEN** the user adds a folder that Crew already lists under a different name
- **THEN** Settings sends no registration request and shows that the folder is already added

### Requirement: Combined fleet placement evidence
A combined fleet SHALL accept legacy and supported placement-v1 workers in the same verified home and native space when minimal status omits task projects. Explicit project contradictions, unsupported versions and task/home or machine mismatches SHALL still refuse binding. Per-project placement SHALL still require matching authoritative project identity. Space titles SHALL NOT establish or invalidate identity.

#### Scenario: Minimal status and mixed combined workers
- **WHEN** read-only status identifies a live owner, exact same-home worker task identities and eligible finished-task PRs, but omits task projects, and one native combined child holds both legacy and valid placement-v1 workers
- **THEN** the coordinator and child are bound after exact live native membership verification on their own machine
- **AND** the coordinator task context includes eligible live and finished-task links without requiring relabeling, restarting or moving existing workers

#### Scenario: Explicit contradiction remains a refusal
- **WHEN** supported placement labels disagree with a supplied task project, task ID, adoption home or exact native space, or use an unsupported version
- **THEN** no fresh fleet binding or task-PR action authority is granted
- **AND** omitting project evidence in another task cannot excuse that explicit contradiction

#### Scenario: Per-project evidence is missing
- **WHEN** a worker claims per-project placement without authoritative matching task project evidence
- **THEN** the app does not infer the project from its labels, its title or another worker
- **AND** combined-mode compatibility cannot authorize that per-project child

#### Scenario: Combined title changes
- **WHEN** an unnamed combined child displays a different current worker directory name while its exact home, task and native membership evidence remains valid
- **THEN** the fleet relationship and coordinator task-PR scope remain unchanged
- **AND** renaming does not substitute for any missing identity proof

### Requirement: Four managed pull request stages
Git SHALL derive Build, Review, Approved or Ready only from assigned managed labels and documented aliases using existing reads. Without a managed label, Git SHALL show no stage chip or fallback robot. One bottom-right chip SHALL use assigned-colour-derived text and unchanged raised fill, without title reservation or tooltip. CI, review decisions and agent metadata SHALL NOT invent stage or promote Approved to Ready.

#### Scenario: Current and historical label names
- **WHEN** an ordinary or coordinator PR has a managed Build, Review, Approved or Ready label, with or without the managed robot prefix and with any letter case
- **THEN** its single bottom-right plain chip shows canonical Build, Review, Approved or Ready, retaining the published current round for Build
- **AND** Rework and Changes needed map to Build, and Under review maps to Review, including previous robot-prefixed names
- **AND** unrelated labels remain unchanged in underlying PR facts but hidden on the card, and managed aliases collapse without duplicate stage pills or tooltips

#### Scenario: Existing label reads and refresh
- **WHEN** a list, targeted older-active or coordinator PR read returns label arrays or a connection, including null or empty labels
- **THEN** stage uses only the same normalized assigned labels without another request or inference from a live build target
- **AND** existing refresh, source-machine routing and stale-reply guards apply to stage updates and removal
- **AND** narrow check/state safety reads preserve the last authoritative labels and stage colour

#### Scenario: Approved while checks are pending or failed
- **WHEN** the assigned managed label is Approved and checks are pending, failed or successful
- **THEN** Approved retains its label-derived caption colour and uses the same guarded build-owner navigation as Build, dim and inert if unavailable
- **AND** CI remains exclusively in the checks item, with no approved-CI-running or Review check CI chip
- **AND** required GitHub checks remain the merge gate; the app does not promote or merge the PR

#### Scenario: No managed label
- **WHEN** a PR in any state has no assigned managed stage label, including null or empty labels, only ordinary labels or a repository without the delivery workflow
- **THEN** no stage chip, stage tooltip, stage accessibility text, fallback robot or empty stage/robot slot is shown, even if a verified live ship/fix owner or current round exists
- **AND** eligible Open/Draft rows retain guarded related-agent navigation through the existing PR menu, not an icon or hidden title-line target
- **AND** the 74px row and metadata lines remain unchanged, unrelated labels are hidden, and metadata reserves no right-hand label placeholder

#### Scenario: Planning-only build owner
- **WHEN** a live ship/fix task has only planned its linked PR, including an unapproved draft plan
- **THEN** an assigned managed Build label shows first-round Build and its guarded build-owner action, while an unlabelled plan shows no stage chip or robot
- **AND** Build asserts neither implementation approval nor completion, and a task without a PR contributes no row or chip

#### Scenario: Multiple labels and unavailable agents
- **WHEN** several managed aliases coexist or the selected stage has no live connected role target
- **THEN** deterministic precedence Build before Review before Approved before Ready produces one bottom-right plain chip with no separate robot or top chip
- **AND** within the winning role the current-name assignment wins over aliases, followed by normalized-name and exact-name ordering, so colour selection is independent of API order
- **AND** stage remains in the bounded coordinator group even when unrelated labels precede it in underlying PR facts; unrelated labels are not rendered
- **AND** unavailable Build, Review, Approved and Ready remain dim and inert without a tooltip or fallback PR action

#### Scenario: Assigned Ready is not computed readiness
- **WHEN** the PR carries Ready, including when its displayed checks or separate review decision disagree
- **THEN** its managed chip reads Ready with that label's derived text colour and guarded build-owner navigation
- **AND** green checks or an approved review without that assignment never synthesize Ready
- **AND** the app does not claim to have evaluated required checks, complete delivery or permission to merge

#### Scenario: Renamed managed label
- **WHEN** a label is renamed to a documented current name or historical alias
- **THEN** its managed role still matches case-insensitively and its current assigned colour is used
- **AND** an arbitrary unrecognised rename remains an unmanaged label hidden from cards until the compatibility mapping is updated, without inference from source-repository ids, colour, substrings or CI

#### Scenario: Missing or invalid managed label colour
- **WHEN** an assigned managed stage label has a missing or invalid colour
- **THEN** its stage chip remains visible using neutral theme text with the existing contrast safeguard and unchanged raised fill
- **AND** the colour fallback does not authorize a chip when the managed label itself is absent

#### Scenario: Cached and held rows lose a managed label
- **WHEN** an authoritative eligible label-bearing read removes the final managed label from a cached, pinned, held or coordinator row
- **THEN** the next row projection removes its stage chip without stale stage text, accessibility, tooltip, fallback robot or empty metadata reservation
- **AND** unrelated labels remain preserved in underlying facts and hidden from cards; row height, source identity, guarded actions and existing refresh eligibility remain intact

### Requirement: Role-aware stage navigation
Build, Approved and Ready SHALL target ship or fix terminals by validated full crew.pr identity or matching repository/head branch. Review SHALL target only crew.kind=review terminals whose crew.pr matches the PR, never by branch. Live connected targets SHALL focus their existing machine-qualified terminal without opening GitHub. Separate review-verdict text SHALL use the same guarded build-owner action.

#### Scenario: Worker and reviewer share a PR
- **WHEN** ship and review terminals share the same full crew.pr URL while the reviewer sits on the base branch
- **THEN** Build, Approved, Ready and review-verdict text focus the ship terminal and Review focuses the reviewer
- **AND** an identically numbered PR in another repository never matches

#### Scenario: Branch fallback is build-only
- **WHEN** a ship or fix terminal lacks crew.pr but has the verified repository and PR head branch
- **THEN** it can be the build-owner target for Build, Approved, Ready or a verdict
- **AND** a review terminal without matching crew.pr cannot become a target through branch, footer or tab-name inference

#### Scenario: Exact identity outranks branch
- **WHEN** a ship terminal explicitly links another PR but its branch matches this PR, or a review terminal links another repository's same PR number
- **THEN** that terminal is not a stage target for this PR
- **AND** multiple eligible matches prefer exact PR identity, then the selected terminal, then stable model order

#### Scenario: Captured action becomes stale
- **WHEN** a target ends, moves, changes role or PR, disconnects, or the panel's captured context, stage or verdict becomes invalid before a click
- **THEN** the click does not focus a replacement terminal or open GitHub accidentally
- **AND** coordinator navigation still requires fresh verified same-home membership and exact captured task identity

#### Scenario: Preview and row actions
- **WHEN** a stage or verdict is rendered in a motion preview or activated in an ordinary row
- **THEN** previews remain noninteractive and live labels use their guarded agent action without also activating the row
- **AND** unavailable stage and verdict targets remain dim and inert without tooltips

### Requirement: Optional build review history
Git SHALL interpret published crew.round as the current build/review round, not a completed-review count. For an assigned Build stage, missing, invalid or first-round metadata SHALL show Build; current round 2 and later SHALL show Build n. Plan reporting and approval SHALL NOT advance the caption. crew.round, crew.finding and crew.approved SHALL NOT determine stage, invent history or create tooltips.

#### Scenario: First return from review
- **WHEN** the Build terminal reports current round 2 after its first actual requested-changes review and the PR carries a managed Build label
- **THEN** its plain chip reads Build 2 without a finding tooltip
- **AND** later current rounds advance the same chip's build number without adding another visible stage

#### Scenario: Older Crew has no review metadata
- **WHEN** terminal labels omit round, finding and approval metadata and the PR carries a managed Build label
- **THEN** the stage remains usable with canonical Build and no round or finding tooltip text
- **AND** absent findings are not replaced with invented text

#### Scenario: Approval metadata is not a fourth stage
- **WHEN** a terminal publishes crew.approved while GitHub labels still show Review or Build
- **THEN** the assigned managed label continues to determine the chip
- **AND** no CI-dependent chip or extra agent action is inferred from that SHA

#### Scenario: Spawn plan approval and implementation
- **WHEN** a ship task is spawned with current round 1, reports its plan, receives approval and begins implementation without any requested-changes review
- **THEN** each lifecycle step shows Build with no number only if a managed Build label is assigned, and otherwise shows no stage chip
- **AND** only a real requested-changes review advancing the published current round to 2 produces Build 2 on an assigned Build stage

### Requirement: Unavailable stage targets are inert
Build and Review chips SHALL be dimmed and non-clickable when their target has ended, is absent or is on a disconnected machine. Stage chips SHALL have no hover tooltip; accessible semantics SHALL identify known unavailability without inventing a target or verdict. Availability SHALL be rechecked before focus. Ended-target metadata SHALL grant no navigation authority and SHALL NOT be persisted as portable preferences.

#### Scenario: Ended build target
- **WHEN** the PR remains Build after its build terminal ends
- **THEN** its dimmed chip has accessible ended-build semantics, with the existing known CI state if available, and no tooltip
- **AND** the chip does not focus an agent or activate the row

#### Scenario: Ended reviewer
- **WHEN** the PR remains Review after its reviewer ends without a new verdict label
- **THEN** its dimmed chip has accessible reviewer-ended semantics and no tooltip
- **AND** no branch-matched worker is substituted as the reviewer

#### Scenario: Disconnected remote machine
- **WHEN** a known target belongs to a machine that is not connected
- **THEN** its chip is dimmed with accessible disconnected-machine semantics naming that machine, without a tooltip
- **AND** reconnecting with a valid live identity restores focus using its machine-qualified address

#### Scenario: No target observed
- **WHEN** no role-matched terminal is available and no prior terminal identity is known
- **THEN** the assigned managed stage is still shown dimmed with accessible unavailable-target semantics and no tooltip
- **AND** the app does not claim to know that an unobserved terminal ended

#### Scenario: Retained coordinator target loses live membership
- **WHEN** a previously verified coordinator target ends or its machine disconnects while its PR remains displayed, including historical-only rows
- **THEN** the same-home remembered identity supplies known ended or disconnected accessible semantics without requiring current live task membership for presentation
- **AND** stale membership and remembered identity authorize no focus or reads, and another home cannot borrow that identity

#### Scenario: Coordinator target reconnects before verification
- **WHEN** the target becomes live again but its coordinator membership is still unverified
- **THEN** the chip stays dimmed with accessible unavailable-target semantics and no tooltip
- **AND** only a fresh verified exact live task binding restores its focus action

### Requirement: Agent navigation shares pin motion
Stage chips and PR-menu related-agent actions SHALL share guarded navigation-first pin motion in ordinary and coordinator views when following selection and geometry is available. The clicked PR SHALL rise after destination resolution using native 320ms motion. A held header pin SHALL permit navigation without retargeting its source or animating into the destination. Handoff SHALL grant no read/action authority. No fallback robot SHALL be rendered.

#### Scenario: Ordinary click with an existing pin
- **WHEN** a live Build or Review chip or PR-menu related-agent action links another agent PR and the user activates it from an unheld list with a selected PR
- **THEN** focus changes immediately and the existing row slots are retained while the destination resolves
- **AND** with valid measured geometry the clicked row moves to the pinned position, the former PR pin returns to the list and affected rows move without a final jump

#### Scenario: Ordinary click before any pin exists
- **WHEN** the user activates a live Build or Review chip or PR-menu related-agent action from an initially unpinned ordinary list with the header pin unpressed
- **THEN** the same controller moves that row to the pinned position with no former-pin return when valid measured geometry is available
- **AND** timing, overlay, affected-row motion, cancellation and settlement remain the same as for a list with a selected PR

#### Scenario: Coordinator click into another agent space
- **WHEN** the user activates a live Build or Review chip or PR-menu related-agent action in an unheld verified coordinator list
- **THEN** focus changes immediately to that exact agent and a bounded inert source presentation retains the clicked row's measured origin when available
- **AND** the same controller moves that row to the destination's ordinary pinned position after selection resolves, without a permanent active PR pin in the coordinator list
- **AND** the destination independently reads its repository inventory and totals rather than treating the coordinator subset as complete

#### Scenario: Reviewer on its base branch
- **WHEN** a clicked reviewer has a matching full crew.pr but remains on the base branch without a PR footer in an unheld panel
- **THEN** that current label resolves the destination PR pin for the animation without a fabricated head-branch match or transcript read

#### Scenario: Cancelled or ghost navigation
- **WHEN** a destination cannot resolve within three seconds, context or Open/Closed changes, scrolling cancels the motion, or a different target is selected
- **THEN** the existing controller cancels retention without replaying focus or committing a false settled PR pin
- **AND** moving ghost rows and retained coordinator presentation never become navigation or worker authority

#### Scenario: Navigation from a held panel
- **WHEN** the user activates a currently valid stage or PR-menu related-agent action while the header pin is pressed
- **THEN** native navigation still targets that exact live agent, but the sidebar remains on its held source and view
- **AND** no destination pin-swap animation, optimistic source change or automatic unpin occurs

### Requirement: One complete-lifecycle Git loading animation
Ordinary and coordinator Git SHALL show one loading animation at a time: a cold Loading dot matching Plugins Checking or a stationary full-width 1px accent line immediately below the header for warm work. The line SHALL ease from zero opacity, breathe from zero on a 2400ms ease-in-out cycle, and ease back to zero on completion. The cold dot SHALL retain a nonzero breathing minimum. Reduced motion SHALL stay static. Other loading lifecycles SHALL remain unchanged.

#### Scenario: Cold ordinary and coordinator work
- **WHEN** enabled shown Git begins work without compatible previously shown content
- **THEN** cold Loading shows a leading 7px dot at the first header text anchor, followed by a 4px gap and blue 12px text with the header's vertical geometry, using Plugins Checking's 1100ms ease-in-out opacity pulse from 0.25 to 1 and no moving line or repository headers
- **AND** actionable failures, coherent inventory publication and count uncertainty remain unchanged

#### Scenario: Warm background and manual work
- **WHEN** shown Git performs warm return, verification, manual, webhook or safety work
- **THEN** one full-width thin accent line eases in from transparent and breathes by opacity only without positional motion, stepping or a sudden full-line first frame, while the existing list remains mounted without body Loading or Stale text
- **AND** overlapping work retains the same animation lifecycle until the last pending operation finishes and Refresh stays static, at normal contrast and usable for fresh replacement reads
- **AND** routine rerenders do not restart the line at full opacity or reset its phase

#### Scenario: Idle failure cooldown and retired callbacks
- **WHEN** work completes or fails
- **THEN** the warm line eases smoothly to zero before its presentation retires, without changing list geometry or asserting additional active work
- **AND** hide, disable or context retirement removes obsolete feedback immediately; obsolete work cannot retain or clear a newer context's loading feedback
- **AND** dormant cooldowns and uncertain totals do not assert active warm work; unresolved cold inventory may retain Loading only while active work or a scheduled eligible retry exists

#### Scenario: Work resumes during exit
- **WHEN** new eligible same-context work starts while the line is fading out
- **THEN** the line resumes smoothly without a full-opacity flash or a stale cleanup removing current activity

#### Scenario: Reduced motion
- **WHEN** reduced motion is requested
- **THEN** Git uses a static dim line or dot with the same geometry and work admission conditions, without an animation loop or animated entrance or exit
- **AND** other panels' loading feedback retains its existing reduced-motion behavior

### Requirement: Shared warm Git repository entry
Coordinator and worker entry SHALL share immediate compatible cached presentation, existing header activity and coherent in-place refresh. Worker entry SHALL show only its resolved repository section with the coordinator's header, count and chevron. Warm refresh SHALL NOT show body Loading or a blank frame. An unresolved destination without compatible cached presentation SHALL use existing cold Loading, never another destination's rows.

#### Scenario: Coordinator to worker with cached section
- **WHEN** a selected worker's exact machine and current location identify a repository whose compatible section has already loaded in the coordinator
- **THEN** the first destination frame contains that repository's cached section header, count, chevron and selected-tab rows without waiting for GitHub
- **AND** other repositories are absent and the existing header updating animation runs while eligible background refresh replaces facts in place

#### Scenario: Return to coordinator
- **WHEN** the same machine, owner, home and enable generation are selected again after a worker visit
- **THEN** its compatible sections, ordering, counts, folds and reveal/anchor presentation return immediately without a blank or body Loading frame
- **AND** current verification and admitted refresh use the same warm header activity and publication behavior as worker entry

#### Scenario: Cold destination and cached empty result
- **WHEN** a destination has no compatible presentation or its repository identity cannot be safely resolved
- **THEN** existing cold Loading remains while identity and data resolve, without guessing from a space name, branch or repository basename
- **AND** a cached authoritative empty result instead shows its known empty state with header activity while refreshing, not a cold Loading state

#### Scenario: Failure or rate refusal during warm entry
- **WHEN** a background refresh fails, is deferred by cooldown or loses fresh verification
- **THEN** compatible last-good presentation remains without a Loading replacement or false completed refresh
- **AND** existing scoped failures, quiet rate refusal, verification diagnostics and guarded recovery remain authoritative

### Requirement: Qualified bounded Git entry memory
Reusable Git presentation SHALL be bounded runtime-only data qualified by machine, canonical repository, credential routing, source inventory scope and enable generations. Cached task facts SHALL NOT authorize repository-wide totals, GitHub reads or agent focus. Authoritative identity changes and absence SHALL invalidate affected presentation, while obsolete replies SHALL NOT repopulate a new selection.

#### Scenario: Same number or repository on another machine
- **WHEN** two repositories share a PR number or two machines have the same repository name
- **THEN** only facts with the destination's full qualified identity can populate its section
- **AND** one machine's response, cached totals or folder mapping cannot be reused as the other's

#### Scenario: Directory and routing change
- **WHEN** a selected terminal changes directory, its repository mapping changes, effective routing changes, or a read proves the destination is not a repository
- **THEN** incompatible rows, counts and stale request publications are rejected before the next destination presentation
- **AND** an unproven new directory never borrows a former folder's repository solely from a retained task label

#### Scenario: Lifetime and authority
- **WHEN** Git or the relevant source provider is disabled and re-enabled, ownership changes, or the app restarts
- **THEN** affected entry snapshots cannot restore prior-generation inventory or grant stale worker actions
- **AND** hidden snapshots do no reads and contain no native handles, callback trees, credentials or portable or restart-persisted PR inventory

### Requirement: Space entry preserves order without pin motion
The effective sidebar agent's resolved PR SHALL pin above its section on every selection path without entry motion. A pressed header pin SHALL hold that context across native selection changes. Only panel stage/robot activation SHALL animate under existing guards when following selection. Collapse SHALL retain the PR pin; headers SHALL count remaining rows and disappear for lone pins. Tab totals SHALL stay full. Remaining rows and coordinator returns SHALL retain relative order.

#### Scenario: Direct agent-space entry
- **WHEN** the unheld sidebar follows direct entry to an agent space and its PR or branch matches a row in the cached section
- **THEN** the selected PR pins first, followed by a section header only if other rows remain; that header counts only those remaining rows
- **AND** entry starts no pin animation, including for a selected Draft PR

#### Scenario: Return to coordinator
- **WHEN** the unheld sidebar follows a return from a worker space to the coordinator
- **THEN** the coordinator's cached sections and ordering are restored directly with existing header refresh activity
- **AND** no permanent coordinator PR pin or entry-driven pin motion appears

#### Scenario: Existing chip and robot navigation
- **WHEN** the user clicks another agent PR's live stage label or fallback robot inside the unheld panel
- **THEN** existing click-origin navigation and move-to-top animation retain confirmation and cancellation rules and settle above the destination repository header
- **AND** native selection acknowledgement neither starts a second animation nor cancels the first because cached entry ran
- **AND** existing role-aware Approved navigation and unavailable-target refusals remain unchanged

#### Scenario: Empty or unverified coordinator seed
- **WHEN** the destination worker has no seed, a zero-count empty seed or an unverified coordinator source
- **THEN** it independently resolves its repository and requests its own selected page rather than treating seed counts as complete data
- **AND** successful reads clear Loading and the selected matching Draft PR pins above its section, without an empty header if it is alone

#### Scenario: Collapsed section and remaining counts
- **WHEN** one of four repository PRs is selected and its section is expanded or collapsed
- **THEN** the PR pin stays visible above the header, its header count is 3 and the tab total is 4
- **AND** releasing that PR selection restores header count 4, while a lone PR pin has no empty section header

#### Scenario: Agent selection changes without a chip click
- **WHEN** tab, sidebar or keyboard selection changes between two agents or to a terminal with no PR while the header pin is unpressed
- **THEN** the PR pin follows the resolved selected-agent PR or clears for a resolved no-PR target, without entry animation or clickPin authority

#### Scenario: Header pin takes precedence over navigation
- **WHEN** the header pin holds agent A and native selection changes to B
- **THEN** A's effective PR association remains above the section without navigation-driven pin motion, removal or replacement by B
- **AND** unpinning the header resolves B under the ordinary coherent-entry rules

### Requirement: Repository identity belongs to the Git section header
The main Git header SHALL show only its Git title/chevron, tools and existing refresh/status feedback, not a duplicate repository name or repository popup. Canonical repository identity, counts and folding SHALL remain in the section header. Code, Pull requests and Actions page shortcuts SHALL be removed, not relocated. Existing PR Open and Copy path menus SHALL remain unchanged.

#### Scenario: Worker and coordinator main headers
- **WHEN** either view renders a known repository, refresh or unverified retained data
- **THEN** the main header has no repository name, repository URL tooltip or repository context-menu entry by mouse or keyboard
- **AND** refresh/verification activity and sanitized diagnostics remain on the existing status indicator, with canonical identity/count/chevron in the section header

#### Scenario: Individual pull request actions
- **WHEN** a user opens a PR row context menu after main-header simplification
- **THEN** its captured Open and Copy path actions and keyboard handling remain intact
- **AND** no Code, Pull requests or Actions repository-page shortcuts are offered anywhere in the panel

### Requirement: One worker-space intent reconciles all known homes
One Herdr intent SHALL cover every authoritative known local and connected-machine Crew home, including several homes on one machine. Capable reachable homes SHALL receive the current mode through existing Crew machine execution. New homes and returning offline machines SHALL receive the latest intent without another switch change. Home observations SHALL NOT overwrite intent.

#### Scenario: On and off apply globally
- **WHEN** the switch changes on or off with several known homes on local and remote machines
- **THEN** each capable reachable home is reconciled to per-project or combined respectively, independent of current selection
- **AND** equal local home paths on different machines remain distinct targets
- **AND** combined is the default when the preference is absent

#### Scenario: Machine returns after missing several changes
- **WHEN** a known machine is offline while intent changes and then becomes reachable
- **THEN** its homes remain pending during the outage and receive only the latest intent when eligible
- **AND** already-applied homes do not conceal the pending machine

#### Scenario: Later home and restart
- **WHEN** an authoritative new home appears or Herdr restarts with saved intent
- **THEN** reachable homes are checked and reconciled without requiring another toggle
- **AND** a later home on an already-known machine is not mistaken for that machine's earlier home
- **AND** remembered observations never count as current confirmation after restart

#### Scenario: Bounded private target catalog
- **WHEN** a home temporarily becomes unreachable or target capacity is exhausted
- **THEN** known unresolved homes are not silently forgotten and capacity is reported as incomplete coverage
- **AND** the app neither scans arbitrary directories nor exports home identities, errors or pending state as preferences

### Requirement: Worker-space writes require Crew local-set capability
Before writing, Herdr SHALL require exit-zero capability JSON advertising worker-space-local-set version 1, both modes and explicitHome true. Writes SHALL use only crew config worker-space --set-local combined|per-project --home with an absolute target and --json. Success SHALL require a valid matching target/mode result. Missing support, refusals and uncertain results SHALL NOT authorize success or ownership workarounds.

#### Scenario: Strict installed capability probe
- **WHEN** installed Crew receives crew config worker-space --capabilities --json
- **THEN** only the exact supported capability schema enables the desktop setter
- **AND** missing capability, an unsupported version, text output, ignored flags or malformed JSON leaves writes unavailable
- **AND** timeout or transport failure remains unavailable rather than proof of unsupported Crew

#### Scenario: Read and write confinement
- **WHEN** a known home's observed mode differs from intent
- **THEN** the read uses crew config worker-space in that explicitly scoped home and the setter receives that home's absolute path
- **AND** the app validates capability, version, ok, canonical home, effective mode and changed in the JSON response against the captured request
- **AND** it does not use the legacy positional owner-only setter, direct crew.json edits, terminal-identity impersonation, crew start/end or lock manipulation

#### Scenario: Refused result
- **WHEN** a setter returns a documented refusal with exit 2, 3, 4 or 70, or an invalid success response
- **THEN** its home remains unresolved with a stable sanitized reason and no fabricated mode change
- **AND** other successful homes and global intent are preserved
- **AND** no refusal is bypassed by initialization, repair, elevation or coordinator control

#### Scenario: Existing work is untouched
- **WHEN** Crew accepts either worker-space mode
- **THEN** only future independent task admissions use the current choice
- **AND** running agents stay in place while reviews and replacements retain source placement
- **AND** Herdr does not move, restart, relabel, create or delete terminals, spaces, tabs or panes to apply the choice

### Requirement: Worker-space reconciliation is bounded and truthful
Enabled policy work SHALL run outside rendering on the existing recurring lifecycle with bounded transport, shared single-flight ownership and per-home write serialization. Changed intent SHALL supersede queued work and stale replies SHALL NOT confirm newer intent. Failures SHALL retain truthful machine status and retry when eligible. Closing Settings SHALL NOT abandon the policy; disabling Crew SHALL stop new work.

#### Scenario: Intent changes during application
- **WHEN** a setter is in flight while intent changes again
- **THEN** the old result cannot mark the new intent applied and no overlapping setter targets that home
- **AND** after settlement the current intent is reconsidered, not an earlier queued value

#### Scenario: Timeout then recovery
- **WHEN** a write outcome is unknown, a home refuses, or a machine disconnects
- **THEN** no optimistic confirmation is published and current intent remains pending, refused or failed for that machine
- **AND** an uncertain outcome requires a fresh read before another write
- **AND** existing lifecycle reachability checks and bounded retry reconsider the current intent without a new transport or busy loop

#### Scenario: Multiple mounted copies and disablement
- **WHEN** several views need the same home or Crew is disabled during a request
- **THEN** healthy requests coalesce and disabled or superseded continuations start no follow-up work
- **AND** an expired owner cannot publish over its successor or turn an abandoned request into confirmed success

#### Scenario: Fake-only setting verification
- **WHEN** on, off, missing capability, one refused home, offline return, later home and restart persistence are exercised
- **THEN** Crew commands, homes and responses are fake and isolated from the person's configuration and coordinators
- **AND** both intent and machine-scoped application status are asserted rather than inferring success from a switch change

### Requirement: Isolated targeted pull facts
Targeted reads SHALL refuse invalid per-alias PR identity or row shapes without publishing those facts or blocking healthy sibling aliases. Transport, rate and unscoped failures SHALL retain existing whole-read refusal rules.

#### Scenario: Malformed alias beside healthy PR
- **WHEN** one targeted alias has a mismatching number/URL, unknown state, invalid title or failing normalization beside a valid sibling
- **THEN** that alias returns an entry-local error and contributes no new cached facts while the valid sibling publishes normally
- **AND** a malformed owner/native envelope or whole-read rate/transport failure cannot gain authority from partial data

### Requirement: Frame-local Git presentation snapshots
Git MAY reuse native identity collections and verified/presentation provider contexts within one frame to bound repeated presentation work. Snapshots SHALL NOT grant read or focus authority after that frame.

#### Scenario: Many rows and a changed captured target
- **WHEN** several Git rows render against the same native collections and provider context
- **THEN** presentation reuses those frame-local facts without per-row transport or repeated native collection reads
- **AND** a subsequent click resolves current role, PR, membership and native identity again, refusing a stale or changed target

### Requirement: Complete-task root retry authorization
Abandoned-root recovery SHALL remain bounded across the entire root and branch-resolution task, including internal repository resets. A successful rev-parse alone SHALL NOT renew the budget. Repeated abandonment SHALL require separate one-shot manual root authorization; retained or expired GitHub rate credit SHALL NOT authorize root retries.

#### Scenario: Branch stage is abandoned repeatedly
- **WHEN** rev-parse succeeds but symbolic-ref is abandoned twice
- **THEN** automatic recovery stops with the truthful manual-retry error
- **AND** later lifecycle/render ticks cannot dispatch more root reads until explicit authorization

#### Scenario: Manual root attempt is abandoned
- **WHEN** the person requests Refresh after automatic recovery is exhausted
- **THEN** one root attempt consumes that authorization
- **AND** abandoning it cannot reuse either the authorization or any retained rate-bypass object

### Requirement: Tab-scoped actionable page failures
Open and Closed SHALL retain their own actionable page errors. A failure in one tab SHALL NOT suppress the unread sibling's first page. Existing request, freshness, rate and obsolete-lease guards SHALL remain intact.

#### Scenario: Unread sibling after HTTP refusal
- **WHEN** one tab receives HTTP 503 and the person selects its never-loaded sibling
- **THEN** the sibling remains due and can fetch normally without manual Refresh
- **AND** returning to the failed tab restores its own error rather than inventing a successful load

### Requirement: Tight bottom-right plain stage projection
The assigned managed-stage control SHALL use plain Build, Review, Approved or Ready text on the bottom-right checks line, assigned-colour-derived text, unchanged raised fill and 6px side padding, without emoji, outline or tooltip. Current round 1 SHALL show Build; n >= 2 SHALL retain Build n. Titles SHALL use their full existing content width with no robot reservation. Probes SHALL measure the same caption/style without navigation handlers.

#### Scenario: Full-width title and supplied round
- **WHEN** normal or narrow rows show any assigned managed stage, including supplied current Build rounds
- **THEN** the title truncates only at the right content edge with no stage or robot reservation
- **AND** exactly one bottom-right chip is visible, and changing the round invalidates its measured caption
- **AND** side padding is 6px, row height remains 74px and the metadata-line height and trailing anchor are unchanged

#### Scenario: Preserved role actions
- **WHEN** the visible stage is activated
- **THEN** fresh guarded Build, Approved and Ready targets focus their build owner and Review focuses its reviewer
- **AND** unavailable targets remain dimmed/inert with accessible semantics, while probes and ghosts cannot navigate

### Requirement: Selected-agent pin and remaining-section projection
The resolved effective sidebar agent PR SHALL own the PR pin independently of clickPin. A pressed header pin SHALL hold the captured agent source. Unheld tab/sidebar/keyboard selection SHALL pin without animation; only existing row-control clicks SHALL retain move-to-top motion. The PR pin SHALL remain above its section, visible when collapsed. Headers SHALL count only unpinned rows beneath them and disappear for a lone PR pin; tab totals SHALL remain full.

#### Scenario: Selection follows the agent
- **WHEN** tab, sidebar or keyboard selection switches between agents or to a resolved no-PR terminal while the header pin is unpressed
- **THEN** the PR pin follows the resolved PR or clears without entry motion or stale click ownership

#### Scenario: Collapsed, lone and unpinned sections
- **WHEN** one of four PRs is pinned above its section
- **THEN** its header shows 3 and its tab total remains 4; collapse hides only the three remaining rows
- **AND** releasing the PR selection restores header count 4, while a section consisting only of the PR pin has no empty header

#### Scenario: Held agent remains the association source
- **WHEN** the header pin is pressed and another agent or space is selected
- **THEN** the panel's PR pin is still resolved against the held agent, not current focus
- **AND** the header pin is independent of the PR row's selected presentation

### Requirement: Label-only Git tabs
Ordinary and coordinator Git panels SHALL display only Open and Closed labels in their tab controls, without count bubbles, count reservations or count-only tooltips. Existing selected styling, accessible tab names and selection behavior SHALL remain. Repository section counts SHALL remain unchanged.

#### Scenario: Unknown cached and loaded totals
- **WHEN** either Git view renders with unknown, partial, cached, zero or authoritative totals, including during refresh or failure
- **THEN** the controls read only Open and Closed and reserve no badge width
- **AND** internal total uncertainty does not introduce a visual tab counter or count-only tooltip

#### Scenario: Repository counts remain
- **WHEN** loaded repository sections expand, fold, refresh or contain a selected pinned PR
- **THEN** their existing scoped counts remain, including the ordinary header's remaining-row count
- **AND** removing tab badges changes no repository eligibility, order, cursor, pin or selected tab

### Requirement: Exclusive cold Git loading presentation
Ordinary and coordinator Git panels SHALL never show repository section headers or their counts together with body Loading. Unresolved cold reads SHALL show one pulsing Loading message at the same position below Open/Closed in both views. Successful partial sections SHALL wait for coherent publication. Actionable failures SHALL remain visible without a section header while Loading remains; failure-only sections SHALL remain headerless after Loading ends.

#### Scenario: Ordinary identity arrives before its first page
- **WHEN** the repository identity is known but no compatible selected-tab page or published section is ready
- **THEN** only the standard pulsing Loading message represents the pending list, without a repository header or zero section count
- **AND** the header and eligible rows appear together when ready, replacing Loading; an empty result instead shows its single header-position empty text without a header

#### Scenario: Coordinator mixed pending success and failure
- **WHEN** a cold coordinator has successful sibling reads and unresolved first reads, with or without actionable repository failures
- **THEN** one pulsing Loading message remains, all repository headers/counts and successful partial rows are withheld, and applicable failures remain visible as scoped notices
- **AND** failures are not hidden by saved folds while their headers are withheld
- **AND** after first reads settle, eligible nonempty sections use their ordinary headers, failure-only sections remain headerless and Loading disappears

#### Scenario: Warm empty and nonempty results
- **WHEN** a compatible previously published list or authoritative empty result refreshes
- **THEN** that presentation remains without body Loading, and only the under-header line animates while work is active
- **AND** visible failures, pins, folds, paging and scroll behavior retain their existing policy except that zero-row headers remain absent

### Requirement: Coordinator repository sections follow connected children
Coordinator Git repository sections SHALL follow matching connected child-space order. Matching SHALL use verified same-home live task PR repository identity and exact same-machine native membership, never names or guessed folders. A child representing several repositories SHALL supply no unique match. Unmatched sections SHALL follow matched sections in their existing relative order. Ordering SHALL grant no read or navigation authority.

#### Scenario: Sections and sidebar initially disagree
- **WHEN** the connected sidebar children are xrbuild then myworkflows and verified task membership associates each with its canonical GitHub repository
- **THEN** their coordinator Git repository sections appear in that same order rather than alphabetical repository order
- **AND** matching uses the task PR's canonical owner/repository and exact containing native child space, even if the space is renamed or its selected terminal changes folder

#### Scenario: Child reorder and restart
- **WHEN** a user reorders connected siblings and native space order acknowledges the change
- **THEN** the shown coordinator Git sections update to that order through the existing lifecycle without a GitHub lookup, manual refresh or panel reopen
- **AND** reopening, switching Open/Closed or restarting derives the same order from current native child order once matching facts are available
- **AND** saved repository folds and the relative order of PR rows within each section remain unchanged

#### Scenario: Finished task without a child
- **WHEN** a repository has eligible finished-task PRs but no currently matching child space
- **THEN** its section appears after matched sections, retaining its prior order relative to other unmatched sections
- **AND** no section, task or PR is dropped merely because its former space is gone

#### Scenario: Combined child represents several repositories
- **WHEN** exact verified live task links place multiple distinct repositories in one connected child space
- **THEN** that child provides no unique repository-order match and those sections remain in the unmatched tail unless another child supplies an unambiguous match
- **AND** the app does not guess a repository from the child title, registered project name, directory or an unrelated terminal

#### Scenario: One repository has several matching children
- **WHEN** one canonical repository is uniquely associated with more than one connected child
- **THEN** its single deduplicated section uses the earliest such child in current sidebar order
- **AND** counts and PR identities are unchanged and tied or unmatched ranks retain their existing relative order

#### Scenario: Membership uncertainty and unrelated panel work
- **WHEN** current verification becomes unavailable or a different home, owner, machine or enable generation replaces the context
- **THEN** presentation-only ordering can retain compatible already-verified associations but cannot establish new authority or borrow another scope's matches
- **AND** existing cold/warm loading, counters, row labels, disclosure, reveal limits, cache eligibility and worker actions retain their own behavior
- **AND** section reordering changes no Crew record, native tab/terminal placement or portable preference

### Requirement: Stage hover suppression includes parent label groups
Stage hover SHALL show no tooltip, including assigned aliases, round/finding details or agent-action text inherited from label-strip or metadata parents. Unrelated labels and metadata SHALL retain their existing informative tooltips, and PR titles SHALL retain full-title hover. This policy SHALL use existing fit facts without adding measurement work or reads.

#### Scenario: Hover any stage
- **WHEN** Build, Build 2, Build 3, Review, legacy Rework projected as Build or Approved is hovered in any row variant
- **THEN** the control has no stage tooltip, whether enabled, unavailable, ghost or clipped
- **AND** its existing click, keyboard and accessibility behavior remains available as appropriate

#### Scenario: Mixed label strip
- **WHEN** an unrelated label is clipped beside a managed stage
- **THEN** the existing label-group tooltip can expose the unrelated label's complete name
- **AND** stage aliases, agent names, findings and stage-only text are not reintroduced through that parent tooltip

### Requirement: Authoritative Crew project kinds
Crew Projects SHALL show kind labels only with supported versioned Crew capabilities and valid machine-readable project data. The labels SHALL be Plain, Delivery and Gate, in that dropdown order. The app SHALL NOT infer kinds from human-readable output, repository files or task history. Older Crew SHALL retain existing path, Add and Remove behavior without a kind label or editor.

#### Scenario: Supported authoritative listing
- **WHEN** the selected machine advertises supported JSON listing and kind-only editing and returns valid project rows
- **THEN** each row shows its folder and Crew-supplied kind using Plain, Delivery or Gate, without a truncated kind caption
- **AND** exact registered names, including valid dotted names, remain the operation identities
- **AND** the dropdown lists Plain, Delivery and Gate in that order, without option tooltips

#### Scenario: Older or unrecognized Crew
- **WHEN** capability probing returns help text, ignored flags, missing support, malformed JSON or an unknown version
- **THEN** kind labels and editors are absent without breaking existing folder listing, Add or Remove
- **AND** existing legacy path parsing is not extended to interpret delivery-related human text

#### Scenario: Invalid advertised listing
- **WHEN** a supported API returns malformed project facts, unknown kinds, duplicate names or invalid home identity
- **THEN** no guessed kind or editable target is published
- **AND** the failed read does not become an authoritative empty list or a successful kind change

### Requirement: Shared hover and focus project-kind editing
A supported project row SHALL display a quiet left-aligned kind label in a shared fixed column and reveal the standard Settings dropdown at the same text position on pointer hover or keyboard focus. Remove SHALL retain its separate trailing slot without overlap or horizontal jump. Dismissed menu focus alone SHALL NOT keep a row revealed. The shared declarative renderer SHALL own this optional control, leaving other plugin rows unchanged.

#### Scenario: Pointer editing and stable geometry
- **WHEN** the pointer enters a supported project row
- **THEN** its kind label becomes the shared Settings dropdown with all three named choices
- **AND** quiet labels and revealed trigger text share the same left edge across every row
- **AND** Remove remains available beside it without overlap, while only the folder truncates within its own remaining width
- **AND** no Projects column header is added

#### Scenario: Keyboard editing and dismissal
- **WHEN** keyboard focus reaches the project row or its controls
- **THEN** the dropdown and Remove are discoverable and operable without a pointer
- **AND** opening a dropdown keeps it revealed when the pointer leaves; Escape dismisses without writing, and focus leaving a closed row restores its quiet label
- **AND** genuine keyboard navigation retains operability without treating pointer-origin restored focus as keyboard intent

#### Scenario: Open close and move to another row
- **WHEN** a row's menu closes after selection, Escape or outside dismissal and the pointer moves to another row
- **THEN** the former row returns to its quiet label unless it holds genuine keyboard focus
- **AND** the row under the pointer reveals normally without the dismissed menu leaving a second stale reveal
- **AND** closing while the pointer remains on the original row keeps that row revealed

#### Scenario: Other list rows
- **WHEN** a list has no declared row choice
- **THEN** its existing path or label and hover-Remove layout and behavior remain unchanged

### Requirement: Acknowledged machine-bound project-kind changes
Kind edits SHALL target the captured machine, home and existing registration through Crew's advertised kind-only API. The confirmed label SHALL remain until matching stored-value acknowledgement; failures SHALL show one short inline sentence. The app SHALL NOT re-add projects, edit Crew files, bypass ownership or replay uncertain writes. Stale callbacks SHALL NOT dispatch or publish into another context.

#### Scenario: Successful local or remote selection
- **WHEN** a person chooses a different kind for a local or SSH-selected project
- **THEN** one explicit request goes through the existing selected-machine transport for that captured home, registered name and folder
- **AND** only a matching successful stored-value result updates the label, followed by the authoritative list refresh
- **AND** folder, unrelated project settings and existing tasks remain untouched

#### Scenario: Supported coordinator-owned home
- **WHEN** Crew advertises safe kind editing and acknowledges the matching stored value while a coordinator owns the captured home
- **THEN** Settings applies the normal successful update without an ownership warning or a separate app-side ownership restriction

#### Scenario: Refused or uncertain change
- **WHEN** Crew refuses ownership, rejects a kind, reports a changed registration, disconnects or returns an invalid or uncertain acknowledgement
- **THEN** Settings retains the last confirmed kind and shows a short inline failure sentence without a raw usage dump
- **AND** an older Crew's ownership refusal shows neutral wording without the instruction to change projects from another session
- **AND** pending controls prevent duplicate changes; an uncertain outcome requires a fresh read before a further write and is never automatically replayed

#### Scenario: Context changes during editing
- **WHEN** the machine changes, Settings closes, the plugin is disabled or the row registration is replaced while a dropdown or request is pending
- **THEN** obsolete controls cannot dispatch, retarget or publish into the replacement context
- **AND** an already-submitted write is not falsely claimed to have been cancelled

#### Scenario: Fake-only verification
- **WHEN** capability, local and remote transport, hover, keyboard focus, success, refusal or obsolete response behavior is exercised in tests
- **THEN** tests use fake Crew replies and isolated UI/transport fixtures without the person's real Crew homes, running app or SSH machines

### Requirement: Coherent agent entry layout
Git SHALL resolve known PR association before the first target-content paint on an agent or space switch, directly rendering the final pinned or ordinary layout. Genuinely unresolved associations SHALL retain compatible stable content or calm Loading, never an intermediate unpinned target list. Different-pin and reverse switches SHALL obey the same rule. Stale association replies SHALL NOT affect a later selection.

#### Scenario: Agent switches
- **WHEN** entry changes from a no-PR agent to a known PR agent, to another PR agent or back to a no-PR agent
- **THEN** the target content uses exactly one layout and its PR row vertical positions do not change after its first content paint
- **AND** pending association resolution does not briefly expose a different pin/list layout

#### Scenario: Association read cannot resolve successfully
- **WHEN** the linked PR is authoritatively absent or a root, footer or targeted read fails, times out or is abandoned
- **THEN** absence releases admission to the final list; other failures expose actionable retry feedback and last-good content rather than perpetual Loading or a blank body
- **AND** raw alias errors are classified before absence decisions, pending footer reads have a finite deadline and obsolete replies cannot overwrite recovery

#### Scenario: Same-terminal footer changes
- **WHEN** periodic or manual root verification succeeds while the selected terminal stays the same and its footer PR changes or disappears
- **THEN** forced association demand runs after root loading clears, retaining the prior pin until the replacement resolves
- **AND** forced demand received during loading is not discarded

### Requirement: Quiet discarded read snapshots
A PR changing during a detail read or an obsolete/superseded refresh SHALL be discarded quietly, retaining last-good row content without a notice, error flash or layout shift. Retry SHALL be bounded through existing refresh scheduling. Actual actionable read failures SHALL retain their notices; stale snapshots SHALL NOT count as successful fresh reads.

#### Scenario: Head or state changes during detail read
- **WHEN** a detail response no longer matches the initial page's PR head, state or draft status
- **THEN** no partial result or changed-during-read notice is published and the existing row stays in the same position
- **AND** an eligible bounded later retry can publish a coherent replacement without a new immediate retry loop

### Requirement: Verdict labels navigate to the build owner
Git verdict labels, including Approved and Changes requested, SHALL use Build's guarded build-owner navigation with identical pointer, cursor, hover, focus and keyboard behavior and no tooltip. Missing, ended or disconnected targets SHALL be dim and inert like Build, without opening the PR. Review stage SHALL retain reviewer navigation. Verdict captions and colors SHALL remain independent of target availability.

#### Scenario: Verdict activation
- **WHEN** a verdict label is clicked or activated with Enter or Space in ordinary or coordinator Git
- **THEN** the exact currently eligible PR build owner is focused using the same navigation and pin-motion controller as Build, without opening GitHub
- **AND** captured stale targets, preview/probe labels and unavailable terminals cannot navigate or fall through to the row link

#### Scenario: Verdict appearance
- **WHEN** a verdict is live, unavailable, focused or hovered
- **THEN** its native caption and color remain, interaction styling matches Build and no tooltip appears, including from parent groups

### Requirement: Header-position Git body feedback
Ordinary and coordinator Git SHALL place list-replacing empty and non-read informational text at the first repository header text's left edge and vertical position, with the same single-line row height at the current zoom. Confirmed repository absence SHALL use the standard muted body empty state. Applicable read failures and status notices SHALL use the pinned notice footer instead. Shared feedback in other panels SHALL remain unchanged.

#### Scenario: Empty tab replaces a repository list
- **WHEN** Open or Closed has no qualifying PRs and its empty text replaces the first repository header
- **THEN** the message text has the same x and y position and single-line row height as the header text at 100% and 130% zoom
- **AND** switching tabs or receiving content does not add a feedback-specific offset

#### Scenario: Error or information replaces the list
- **WHEN** a Git panel has an actionable read failure or plain read-status notice, with or without loaded rows
- **THEN** that notice appears in the pinned footer rather than replacing a body header or following the final row
- **AND** long errors remain readable without overlapping rows or hiding actions
- **AND** non-repository explanations and other non-read informational body messages retain the first header-position anchor

#### Scenario: Confirmed repository absence is an ordinary empty state
- **WHEN** the current folder is authoritatively not a Git repository, or has no GitHub repository
- **THEN** the panel retains the wording “Not a git repository” or “No GitHub repository” and renders it through the same body empty-state element as “No open pull requests”
- **AND** colour, text size, font weight, position and padding match that standard muted empty state at 100% and 130% zoom, without an error card or reserved notice footer

#### Scenario: Genuine failures remain distinct
- **WHEN** sign-in, missing GitHub CLI, access, repository-not-found, interrupted reads or request failures require applicable feedback
- **THEN** the existing actionable error treatment, footer placement, wording and recovery remain unchanged rather than being classified as repository absence
- **AND** rate limits and transient failures retain their existing quiet retry and neutral outage-notice policy

#### Scenario: Existing loading presentation
- **WHEN** unresolved cold data shows pulsing Loading or a warm list refreshes
- **THEN** the existing cold dot/text placement and lack of repository headers remain unchanged, and warm work retains its list with only the stationary under-header breathing line
- **AND** no global change moves Files or another panel's messages

### Requirement: Zero-row repository header suppression
Ordinary and coordinator Git SHALL omit a repository's header, count and chevron when the selected tab contains no qualifying PRs for it. Applicable actionable notices SHALL remain visible without a zero-row header. An authoritatively empty tab without notices SHALL show exactly one tab-specific empty text. Header visibility SHALL NOT change inventory, saved folds or repository ordering.

#### Scenario: Some repositories are empty
- **WHEN** one repository has selected-tab PRs and another has none
- **THEN** only the nonempty repository has a header and PR rows, with no name, zero count or chevron for the empty repository
- **AND** changing Open/Closed recomputes eligibility without disturbing the connected-child order of remaining sections

#### Scenario: All repositories are empty
- **WHEN** all selected-tab repository reads settle authoritatively without qualifying PRs or actionable notices
- **THEN** the body shows only one No open pull requests or No closed pull requests message at the first header position
- **AND** no repository header, zero count or chevron remains, even if its fold was saved or its final PR just left the selected tab

#### Scenario: Failure without rows
- **WHEN** a repository has an applicable actionable read failure but no qualifying selected-tab PRs
- **THEN** its notice remains visible and scoped to that repository without a header, count or chevron, including after cold Loading ends
- **AND** a saved fold cannot hide that headerless notice, while quiet rate refusals retain their existing Loading or last-good presentation

#### Scenario: Folded and pinned nonempty sections
- **WHEN** qualifying rows exist but a section is intentionally folded, or an ordinary selected PR is pinned
- **THEN** folding alone does not make the section empty and existing remaining-row counts and lone-pin header suppression remain intact
- **AND** omitted empty sections retain their saved fold keys for later reappearance

### Requirement: Consistent Git stage and verdict boxes
Git stage controls SHALL share one fixed width from the widest natural caption in Build, Review, Approved, Ready and Build 2–99 plus 6px padding per side. Verdicts and larger rounds SHALL NOT widen that set. Width SHALL follow the interface font/style and zoom, never available space or historical labels. Stage and verdict controls SHALL retain 18px height, centred text and guarded interactions.

#### Scenario: Common geometry across captions
- **WHEN** ordinary or coordinator rows show Build, Build 2 through Build 99, Review, Approved or Ready at 100% or 130% zoom
- **THEN** all stage controls use the same width, with the widest finite-set caption retaining exactly 6 logical pixels on either side and shorter captions centred
- **AND** the size accounts for the entire finite set even when captions are absent, without extra allowance or fill-width growth
- **AND** hover, focus and click share that box without a repeat-only tooltip or a changed title reservation or block height
- **AND** changing interface font/style at unchanged zoom remeasures the box and rejects callbacks from the retired font/style

#### Scenario: Rare longer round
- **WHEN** an accepted Build caption contains more than two round digits and exceeds the fixed box's content width
- **THEN** it clips or ellipsises inside the same width and an overflow tooltip exposes its complete original caption
- **AND** switching between statuses, missing round data and accepted rounds never enlarges the shared width or changes accepted round metadata

#### Scenario: Independent verdict presentation
- **WHEN** a PR has an Approved or Changes requested GitHub review decision
- **THEN** at most one corresponding verdict control occupies its existing position in the left metadata run using only its own natural caption width and normal padding
- **AND** Changes requested is displayed as Changes, with Changes requested in its tooltip and accessible name; Approved remains unchanged
- **AND** it neither replaces the stage nor adds a second chip at the right
- **AND** it never contributes to the shared stage width or creates a second metadata line
- **AND** existing overflow priority yields the whole verdict before clipping checks or compact task fractions, preserving its action and unavailable-state handling

#### Scenario: Long title and retained presentations
- **WHEN** long-title rows appear in ordinary, coordinator, pinned, scrolling, probe or ghost presentations at either zoom
- **THEN** existing title truncation and full-title hover remain intact and the stage/verdict does not gain a title-line reservation
- **AND** visible, probe and ghost stages use identical sizing, while probes and ghosts retain their noninteractive behavior
- **AND** released stage space remains available to checks, tasks and review metadata without earlier truncation than the baseline

### Requirement: Non-actionable delivery kind explanation
The Projects description SHALL append Delivery kinds in inline accent styling with a dashed underline. Hover or keyboard focus SHALL show three two-column explanations: regular-weight foreground kind names on the left and muted descriptions on the right. All descriptions and their wrapped lines SHALL share one left edge, with no separating dashes or column headers. Clicking SHALL do nothing, using the existing tooltip treatment.

#### Scenario: Complete explanation
- **WHEN** the person hovers or focuses Delivery kinds after Git folders crew may work in on this machine.
- **THEN** Plain says The worker codes right away; Crew opens the pull request and reviews it.
- **AND** Delivery explains that the worker plans in a draft pull request and codes after approval; Crew reviews
- **AND** Gate explains that the gate tool reviews, tests and opens the pull request
- **AND** each entry stays one short sentence, without small-fix or gate-skip detail
- **AND** Plain, Delivery and Gate use regular-weight white foreground styling in one left column, while descriptions use the existing grey tooltip text style in a second column
- **AND** descriptions share a single left edge across entries and wrapped lines, without dashes, overlap, clipping or column headings
- **AND** clicking does not open a URL, menu or action, and no command or machine read is started

### Requirement: Concurrency-safe Settings checks
Settings SHALL queue execution within available transport capacity and retry confirmed pre-start concurrency refusals without showing their raw text, an Error badge or an invented to-fix count. Waiting refreshes SHALL retain the same context's last-good project list and confirmed requirement badges. Invalidated queued work SHALL stop before dispatch, and uncertain submitted writes SHALL NOT be replayed.

#### Scenario: Plugins opens during execution saturation
- **WHEN** Plugins checks encounter a refusal such as 16 execs are running already before a command starts
- **THEN** requests wait and retry with bounded active concurrency instead of publishing failure or missing-install results
- **AND** known rows, confirmed badges and the true fix count remain while waiting
- **AND** a cold check stays pending without claiming ready, error or missing setup
- **AND** when capacity becomes available a successful read replaces the retained facts coherently

#### Scenario: Reduced check fan-out
- **WHEN** Plugins checks a list of installed tools whose status one read-only command can supply
- **THEN** it uses batched facts rather than launching a separate transport for every tool
- **AND** each tool retains its own truthful ready, missing, optional or actionable-failure result

#### Scenario: Context retirement and genuine failure
- **WHEN** queued work becomes obsolete through machine change, Settings close, plugin disablement or a superseding check
- **THEN** it cannot dispatch follow-up work or replace another context's facts
- **AND** genuine non-concurrency failures keep their normal actionable diagnostics rather than being hidden as capacity contention

#### Scenario: A setter meets capacity refusal or uncertain submission
- **WHEN** a kind setter is queued, receives a proven pre-start refusal or has an uncertain outcome after submission
- **THEN** only unsent work and proven pre-start refusals are eligible for automatic dispatch retry
- **AND** ambiguous or already-submitted writes require authoritative reconciliation rather than automatic write replay

### Requirement: Slow Crew project listing feedback
Crew Projects SHALL allow up to 60 seconds for each dispatched project-list command. While a read is pending, Settings SHALL retain its existing loading feedback and same-context last-confirmed rows, without a premature error or new controls. Successful replies SHALL replace rows only in their current context. Real failures and elapsed deadlines SHALL retain the existing retry message and last-known rows.

#### Scenario: Cold listing takes twenty seconds
- **WHEN** a valid Crew project listing takes about 20 seconds on the selected machine
- **THEN** the existing pending state remains beyond 15 seconds without a read error
- **AND** the successful response displays its authoritative project list without requiring repeated refreshes

#### Scenario: Warm refresh takes twenty seconds
- **WHEN** a previously loaded Projects list is refreshed and its replacement takes about 20 seconds
- **THEN** confirmed rows remain visible with existing loading feedback until the response arrives
- **AND** the successful response replaces those rows coherently without an intermediate empty or error list

#### Scenario: Deadline or genuine refusal
- **WHEN** the project-list command reaches its 60-second execution limit or returns a genuine failure
- **THEN** the existing short retry error appears with last-confirmed rows retained
- **AND** no kind is inferred and no read or write is automatically replayed because of a timeout

#### Scenario: Context retired during a slow read
- **WHEN** the machine changes, Settings closes, the plugin is disabled or a newer refresh replaces a pending read
- **THEN** its late response cannot publish into the new context
- **AND** no controls or write authority are derived from the obsolete response

### Requirement: Usage resets reconcile pinned quotas
After a successful explicit quota reset and its authoritative usage read, the Usage dialog and pinned sidebar summary SHALL display the updated quotas for the captured machine and account without Refresh all. Pins and inspected accounts SHALL remain unchanged. Success SHALL add no messages, controls or options. Failed or obsolete responses SHALL NOT fabricate refilled values or overwrite another target.

#### Scenario: Successful local or remote reset
- **WHEN** a Claude or Codex quota reset succeeds on the selected local or remote machine and the subsequent usage read returns updated values
- **THEN** an already-mounted summary for that machine displays the updated pinned quotas without a manual refresh, reopening the dialog or waiting for the periodic refresh
- **AND** the dialog displays the same authoritative values with its existing silent success treatment

#### Scenario: Other accounts and machines
- **WHEN** several accounts have pinned quotas or the person changes the dialog machine or account while a reset is pending
- **THEN** the reset and subsequent result remain bound to the originally captured machine and account
- **AND** another machine's cache, unrelated account quotas, pins and inspected account selection are not rewritten by the reset reconciliation

#### Scenario: Failed read or obsolete completion
- **WHEN** a reset is refused, its follow-up usage read fails, or its enable or request generation becomes obsolete
- **THEN** the app preserves its existing failure and last-known-value handling without inventing a successful refill
- **AND** obsolete completions cannot replace a newer target's quota values or start disabled follow-up collection

### Requirement: Routine Git refresh completes without interrupted-render fallback
Routine same-context refreshes in ordinary and coordinator Git SHALL preserve the displayed list until a coherent replacement is available and SHALL NOT trigger the host's interrupted-render fallback. Genuine unexpected render failures SHALL retain existing diagnostics; suppressing the banner, increasing the host deadline or replacing rows with placeholders SHALL NOT constitute a fix.

#### Scenario: Repeated background refresh of a loaded list
- **WHEN** manual, local-context, webhook, verification or checks updates repeatedly refresh a shown same-context list
- **THEN** loaded rows, pins, folds, pagination and scroll remain stable until authoritative changes publish in place, without a blank frame, replacement Loading or interrupted-render banner
- **AND** existing row geometry, measured render budgets, reveal limits and stale-reply rejection remain intact

#### Scenario: Actual render failure remains diagnosable
- **WHEN** an unexpected row exception or native render abort occurs outside the corrected routine-refresh path
- **THEN** existing component diagnostics, fixed-height row fallback where applicable and bounded once-only recovery remain available without claiming an unobserved cause

### Requirement: Sidebar source selection respects the header pin
Files and Git source-selection requirements SHALL use the sidebar's held source while its header pin is pressed, and the current native selection otherwise. This scope SHALL cover directory, machine, agent association and ordinary or coordinator Git mode. Navigation SHALL NOT replace held content; existing refresh, plugin lifecycle, identity and action-safety checks SHALL remain authoritative.

#### Scenario: Different repositories and machines
- **WHEN** a sidebar held for A remains shown while the person selects B with another directory, repository or machine
- **THEN** Files retains A's directory and machine, and Git retains A's repository and agent association or coordinator scope
- **AND** selection alone does not reset the held list, pagination, folds or scroll or initiate source reads for B

#### Scenario: Coordinator source remains selected for the panel
- **WHEN** a verified coordinator's Git overview is held and a worker or unrelated space is selected
- **THEN** the sidebar stays in that coordinator's task-repository mode rather than switching to the selected space's folder mode
- **AND** current same-home verification still gates inventory reads and worker actions; the pin grants no fresh authority

#### Scenario: Plugin availability masks the view
- **WHEN** a held view is disabled or both sidebar plugins are disabled
- **THEN** existing enabled-view fallback or sidebar hiding applies without erasing the held source or preferred view
- **AND** re-enabling restores the held choice unless the person explicitly chose another enabled view

#### Scenario: Refresh and late replies
- **WHEN** manual or existing automatic refresh runs while pinned, or a reply arrives after unpinning or recapturing a different source
- **THEN** refresh updates only the held source under existing lifecycle rules, and obsolete replies cannot populate a newer effective context
- **AND** hidden or disabled plugins start no new work and the pin persists no file tree, PR inventory, callbacks or credentials

### Requirement: Global Git repository disclosure control
Ordinary and coordinator Git SHALL show one three-dots options button at the right end of Open/Closed, replacing the bulk-disclosure icon. Its popup SHALL reuse the Agents/Spaces options-menu styling and offer the next Collapse all or Expand all action. Activation SHALL apply that default once and reset all individual exceptions, including hidden repositories. Coordinators and selected agents SHALL also offer the two PR scope choices; no robot toggle or extra messages SHALL appear.

#### Scenario: Collapse globally and visit another agent
- **WHEN** the default is expanded and the person chooses Collapse all in Git's options menu, then selects another agent or space
- **THEN** every repository section without a subsequent individual exception is collapsed, including a previously unseen repository
- **AND** reopening the menu offers Expand all without changing disclosure merely by opening it
- **AND** the selected agent's pinned PR remains visible and live above its collapsed section, and a lone pin still has no empty header
- **AND** collapsed repositories start no panel list or sibling PR refreshes

#### Scenario: Expand globally across both views and tabs
- **WHEN** the default is collapsed and the person chooses Expand all in Git's options menu
- **THEN** every eligible section uses expanded disclosure in ordinary and coordinator Git and both Open/Closed tabs
- **AND** newly expanded repositories in the shown context immediately resume normal eligible refresh, subject to existing request, machine, authority and cooldown guards
- **AND** sections encountered later follow the expanded default, subject to existing reveal limits and pagination rather than automatic mounting or fetching of every PR or hidden context

#### Scenario: Individual exception and next bulk action
- **WHEN** the global default is collapsed and the person opens one repository by its chevron
- **THEN** only that canonical repository opens and immediately resumes normal eligible refresh, and the menu still offers Expand all as its next action
- **AND** other repositories remain collapsed and quiet; returning to that repository restores the exception in either Git view
- **AND** the next bulk action expands all and clears every individual exception, including exceptions outside the current view
- **AND** the symmetric behavior applies to closing one repository under the expanded default

#### Scenario: Disclosure changes presentation only
- **WHEN** a bulk or individual fold changes
- **THEN** collapsing stops new group PR work and expanding admits normal refresh without changing the selected tab, repository order, agent selection, trailing icon axis or alignment
- **AND** existing pending-read and safety-selection guards reject obsolete work, including collapse followed by expansion before a response returns, without cancelling unrelated reads
- **AND** cold Loading represents admitted work only; headerless actionable failures, enrollment, remaining-row counts and pin behavior otherwise retain their existing policies

#### Scenario: One choice survives repaint and refresh
- **WHEN** one pointer or keyboard menu activation changes the bulk state and the panel rerenders or a pending or manual refresh completes
- **THEN** the state changes once and remains chosen until another explicit bulk or individual action
- **AND** duplicate or retired callbacks do not reverse it, a new menu choice can apply the opposite state once, and a pre-fix regression demonstrates the corrected sequence

#### Scenario: Standard options menu lifecycle
- **WHEN** the menu opens in ordinary Git or a coordinator context
- **THEN** it uses the same three-dots glyph, menu surface, icon/label rows, check marks, hover and dismissal treatment as Agents/Spaces options
- **AND** coordinator Git and a selected agent's Git additionally offer Current scope and All scopes under Show pull requests for, with exactly one active check mark and each existing scope icon retained; ordinary Git without a selected agent has disclosure only
- **AND** opening or dismissing performs no read or preference write; stale callbacks after source, tab, pin or enable changes cannot apply to a replacement context
- **AND** bulk actions remain unavailable during cold bootstrap, while Escape or outside dismissal changes nothing

### Requirement: Durable client-local Git disclosure choice
The global disclosure default and canonical repository exceptions SHALL survive panel recreation, agent/space changes, Git disable/re-enable and app restart on the same client. Without saved new-format state, existing saved folded repositories SHALL become collapsed exceptions to an expanded default. The first bulk action SHALL replace that legacy choice. This presentation state SHALL NOT be exported as portable preferences or written to native/Core or Crew documents.

#### Scenario: Upgrade preserves individual folds
- **WHEN** the client has a valid legacy saved folded-repository set and no new-format disclosure state
- **THEN** those repositories stay collapsed and other repositories default expanded until an individual or bulk action changes them
- **AND** after the first bulk action, a restart cannot reintroduce the legacy folds over the new global default

#### Scenario: Restart and disabled panel
- **WHEN** the person chooses a global default, creates one individual exception, then restarts the app or disables and re-enables Git
- **THEN** the saved default, corresponding menu action and individual exception are restored before eligible repository sections paint
- **AND** restoring disclosure grants no PR-cache, worker-navigation or read authority and causes no new hidden-panel work

#### Scenario: Missing or invalid saved data
- **WHEN** saved disclosure data is missing, malformed or of an unsupported version
- **THEN** Git remains renderable using expanded disclosure and valid legacy folds when available, without a new message or overwriting unsupported-version data merely by rendering

### Requirement: Space-mode Agents groups follow Spaces order
The Agents menu's Space mode SHALL follow displayed Spaces order, local machine first then remote machines in Spaces order, including connected children. No role SHALL promote a group. Equal names on different machines SHALL remain separate; same-machine groups spanning spaces SHALL use the earliest represented row. Pinned agents SHALL retain their leading section. Priority mode SHALL remain unchanged.

#### Scenario: Interleaved agent groups and machines
- **WHEN** agents arrive in a different order from Spaces, with coordinators on multiple machines
- **THEN** their Space-mode groups follow the Spaces machine blocks and row order, not agent arrival or coordinator-first promotion
- **AND** equal names across machines remain independent groups with their own counts and folds

#### Scenario: Native reorder and attached children
- **WHEN** a native space or connected sibling changes position
- **THEN** Space-mode groups follow the updated full Spaces projection, with attached children under their coordinator even if folded in Spaces
- **AND** group order changes no space, terminal, tab or fleet identity and starts no discovery work

#### Scenario: Shared group or unavailable space
- **WHEN** one same-machine group represents several spaces or its native space is temporarily unavailable
- **THEN** a shared group uses its earliest represented Spaces position, while unavailable groups remain in stable order at their machine's tail
- **AND** existing same-machine grouping, fold identities, counts and full navigation membership remain intact

#### Scenario: Pinned rows and Priority mode
- **WHEN** agents are pinned or the person selects Group agents by: Priority
- **THEN** pinned agents retain their separate leading section and Priority retains its existing urgency, time and sequence ordering
- **AND** native space reorder and coordinator metadata changes do not alter Priority or start attachment presentation queries there

### Requirement: Crew owns its Spaces label visibility contribution
The enabled Crew plugin SHALL contribute its own Crew label toggle to Spaces through the generic plugin boundary. The choice SHALL default true, survive plugin disablement and affect only its Spaces tag presentation. Disabled-plugin or obsolete popup callbacks SHALL NOT change it. Opening or toggling the entry SHALL start no plugin work or external operation.

#### Scenario: Enabled-only checked menu contribution
- **WHEN** Spaces opens Show icons with Crew enabled
- **THEN** Crew contributes its existing-style toggle using its saved value or the true default, without a Crew-specific feature import
- **AND** popup sizing includes the contributed row and existing built-in entries retain their styling, order and values

#### Scenario: Disable while the menu is open
- **WHEN** Crew becomes disabled after its menu entry was built
- **THEN** a retained callback cannot change the hidden plugin's setting
- **AND** the current menu projection omits its entry and re-enabling restores the last saved choice without replaying an action

### Requirement: Machine-scoped automatic reset selection
Settings Usage SHALL offer an off-by-default Automatic reset switch revealing standard provider groups. Selection SHALL remain machine-local and bound to exact account/reset scope, with new types unchecked. Known choices SHALL remain listed regardless of availability. Each type SHALL show known availability as muted N available text in the provider summary column, omitting unknown counts. The UI SHALL reuse existing components without extra messages, buttons or options.

#### Scenario: Initial and per-machine settings
- **WHEN** the person opens Usage settings on a machine without saved automatic-reset choices
- **THEN** Automatic reset is off and no reset type is selected
- **AND** switching machines shows only the destination machine's settings

#### Scenario: Provider and account inventory
- **WHEN** Automatic reset is on and Claude or Codex reports several accounts or several credits of one type
- **THEN** Claude and Codex each have a standard collapsible group with a title, right-side selected-type summary and trailing chevron
- **AND** each account's email appears on its own top-aligned line at the group's left content edge, with its native reset checkboxes directly beneath, indented one step and left-aligned checkbox then label
- **AND** spacing between accounts is greater than spacing within an account; no account label or checkbox stack is right-aligned or vertically centred against the other
- **AND** each known reset type has one checkbox per account, not one per credit
- **AND** a newly reported model reset is unchecked even if Full reset is selected
- **AND** unknown or unavailable inventory creates no guessed reset types or authority, but cannot erase already-known choices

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
- **THEN** its existing right-side summary slot shows N selected, counting distinct checked reset types across its stable known accounts regardless of zero or unknown availability
- **AND** duplicate grants and malformed or unrecognized saved identities do not inflate that count
- **AND** the header summary adds no spending, balance, eligibility or timing information

#### Scenario: Provider without accounts
- **WHEN** Automatic reset is on but a provider has no known accounts or supported reset choices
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
- **AND** account-scoped automatic authorization, private inventory and spend receipts are not exported as portable preferences

#### Scenario: Exhausted types remain selectable
- **WHEN** a known account's last reset of a type is consumed or a successful provider read establishes no available resets
- **THEN** the account and all its known reset-type rows remain listed with their previous checked or unchecked values
- **AND** the exhausted type displays 0 available without an error, message or disabled checkbox
- **AND** saved selections survive group folding, toggle cycling, view recreation and app restart

#### Scenario: Known and unknown count text
- **WHEN** current provider facts establish one or several automatically usable credits of a known type
- **THEN** its row shows 1 available or the corresponding N available total once per type rather than per grant
- **AND** the text uses the same muted style and right-hand column as N selected without moving the header chevron
- **AND** unknown, failed or stale availability shows no count rather than a guessed zero or retained positive number

#### Scenario: Empty coverage is not hidden or spendable
- **WHEN** a known reset type has no proven automatic-reset coverage
- **THEN** its row remains visible and selectable with 0 available for automation
- **AND** neither its name nor saved selection creates coverage or permission to submit a reset

### Requirement: Current applicable automatic reset authority
An automatic reset SHALL require an explicitly selected type, an available usable reset and a successful current reading from the exact machine and account. At least one quota explicitly covered by that reset SHALL have a finite unrounded remaining percentage of 1 or less. Cached, reused, stale, failed, obsolete or ambiguously scoped readings SHALL NOT authorize a spend. Permissions and target identity SHALL be rechecked before dispatch.

#### Scenario: Exact threshold and scope
- **WHEN** a selected model reset is available and its corresponding quota reads 1% or 0% remaining
- **THEN** one automatic reset is eligible for that model and account
- **AND** 1.01% remaining, an unrelated depleted quota or an unticked reset type is not eligible regardless of percentage display mode or rounding

#### Scenario: Retained or borrowed reading
- **WHEN** a quota is displayed from a last-success snapshot, another machine's reused account report, a failed collection or a previous app generation
- **THEN** it authorizes no automatic reset even if it displays 1% or less

#### Scenario: Changed target or incomplete applicability
- **WHEN** the machine disconnects, the account identity changes, authorization is removed, or reset-to-quota applicability cannot be established before submission
- **THEN** no automatic reset is submitted for that target and no alternative account or reset type is substituted

### Requirement: At-most-once automatic spending per depletion
Herdr SHALL serialize account reset claims and reserve each automatic depletion before submission. Duplicate triggers, overlapping types, reloads and uncertain responses SHALL NOT spend twice for one depletion. Failed or unknown spends SHALL NOT be automatically retried. New automatic spending SHALL require fresh authoritative recovery above 1% followed by later depletion, or a proven new natural quota period.

#### Scenario: Duplicate triggers and overlapping types
- **WHEN** duplicate views or windows observe the same depleted account with multiple selected reset types or several eligible credits
- **THEN** at most one appropriate reset is submitted for the depletion, with no full-reset and model-reset cascade
- **AND** a manual claim in flight or awaiting authoritative reconciliation prevents a racing automatic claim

#### Scenario: Uncertain submission and restart
- **WHEN** a reset request times out, fails, returns an uncertain response, or the app restarts after reserving the depletion
- **THEN** no second automatic submission is made for the same unresolved depletion, including a different credit or type
- **AND** failure, cached recovery, toggle cycling or receipt expiry alone cannot rearm spending

#### Scenario: Confirmed later depletion
- **WHEN** fresh successful readings establish recovery above 1% followed by a later depletion, or establish a genuinely new applicable quota period
- **THEN** a selected usable reset can be considered again with new current evidence
- **AND** a still-low post-reset read cannot consume the next reset

### Requirement: App-bound automatic reset execution
The trigger SHALL run in the open active Herdr desktop for its selected machine, independent of sidebar summary visibility or an open Usage dialog. Claims SHALL execute on the captured local or connected remote machine through the existing reset action. Closing Herdr SHALL stop automatic checks and claims without installing a daemon. Hidden machines SHALL NOT be scanned for automatic spending.

#### Scenario: Summary hidden and dialog closed
- **WHEN** the app is open and active with Automatic reset and Check usage enabled for its selected machine but no pinned summary or Usage dialog
- **THEN** existing quota-refresh cadence still supplies fresh readings to the trigger for that machine
- **AND** the trigger does not add high-frequency provider polling

#### Scenario: Closed app or suspended checks
- **WHEN** Herdr is closed, inactive or asleep, or the selected remote machine is disconnected
- **THEN** no new automatic spend starts
- **AND** returning to active use requires fresh target-machine evidence rather than replaying remembered low values
- **AND** a request already submitted before closure can still finish but is not automatically replayed

### Requirement: Visible authoritative automatic reset completion
A confirmed automatic reset SHALL use one existing-style success notification identifying its target. After any manual or automatic reset, one successful authoritative follow-up SHALL update every Usage consumer for that account, without manual Refresh or invented refilled values. Manual success SHALL remain silent. Obsolete completions SHALL NOT publish another target's values or start disabled follow-ups.

#### Scenario: Successful automatic reset
- **WHEN** an automatic Claude or Codex reset is confirmed for a captured machine and account
- **THEN** one success toast identifies that automatic spend without adding a Settings or dialog message, button or option
- **AND** a successful follow-up read updates that account's dialog quotas, reset inventory, Settings availability and existing pinned sidebar immediately, preserving pins, inspected account and unrelated reports

#### Scenario: Follow-up failure
- **WHEN** a confirmed reset's follow-up read fails or becomes obsolete
- **THEN** the app does not invent refilled quotas or retry spending
- **AND** existing failure and last-known-value treatment remains, current availability is unknown and any notification asserts only the confirmed spend rather than successful quota refresh

#### Scenario: Reset while dialog is closed
- **WHEN** either a manual or automatic reset completes its authoritative follow-up while a Usage dialog is absent or closed
- **THEN** opening the dialog afterwards shows the same fresh account quotas as the footer and matching fresh Settings availability without pressing Refresh
- **AND** no pre-reset cached account snapshot is restored by opening the dialog

#### Scenario: Reset while dialog is open
- **WHEN** either a manual or automatic reset completes its authoritative follow-up with the same account shown in an open dialog
- **THEN** that dialog, footer and Settings availability update from the same successful reading without reopening or pressing Refresh
- **AND** there are no separate consumer reads or optimistic full-quota values

#### Scenario: Known account copies and delayed pre-reset reads
- **WHEN** a reset account also has an older cached display on another machine or a pre-reset reading arrives after the successful follow-up
- **THEN** no Usage consumer regresses to that account's older pre-reset facts
- **AND** display reconciliation preserves unrelated reports and never grants another machine authority to spend from borrowed facts

### Requirement: Collapsed Git repositories admit no group refresh
After cold bootstrap, ordinary and coordinator Git SHALL use canonical saved disclosure to gate panel repository PR reads, independently of section visibility or tab filter. Collapsed groups SHALL start no list, pagination, count-only, targeted sibling, check, checklist or stage/label refresh. Last-known per-tab group counts SHALL remain until expansion. Only the resolved selected-agent pin SHALL retain its independent PR refresh.

#### Scenario: All refresh triggers while collapsed
- **WHEN** an initialized collapsed repository receives manual Refresh, webhook, reconnect, show, local-context, new task-link, safety or retry demand
- **THEN** no group list or per-PR request starts for that repository, including follow-up details and access diagnosis
- **AND** unrelated expanded repositories retain their normal bounded reads and ordinary/coordinator views use the same disclosure choice

#### Scenario: Filter-hidden repository and both tabs
- **WHEN** an initialized repository is collapsed but hidden by current Open/Closed eligibility, pagination or reveal limits
- **THEN** it remains quiet by canonical identity rather than relying on a mounted header or visible row
- **AND** switching tabs or revealing more does not bypass its saved collapse policy

#### Scenario: Collapse during a read
- **WHEN** group metadata or detail work is already in flight when the repository collapses
- **THEN** the dispatched request may finish but starts no group follow-up reads or publication into the frozen group presentation
- **AND** later expansion starts or joins only currently eligible work, and an older pre-collapse reply cannot count as the expansion refresh

#### Scenario: Saved collapsed startup
- **WHEN** Git starts or is recreated with saved collapsed defaults or exceptions and no compatible initialized content
- **THEN** saved disclosure is remembered but does not prevent bounded initial discovery and first reads from establishing real sections and counts
- **AND** bulk disclosure stays disabled during first Loading, then the saved folds apply to the coherent initialized presentation
- **AND** deliberately quiet groups after bootstrap do not hold expanded siblings behind Loading or prevent their publication

#### Scenario: Mixed folded and expanded mutable updates
- **WHEN** one initialized repository is collapsed and another expanded, and timers, repository events or manual Refresh observe changed checklists, checks, stages, membership or PR state in the expanded repository
- **THEN** the expanded section updates normally without waiting for the collapsed repository, which starts no group reads
- **AND** new or merged PRs and last-known counts publish coherently for the expanded section
- **AND** expanding the quiet section promptly requests its own eligible bounded refresh

### Requirement: Selected Git pin remains live while groups are quiet
The ordinary selected-agent PR pin SHALL retain existing targeted mutable-fact refresh and safety cadence when its repository is collapsed, without refreshing the group list or sibling PRs. Its checks, checklist, stage and state SHALL update from existing PR reads. The pin SHALL remain isolated to the effective held or selected agent and coordinator mode SHALL gain no permanent pin.

#### Scenario: Collapse all with a pin
- **WHEN** all repositories are collapsed and an ordinary selected-agent PR is resolved
- **THEN** only that PR is eligible for panel PR refresh, including an older linked PR outside the loaded page
- **AND** sibling PRs and last-known group header counts remain quiet even when the pin's state changes
- **AND** its existing final-row cache, event, rate refusal and safety policies remain in force rather than adding a polling loop

#### Scenario: No pin or agent replacement
- **WHEN** the effective agent has no linked PR, resolves a different PR, or the source is held by the header pin
- **THEN** no-PR contexts start no collapsed group PR reads, replacement targets only the newly resolved pin, and held context never borrows another selection's PR
- **AND** pin selection does not require downloading a collapsed list solely to discover a branch match; known cached branch matches remain usable

### Requirement: Collapse preserves independent integration freshness
Repository collapse SHALL quiet panel-derived PR facts and totals only. Independent update attention, native/Crew agent state, enrollment/setup checks and Core-side CI/conflict/merge automation SHALL retain their existing sources and lifecycle. Collapse SHALL NOT disable automation, close the shared relay or silently pause an outside-panel consumer of panel-read facts.

#### Scenario: Update attention and automation while all groups are collapsed
- **WHEN** a fixed-repository update event or independently configured Core monitor event arrives with every Git section collapsed
- **THEN** update attention and permitted automation continue from their independent evidence without a group panel PR read
- **AND** hidden panel labels/stages, checks, checklists and totals remain last-known until expansion, except for the selected-agent PR pin

### Requirement: Stable same-repository Git navigation
Agent navigation within an already shown qualified repository SHALL retain the last coherent list while destination association resolves. Retention SHALL NOT depend on click animation admission or grant action authority. Existing pin placement, motion, layout, controls, text and settings SHALL remain unchanged.

#### Scenario: Same-folder unknown footer
- **WHEN** a pointer or keyboard navigation changes the selected agent in the same machine and folder while its footer read, or a targeted read of an older destination pull request, is pending
- **THEN** the previously committed and painted list stays visible with the pin that was last painted, without cold Loading or an error-only replacement
- **AND** the resolved destination is published in one final pin/list layout, a failure keeps the list with existing actionable feedback, and authoritative absence releases to the final unpinned list

#### Scenario: Same-repository worktree and failed refresh
- **WHEN** navigation targets another worktree whose folder is canonically mapped to that qualified repository, or a replacement read fails or is refused
- **THEN** the repository list is restored from bounded presentation memory, or kept, until an authoritative replacement is available
- **AND** while the destination agent's association in a new folder is still unknown, the existing calm Loading hold applies
- **AND** existing actionable feedback and diagnostics remain without granting stale reads or agent actions

#### Scenario: Incompatible or unknown destination
- **WHEN** the destination machine, repository, effective credential route or enable generation is different or cannot be safely established
- **THEN** incompatible rows cannot populate that destination
- **AND** existing cold loading and authority checks apply without guessing identity from names, branches or task labels

### Requirement: One Git discovery lookup per folder
Git SHALL use the shared execution admission unchanged and SHALL NOT add another admission queue. Repository discovery SHALL perform at most one config and canonical lookup per machine, normalized folder, routing fingerprint and generation, for every agent target kind.

#### Scenario: Many due agents in one repository
- **WHEN** twenty or forty agents in the same machine and folder, with or without Crew pull request labels, are due for repository discovery
- **THEN** one config and one canonical lookup are dispatched for that folder
- **AND** each agent's association still requires fresh current authority before it is published

### Requirement: Selection-first Git reads under shared admission
A due discovery sweep SHALL hold at most two discovery reads in the shared execution admission per Git consumer at once. The selected agent's association read SHALL be submitted before any discovery sweep started by the same navigation. Refused, failed, timed-out or obsolete reads SHALL NOT replace the last coherent same-repository list.

#### Scenario: Navigation during a large sweep
- **WHEN** the person clicks a stage control to select another agent of the shown repository while discovery is due for many distinct worktrees
- **THEN** the selected agent's footer read waits behind at most two Git discovery reads in the shared admission, plus demand from other mods
- **AND** the shown list stays visible until that read resolves or fails

#### Scenario: Host execution saturation
- **WHEN** the host refuses a queued Git read before process start because its execution slots are occupied
- **THEN** the shared admission retries it silently and the last coherent same-repository list, paging and scroll remain
- **AND** a timeout, failed transport or unknown submitted action cannot become automatic write or focus replay

#### Scenario: Revoked waiting work
- **WHEN** a discovery target waiting in Git's wave list or a queued read becomes obsolete because selection, provider identity, folding or enable generation changed
- **THEN** it is dropped without dispatch and without taking a shared admission ticket
- **AND** a held read that completes afterwards cannot publish or start follow-ups

### Requirement: Preserved UI during architectural extraction
Internal UI extraction SHALL preserve existing geometry, colours, text, icons, controls, hover, focus, keyboard and pointer interaction, animations, settings and saved values. Visible differences between surfaces SHALL remain explicit variants unless separately approved. Native watchdog and genuine failure diagnostics SHALL remain intact.

#### Scenario: Shared component has different callers
- **WHEN** two panels share an extracted header, row, feedback, tooltip or scrolling primitive but previously use different presentation or interaction policies
- **THEN** each retains its original policy and appearance without silently adopting the other's default
- **AND** no new, removed or renamed control, message or option is introduced by the extraction

#### Scenario: Performance acceptance and failure transparency
- **WHEN** ordinary and coordinator Git are exercised at 100 and 130 percent with rich rows and growing agent populations
- **THEN** complete construction, mounted counts and interruptions are reported separately from paint latency and measured against the unchanged watchdog and explicit render budget
- **AND** passing existing geometry and interaction suites cannot substitute for full-controller native evidence or justify suppressing a genuine failure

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
Git SHALL omit raw stderr, request IDs and arbitrary exception text from feedback. Sign-in, missing CLI and access/not-found failures SHALL show immediate plain notices. Coordinator rate limits and no-progress expiry SHALL use existing rate and failure notices. Complete failures SHALL remain private debug evidence without credentials or successful data. Shared diagnostics SHALL stay sanitized; logging failure SHALL NOT affect recovery.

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

### Requirement: Ordinary Git entry publishes coherent repository feedback
An ordinary Git entry SHALL project qualified repository facts and existing cold/warm feedback coherently before deferred context admission. Its first unadmitted destination frame SHALL show busy, disabled Refresh rather than an idle control or incompatible content. Once admitted, existing interruptible Refresh and read recovery behavior SHALL remain intact.

#### Scenario: Folder changes before deferred work starts
- **WHEN** a shown ordinary Git panel first observes a different folder or machine before its controller context is admitted
- **THEN** its frame shows compatible display-only cached facts or the existing cold loading presentation, with busy disabled Refresh
- **AND** old requests authorize neither new-context publication nor actions, and an authoritative non-repository result hides Refresh

#### Scenario: A single ordinary mismatch render eventually completes
- **WHEN** ordinary native identity changes and entry renders once before that context has a controller publication
- **THEN** its pure catching-up projection records one coalesced turn request without admitting reads or mutating the repository owner during construction
- **AND** the turn yields, follows current native identity and completes required reads/publication without another render; repeated mismatch frames do not duplicate the queued turn

#### Scenario: Admitted Refresh replaces stale work
- **WHEN** a warm admitted repository is loading, folded sections coexist with expanded sections, or an earlier native read is abandoned
- **THEN** existing fresh manual replacement, bootstrap-before-saved-folds, expanded-section progress, single-flight and recovery behavior remain available
- **AND** manual supersession does not erase compatible warm publications or strand another tab's context-qualified actionable retry

### Requirement: Git selection and repository inventory have independent lifetimes
Selected-agent association SHALL be qualified independently of repository inventory. Changing terminal, held selection or same-address runtime/session identity SHALL NOT reset compatible repository pages, counts or cursors. Earlier footer replies and deadlines SHALL NOT resolve a replacement selection, and cached association hints SHALL NOT rewrite measured repository branch facts.

#### Scenario: A terminal is replaced at the same address
- **WHEN** the terminal retains its address/folder but its runtime/session or owning PR identity changes
- **THEN** earlier association replies and targeted-read leases cannot resolve that replacement
- **AND** compatible inventory retains its independent lifetime while selection follows existing label/footer, explicit-tab and shown-tab-first branch precedence

#### Scenario: Association remains unresolved in an already painted folder
- **WHEN** same-folder navigation waits for its destination footer and then an older linked PR
- **THEN** the actual previously painted rows and exact pin, including a no-pin source, remain coherent until scoped replacement or authoritative absence is available
- **AND** a speculative destination fallback does not replace the accepted layout or authorize extra group reads

#### Scenario: An attempted pin layout never paints
- **WHEN** a different pin is built but its containing frame is discarded before native layout, and another association becomes unresolved
- **THEN** retention uses the last accepted native layout rather than the discarded pin
- **AND** same-height reorder and cold retirement use existing post-layout evidence without an additional measurement subtree or inventory

### Requirement: Published Git values remain stable and non-authoritative
Published repository and selection values SHALL remain unchanged through later reads, selection changes and retiming; compatible replacements SHALL be coherent. Publications SHALL contain no credentials, native handles or authority-bearing callbacks. Display-only facts SHALL NOT authorize reads, focus or writes after scope, identity or generation revocation.

#### Scenario: An old publication is retained
- **WHEN** a consumer retains a publication while PR facts, counts, paging, association or relative-time values change
- **THEN** that value and its nested records remain unchanged while its replacement represents a coherent revision
- **AND** existing bounded session retention and geometry lifetimes remain intact without persistent PR inventory

#### Scenario: Passive provider identity is captured
- **WHEN** entry captures cached/provider display identity using a native input snapshot
- **THEN** capture starts no work, persists no state, records no verification witness and does not promote a stored token into authority
- **AND** live read/action APIs reject display-only contributions and caller-provided prepared-native authority overrides

#### Scenario: A frame aborts before identity changes
- **WHEN** construction is interrupted without JavaScript cleanup and folder, machine, terminal or plugin generation subsequently changes
- **THEN** deferred read guards and actions resolve current identity rather than borrowing the interrupted frame
- **AND** existing native failure diagnostics and bounded recovery remain intact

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
For a shown eligible repository context, Git's header Refresh SHALL remain available through transient failures, retry waits and active reads, revealed by the same hover/focus treatment as adjacent tools. It SHALL be usable except during its short manual feedback window. Activation SHALL demand a real fresh read through existing shared admission, with at most one latest replacement for busy demand, rather than merely repainting stale cached content.

#### Scenario: Refresh during outage
- **WHEN** the shown ordinary or coordinator list retains rows and a retry notice and the person reveals the header tools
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

### Requirement: Zero-availability automatic resets remain dormant
A selected reset type with zero known availability SHALL remain selected and SHALL NOT cause a reset submission or new informational message. A later successful current target-machine reading that establishes eligible available resets SHALL resume normal automatic evaluation without requiring the person to reselect that type. All existing scope, depletion, freshness and at-most-once admission requirements SHALL still apply.

#### Scenario: Zero credits and later replenishment
- **WHEN** a selected type has zero available resets while a covered quota is depleted
- **THEN** no reset attempt is made and consent remains unchanged
- **AND** a later authoritative positive availability read can trigger that same selection when all existing automatic-reset guards permit it

#### Scenario: Inventory memory is not action evidence
- **WHEN** a known type is retained from earlier inventory or saved consent while current availability is unknown
- **THEN** the row remains listed without count text
- **AND** retained inventory and selection alone cannot authorize an automatic reset

### Requirement: Git Refresh shares header-tool reveal
Ordinary and coordinator Git SHALL reveal Refresh with adjacent header tools on hover or applicable keyboard focus, with matching colour, spacing, targets and trailing alignment. Hidden pointer targets SHALL be inert. Background work SHALL NOT rotate or busy-disable a revealed Refresh; manual activation SHALL retain the shared 600ms feedback. Existing root/non-repository availability SHALL remain.

#### Scenario: Hover idle background and manual refresh
- **WHEN** the pointer enters or leaves either Git header during idle or background reads
- **THEN** Refresh reveals or hides like adjacent tools, retaining Pin, Refresh, Close order, a 24px target and the matching 12px Refresh glyph
- **AND** it has no new hover tooltip, uses the existing reveal animation and keeps its axis at 100% and 130% zoom
- **AND** an accepted manual activation rotates and briefly disables only its shared feedback control without delaying results or losing keyboard access

### Requirement: Coordinator repository-wide pull request scope
A coordinator's All scope SHALL list repository-wide PRs regardless of author or Crew task, using canonical repositories from its fresh verified home's task/worker PR links before tab filtering. It SHALL NOT scan unrelated registered projects or other homes/machines. Open SHALL include Draft and Closed SHALL include Merged without task-history expiry. Reads SHALL retain existing machine, credential, visibility, disclosure and backoff guards.

#### Scenario: Unrelated PR in a represented repository
- **WHEN** a verified coordinator selects All pull requests and a represented repository contains linked and unrelated PRs
- **THEN** both are eligible in their corresponding tabs, deduplicated by canonical repository and number, without a permanent coordinator pin
- **AND** a PR in a repository represented only by the other tab's task links is still eligible
- **AND** a task without a valid canonical PR link establishes no repository, and other homes or idle registered-only projects are not searched

#### Scenario: Bounded selected-tab pages
- **WHEN** All is first admitted or a repository's next page is requested
- **THEN** the selected tab starts with ten PRs per repository and adds ten using that repository's cursor on demand, without downloading previous pages again or reading the hidden tab
- **AND** complete repository totals come with existing page reads, tabs remain label-only, failed pages preserve rows/cursors and no label-only or extra count request is added
- **AND** fold/bootstrap policy, three-repository concurrency, mounted reveal limits, warm refresh retention and shared read admission remain bounded as in existing Git

#### Scenario: Scope and authority change during work
- **WHEN** scope, owner/home, machine, source hold, repository eligibility or plugin generation changes while a read or menu is pending
- **THEN** obsolete callbacks and replies cannot populate the replacement scope, start follow-up reads or navigate a replacement worker
- **AND** a displayed unrelated PR gains no worker authority or automation scope; only independently fresh verified same-home task targets can navigate
- **AND** an initialized folded repository starts no group read on refresh or scope switching; cold bootstrap remains bounded and hidden or disabled panels start no new work

### Requirement: Durable coordinator pull request scope choice
Git SHALL default to Current scope, preserving the verified coordinator-home task inventory rather than an author filter. The Current or All scopes choice SHALL be one client-local setting shared by coordinator and selected-agent views, persisting across visits, panel recreation, restart and disable/re-enable. Only the choice SHALL persist, not PR facts, cursors, credentials, inventory or fresh authority; it SHALL NOT enter portable exports.

#### Scenario: Checkable scope selection and restart
- **WHEN** a coordinator chooses All scopes, revisits Git, restarts or disables and re-enables the plugin
- **THEN** the corresponding checkable menu row is selected on return and fresh verified scope is required before reads
- **AND** returning to Current scope restores the existing eligible task view, history policy and scoped counts without rewriting Crew data
- **AND** existing saved tasks and all values retain their meaning under the new captions without preference migration

#### Scenario: One choice across coordinator and agent views
- **WHEN** the person chooses Current scope or All scopes while a coordinator is selected and then selects an agent, or the reverse
- **THEN** the newly shown view opens with the same choice checked and applies it without another menu action
- **AND** a choice made in another Git panel instance of the same client is picked up on its next render without a restart

#### Scenario: Absent invalid or ordinary context
- **WHEN** scope memory is absent, invalid or unsupported, or the source is a plain shell with no agent
- **THEN** coordinators and selected agents default safely to Current scope without overwriting unsupported data just by rendering, and plain-shell Git has no scope rows
- **AND** a held verified coordinator remains the effective source even if native selection moves to an ordinary space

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

### Requirement: Consistent sidebar options placement and dismissal
Spaces, Agents and Git options SHALL share menu row height, icon column, section-heading style and check column. Menus SHALL open below their three-dots trigger, right-aligned, remain inside the window and flip above when needed. The same trigger SHALL toggle its menu without dismissal followed by immediate reopening. Outside click, Escape and choosing a row SHALL close it, returning focus to its trigger without changing selection.

#### Scenario: Pointer opens and closes each menu
- **WHEN** the person clicks the Spaces, Agents or Git three-dots trigger
- **THEN** its menu opens below the visible trigger with the right edges aligned
- **AND** clicking that same trigger again closes it once and leaves it closed through repaint
- **AND** opening and dismissing performs no feature read or preference write

#### Scenario: Window edges and keyboard dismissal
- **WHEN** a menu opens near the window's bottom or side edge, or the person dismisses it with Escape or an outside click
- **THEN** its surface remains reachable inside the window, flipping above when necessary
- **AND** dismissal returns focus to the trigger without applying a row action
- **AND** keyboard opening, row navigation and selection remain usable

#### Scenario: Shared rows and choices
- **WHEN** a person chooses a current enabled row in any of the three menus
- **THEN** it applies its existing action once, closes the menu and restores trigger focus
- **AND** disabled or obsolete callbacks do nothing, and all three menus use matching row, icon, heading and check geometry
- **AND** Spaces retains its built-in and enabled-plugin icon toggles without extra messages or controls

#### Scenario: Checked rows and trigger background
- **WHEN** a sidebar options menu is open with the pointer outside its rows, without intentional keyboard row navigation
- **THEN** checked choices show only their trailing checkmarks, while its open trigger may retain its hover fill
- **AND** closing the menu with focus restored and the pointer elsewhere clears the trigger fill without disabling keyboard opening

### Requirement: Durable Agents bulk group disclosure
Agents SHALL offer Collapse all or Expand all as the first menu row above Group agents by when groups exist. It SHALL use Git's disclosure icon, wording and availability treatment. A bulk choice SHALL apply its captured desired default once and clear group exceptions; individual group toggles SHALL remain independent afterward. Disclosure SHALL survive refresh and recreation on this client without changing agent order, grouping, pins or navigation.

#### Scenario: Bulk choice and individual exception
- **WHEN** Agents has groups in Priority or Space mode and the person chooses Collapse all
- **THEN** all agent groups collapse and reopening the menu offers Expand all
- **AND** reopening or repainting never applies another bulk change
- **AND** an individual group can reopen alone; the next Expand all clears exceptions and expands every group
- **AND** groups encountered later follow the chosen default, including Pinned when present, without changing sub-agent disclosure

#### Scenario: Availability and empty pane
- **WHEN** Agents has no groups to fold or no established actionable group presentation
- **THEN** an empty pane offers no bulk row and an unavailable bulk row cannot activate through pointer or keyboard
- **AND** Group agents by retains Priority and Space with exactly one checked choice

#### Scenario: Refresh and older stored snapshots
- **WHEN** a bulk or individual fold is saved and refresh, a new frame or pane recreation observes an older saved snapshot
- **THEN** the newer chosen default and exceptions remain in force instead of flipping back
- **AND** genuinely newer cross-view saves, including a return to a previous value, reconcile normally
- **AND** refused persistence retains the current in-memory choice without a new message or rewriting unrelated settings

### Requirement: Symmetric Settings disclosure row insets
Settings expandable rows SHALL share the Plugins disclosure presentation with balanced hover-fill bounds and the shared trailing-control column. Usage Automatic reset provider rows SHALL align to surrounding Settings content, and their fill SHALL stop before the scrollbar. Geometry corrections SHALL NOT change wording, counts, independent folding, consent, keyboard operation or reset behavior.

#### Scenario: Usage provider header hover
- **WHEN** the person hovers collapsed or expanded Claude or Codex under Automatic reset at 100% or 130% zoom
- **THEN** the fill has balanced bounds, the label keeps its shared Settings content inset, the trailing chevron follows the Plugins right-column rule, and no part extends beneath the scrollbar
- **AND** the row remains aligned with the column used by the setting toggles above it

#### Scenario: Plugins reference and other Settings consumers
- **WHEN** Requirements, Projects, Settings or another shared Settings disclosure row is hovered
- **THEN** it retains the same symmetric shared content/fill insets within its containing card or page, with structural page/card compensation for the shared trailing-control boundary
- **AND** text, tools, summary values and existing expansion actions remain unchanged

### Requirement: Shared Settings trailing-control boundary
Every Settings page SHALL use the Plugins reference right-column rule through shared row/control composition. Switches, segmented controls, dropdowns and buttons SHALL end on one inset right edge, with trailing chevrons inside that column rather than flush with the divider. Plugins card/section alignment SHALL remain intact without double insets. Divider extents, wording and control behavior SHALL remain unchanged.

#### Scenario: Usage switches and segmented choice
- **WHEN** Usage displays Check usage, Summary in sidebar, Automatic Claude account, Automatic reset and Percentages beside its Claude and Codex disclosure rows
- **THEN** switches and Used/Remaining end on the same inset right edge following Plugins > VS Code Remote, with Claude and Codex chevrons inside that right column
- **AND** the divider lines still span the original content width and provider folding, counts and consent remain unchanged

#### Scenario: Universal page coverage
- **WHEN** Look, Machines, Core, Spaces, Profiles, Terminals, Usage, Plugins, Alerts, Updates or Privacy displays a trailing row control
- **THEN** the shared row/control composition applies the same boundary rule for its page or nested-card context without per-page spacing patches
- **AND** controls retain their existing sizes, available widths, enabled states and pointer and keyboard behavior

#### Scenario: Plugins reference grid remains intact
- **WHEN** Plugins renders its enable switch and expanded or collapsed Requirements, Projects and Settings sections
- **THEN** its plugin switch, nested row switches and Reuse/New segmented control retain one right edge with section chevrons inside the same column
- **AND** section body actions and summaries retain PR 158's grid, while Add, Remove and section chevrons keep their shared column without an extra nested inset

#### Scenario: Zoom and narrow dialog
- **WHEN** Settings is displayed at 100% or 130% zoom or a supported narrow dialog width
- **THEN** shared logical spacing scales consistently and labels can yield width without overlapping trailing controls or pushing them beneath the scrollbar

### Requirement: Stable sidebar Loading text anchor
Shared sidebar loading rows SHALL align the leading status dot's left edge to the first replacement header or filename text anchor. Loading SHALL follow with Plugins Checking's 7px dot, 4px gap, working colour, pulse and vertical centring. Label baseline, row height and text size SHALL match the replacement row. No trailing dot or gutter hanging SHALL remain. Read admission, loading lifecycle and warm-content retention SHALL remain unchanged.

#### Scenario: Loading replaced by repository header
- **WHEN** a cold Git read finishes and its Loading row is replaced by the first repository header
- **THEN** the dot's former left edge equals the header text's left edge and the Loading label keeps the header's baseline, line-box height and row height
- **AND** before completion the label follows the leading dot with a 4px gap, without a trailing dot or gutter hanging

#### Scenario: Shared consumer parity
- **WHEN** Files or another shared sidebar consumer replaces its loading row with content
- **THEN** the dot's left edge uses the first filename or content text column and the Loading label retains first-row vertical geometry and text size
- **AND** dot diameter, gap, colour, pulse and vertical centring match Plugins Checking at 100% and 130% zoom
- **AND** Files Loading matches its real 21px filename line box rather than preserving the old 19.5px Loading box; its loaded filename geometry stays unchanged

### Requirement: Managed stage text follows assigned label colour
Managed stage text SHALL derive deterministically from the winning assigned label's valid six-digit GitHub colour, not a per-stage palette. Dark-theme text SHALL be lightness-adjusted and contrast-corrected to at least 4.5:1 against the unchanged raised chip fill before existing unavailable-target dimming. Extreme colours SHALL remain bounded. Missing or invalid colour SHALL use one neutral theme fallback without changing caption, fill or geometry.

#### Scenario: Four workflow colours and arbitrary recolour
- **WHEN** Build, Review, Approved and Ready have ochre, purple, lime and green GitHub colours, or any of those assignments is recoloured to another valid hex
- **THEN** each chip's enabled text is a deterministic readable tint of its own assigned colour, without a hard-coded stage colour table
- **AND** the same transform applies to an arbitrary recolour while the quiet dark fill, outline-free style and existing geometry remain unchanged

#### Scenario: Black white malformed and missing colours
- **WHEN** an assigned managed colour is near-black, near-white, missing or malformed
- **THEN** valid colours are clamped and contrast-corrected while invalid or missing colours use neutral theme text with the same readability safeguard
- **AND** no invalid native colour, raw-dark illegible text, new border or stage-specific fallback is produced

#### Scenario: Recolour refresh retains last-good presentation
- **WHEN** the next eligible existing label-bearing PR read succeeds after a repository label recolour
- **THEN** its caption and derived text colour update together without a release, restart or extra per-PR label request
- **AND** failed, deferred or superseded reads retain the last-good caption and colour under the existing cooldown, cache, source-machine and warm-retention rules
- **AND** collapsed or session-final cached groups retain their existing read eligibility; no new colour polling is introduced and check-only reads do not refresh labels

### Requirement: Canonical Git repository display casing
Git SHALL display repository names with canonical casing from existing GitHub repo or PR responses, falling back to remote-URL casing before those facts are available. Open/Closed group headers, tooltips, held-source labels and other repository text SHALL share that display name. Case-insensitive grouping, caches, pins and read routing SHALL retain normalized identities. Display casing SHALL NOT trigger extra requests.

#### Scenario: Mixed casing names one repository
- **WHEN** remote URLs or task links use different casing for one repository and existing GitHub facts report its canonical name
- **THEN** Git shows one repository group with that canonical casing in both Open and Closed, ordinary and coordinator views
- **AND** case-only changes do not split caches, pins or groups or add reads

#### Scenario: Display before canonical facts
- **WHEN** a repository has a remote or PR URL but no canonical GitHub name yet
- **THEN** displayed repository text retains the URL's casing, and a later existing response replaces it with canonical casing without changing its internal identity

### Requirement: Disabled plugin card status
Every disabled plugin card SHALL show a Disabled label through the existing shared status-badge presentation and right-column alignment. The label SHALL be derived from plugin enablement, not prerequisite results, and SHALL appear even when requirements are unchecked or absent. Showing it SHALL NOT initiate checks, clear preferences or misrepresent retained requirement facts as enabled readiness.

#### Scenario: Disabled Browser with unchecked requirements
- **WHEN** a plugin such as Crew is off and its Requirements section has no known status
- **THEN** its card shows Disabled in the shared trailing status column rather than only an unexplained Check action
- **AND** enabling removes Disabled and restores normal requirement status behavior

#### Scenario: Every plugin and Settings scale
- **WHEN** any plugin is disabled, including one without prerequisites, at 100%, 125%, 130% or 150% host scale
- **THEN** the same shared card renderer supplies Disabled using existing badge styling without shifting switches, section actions or chevrons from the established Settings right-column grid
- **AND** unrelated saved plugin settings and requirement results remain unchanged by the display label

### Requirement: Quiet shared sidebar enrollment action
Ordinary and coordinator Git enrollment footers SHALL show the Spaces machine-row plus glyph and text **Add this repo**, without an info icon, permanent background card or separate Settings link. Their row SHALL share Usage's footer hover background, height, radius and insets at 100% and 130% zoom. The entire row SHALL be keyboard and pointer accessible. Setup and read notices SHALL retain their separate feedback treatment.

#### Scenario: Idle and hovered sidebar footers
- **WHEN** an unenrolled repository footer and expanded-sidebar Usage summary are displayed at 100% or 130% zoom
- **THEN** both have no permanent row background and use the same hover background, radius, row height and horizontal insets
- **AND** Git shows the shared plus glyph followed by Add this repo, with a chevron only for its working coordinator choice menu
- **AND** Usage retains its quota content, tooltip, activation and compact-sidebar behavior

#### Scenario: Ordinary full-row activation
- **WHEN** a confirmed unenrolled ordinary repository is shown and the user clicks any part of its add row or focuses it with Tab and presses Enter or Space
- **THEN** Settings opens on Plugins → Git with Repositories expanded and its Add picker filtered to that captured canonical repository
- **AND** no repository-choice chevron is shown in ordinary Git and no webhook or settings mutation occurs merely from opening Settings

#### Scenario: Ordinary stale callback
- **WHEN** Git is hidden or disabled, the source repository changes, or enrollment/configuration invalidates a previously rendered ordinary add row
- **THEN** its retained callback cannot open Settings for a replacement repository
- **AND** the current eligible context must render a new action before navigation

#### Scenario: Feedback and other panels stay independent
- **WHEN** setup or read notices are shown, or Files has no applicable footer action
- **THEN** their existing feedback, scrolling and space reclamation remain unchanged
- **AND** no enrollment footer is added to Files

### Requirement: Shared requirement installation feedback
Every plugin requirement Install action SHALL keep its button label Install, disabled while its operation and settling check are active. Its right-hand status slot SHALL show the standard blue working bulb and Installing using the same shared presentation as Checking, without an ellipsis in the button. This SHALL NOT change transient-form feedback, action authority or machine isolation.

#### Scenario: Install pending or settling
- **WHEN** a plugin requirement Install operation or its settling check is in progress
- **THEN** the button still reads Install and is disabled, while the normal status slot displays the shared working bulb with Installing rather than Missing, Failed or a second button spinner
- **AND** repeated activation cannot dispatch a duplicate install

#### Scenario: Shared consumer parity
- **WHEN** Crew or another plugin installs a requirement through the common requirement action path
- **THEN** the same shared Install presentation applies without plugin-specific rendering or copied status components
- **AND** existing Checking geometry, colour and pulse are reused without changing Save or other transient-form labels

#### Scenario: Completion and context changes
- **WHEN** installation finishes, fails or becomes obsolete because the selected machine, plugin enablement or view changes
- **THEN** only current captured results restore the ordinary requirement status and action availability
- **AND** an obsolete operation cannot change the replacement machine's status or authorize another install

### Requirement: Coherent label facts across PR placements
Git SHALL project the same latest accepted assigned-label facts for one machine/repository/PR in list and pinned placements, including coordinator-to-worker transitions. Placement, selected agent and owner metadata SHALL NOT infer a stage. Older responses SHALL NOT restore superseded assignments. Existing read eligibility, qualified identities and last-good retention SHALL remain authoritative; no additional label polling SHALL be introduced.

#### Scenario: Label present in list and pin
- **WHEN** an accepted label-bearing read assigns Build, Review, Approved or Ready to a PR and that PR is projected in list or pinned placement
- **THEN** both placements use the same managed stage and assigned colour under the existing alias, precedence and round-caption rules
- **AND** changing placement does not itself invent, remove or change the stage

#### Scenario: Label absent with a live agent
- **WHEN** the latest accepted label-bearing facts contain no managed label, including for an agent-linked PR
- **THEN** list and pinned placements show neither a stage chip nor robot icon or blank target
- **AND** ordinary labels and existing non-icon guarded navigation remain available as applicable

#### Scenario: New targeted facts supersede an older list
- **WHEN** a current targeted PR read returns newer assigned-label facts than a retained list or coordinator snapshot for the same qualified PR
- **THEN** the next eligible list and pinned publication use the accepted assignment together
- **AND** a later completion of an older read cannot restore the previous label or colour

#### Scenario: Authoritative removal and narrow reads
- **WHEN** an accepted label-bearing read removes the last managed label and a narrow check/state read also completes
- **THEN** both list and pin remove the stage without rendering a fallback robot
- **AND** a narrow read without label authority neither invents an absence nor restores a superseded assignment

#### Scenario: Uncertain or unrelated context
- **WHEN** a label read fails inconclusively, or a different machine/repository or disable-generation becomes current
- **THEN** compatible last-good facts remain for uncertainty and unrelated identities do not borrow label facts or agent authority
- **AND** frozen motion presentations remain inert and settlement uses the latest accepted facts for the destination

### Requirement: Non-icon related-agent PR navigation
Eligible Open/Draft PRs with a verified live related agent SHALL offer a text-only Open related agent action in the existing PR context menu, without a fallback row icon or invisible title target. Activation SHALL revalidate the captured source and machine-qualified target before immediate focus. Ordinary row activation and existing Open/Copy actions SHALL retain their PR behavior.

#### Scenario: Unlabelled linked PR
- **WHEN** an Open/Draft PR has no managed label and has a verified live related agent
- **THEN** its row has no chip or robot, and its PR menu offers Open related agent
- **AND** choosing that action uses the existing guarded jump path rather than opening GitHub or inferring Build

#### Scenario: Obsolete or absent target
- **WHEN** the captured agent ends, disconnects, changes PR or scope, or no live eligible target exists
- **THEN** the menu cannot focus a stale or substituted terminal
- **AND** no replacement icon or hidden former robot target appears

### Requirement: Shared panel header tool ordering
Files and Git SHALL compose panel tools through one shared ordered helper: Pin, Refresh, Close. Refresh SHALL be adjacent to Close and use the shared two-arrow glyph. Pane reload glyphs SHALL remain unchanged.

#### Scenario: Consistent panel tools
- **WHEN** a panel header is revealed at 100% or 130% zoom
- **THEN** Files and Git show Pin, Refresh, Close on the same shared axis with existing size, gap and hover chrome

### Requirement: Pinned Usage retains last-known numeric values
The Usage sidebar SHALL retain each pinned quota's last known finite percentage until a matching numeric replacement arrives, including during pending, stale, timed-out, failed, unavailable or empty refreshes. Only a pinned quota without a known numeric value SHALL display `---`. History SHALL be isolated by machine, account and quota window; saved display values SHALL NOT establish freshness or authorize actions.

#### Scenario: Pending refresh and successful replacement
- **WHEN** a refresh starts after a pinned quota has displayed a numeric value
- **THEN** the same number remains throughout the pending refresh, including beyond the presentation TTL or collection timeout
- **AND** a current successful matching numeric result replaces it directly without an intervening placeholder

#### Scenario: Failure or empty result
- **WHEN** a refresh fails, returns an unavailable account, omits a known account or pinned window, returns no reports, or returns no finite percentage for that window
- **THEN** each affected pin retains its previous numeric value, including zero
- **AND** independently successful numeric updates replace only their matching pins

#### Scenario: No previous numeric value
- **WHEN** a pinned quota has never supplied a finite percentage and has no valid saved display history
- **THEN** it displays `---` without borrowing another account's, window's or machine's value
- **AND** its first successful numeric result replaces the placeholder

#### Scenario: Presentation recreation and restart
- **WHEN** the sidebar is recreated or the app restarts with a valid saved private Usage cache containing matching display values
- **THEN** the sidebar shows those values immediately without waiting for collection, regardless of their age
- **AND** absent, malformed or incompatible saved history remains safely unknown without fabricating a number

#### Scenario: Scope and preference changes
- **WHEN** the selected machine, pinned account, quota window, pin order or Used/Remaining choice changes
- **THEN** each displayed number belongs to its exact pin and machine and uses the selected percentage mode
- **AND** unpinning or disabling Usage preserves existing preference and lifecycle semantics without new collection from widget leaves

#### Scenario: Compact and accessible presentation
- **WHEN** retained values are shown in the expanded sidebar or inspected through the compact sidebar's hover content or accessibility label
- **THEN** those surfaces agree on the same known percentages and preserve existing provider identity, order, navigation and layout
- **AND** no new status message, badge, control or timer is introduced

#### Scenario: Display history cannot authorize a reset
- **WHEN** a retained value is stale, failed, restored after restart, or remains visible while a reset awaits its authoritative follow-up
- **THEN** it grants no automatic-spend authority and does not invent a successful refill or reset availability
- **AND** existing dialog failure/recovery feedback, strict collection freshness, enable generations and obsolete-reply rejection remain authoritative

### Requirement: Verified empty coordinator pull request scope
A freshly verified coordinator's empty task PR inventory SHALL remain a coordinator scope even without a child, remembered display or canonical task PR link. Git SHALL show its standard selected-tab empty text without falling back to ordinary folder Git or another coordinator's list. Existing machine, owner/home, native-membership and task-verification checks SHALL remain required.

#### Scenario: Empty coordinator alongside a populated remote host
- **WHEN** this computer has a freshly verified coordinator without task PRs and pc2 has a populated coordinator
- **THEN** the local coordinator shows exactly `No open pull requests` in Open and `No closed pull requests` in Closed
- **AND** matching terminal basenames, home path strings or GitHub authors do not populate the empty local scope
- **AND** the empty scope creates no repository headers or repository/GitHub reads

#### Scenario: Local scout without a PR
- **WHEN** the local coordinator has only a scout task without a PR and pc2 has task PRs
- **THEN** the local coordinator's Current scope shows exactly `No open pull requests` in Open
- **AND** selecting the scout's worker space keeps its ordinary repository view

#### Scenario: Verified coordinator without a remaining worker
- **WHEN** a freshly verified selected coordinator has no eligible task PR links, no remaining worker and no remembered child display
- **THEN** its settled Open view shows exactly `No open pull requests`
- **AND** it does not fall back to the coordinator folder's repository PRs or another machine's task list

#### Scenario: Host switch while verification is pending
- **WHEN** the unheld panel switches from a populated pc2 coordinator to an unverified local coordinator
- **THEN** the existing cold verification feedback appears without pc2's PRs, repository headers or worker actions
- **AND** a later verified empty local inventory replaces Loading with `No open pull requests`

#### Scenario: Obsolete remote completion after an empty-source switch
- **WHEN** a pc2 PR read completes after the unheld panel switches to the verified empty local coordinator
- **THEN** that completion cannot populate the local empty scope or authorize a stale pc2 worker-focus callback

#### Scenario: Existing scope choices and explicit holds remain compatible
- **WHEN** a verified pc2 coordinator is explicitly held and native selection changes to the empty local coordinator
- **THEN** the hold remains bound to pc2 until unpinned, after which the local coordinator shows its empty task scope
- **AND** Current/All transitions retain their existing represented-repository policy and cannot seed remote rows into the local empty scope

### Requirement: Selected agent pull request scope
When a specific agent is selected and Git shows its ordinary repository, Current scope SHALL show only that agent's own pull request, resolved for its working copy and branch by the existing agent PR association. All scopes SHALL show today's repository-wide list with the agent's PR pinned. The menu, icons and stored choice SHALL be the coordinator's.

#### Scenario: Agent with its own pull request
- **WHEN** an agent whose branch has a pull request is selected and the shared choice is Current scope
- **THEN** Git shows that pull request alone in its Open or Closed tab and no other pull request of the repository
- **AND** choosing All scopes shows the repository-wide list again with the agent's pull request still pinned, without a new repository read when the list is already warm

#### Scenario: Agent without a pull request
- **WHEN** the selected agent's working copy has no associated pull request and the shared choice is Current scope
- **THEN** Git shows the existing empty-state text for the selected tab rather than another agent's or the repository's pull requests
- **AND** a pending association shows the existing agent Loading state and settles to the pull request or the empty state

#### Scenario: Scope follows the selected agent
- **WHEN** selection moves between agents, spaces or machines while the menu or a read is pending
- **THEN** Current scope always means the newly selected agent's working copy and branch, and stale menu callbacks or replies cannot apply to the replacement agent
- **AND** a plain shell with no agent keeps ordinary Git with disclosure only

### Requirement: Waiting coordinator Loading bound
A coordinator whose Git scope is still waiting for verification SHALL leave cold Loading within the existing one-minute bound, measured per machine and coordinator space rather than per provisional scope id or provider generation. Verification SHALL start a fresh bound for the verified scope.

#### Scenario: Provisional scope churn while waiting
- **WHEN** a waiting coordinator's provisional scope id or provider generation changes repeatedly within the minute, under Current or All scopes
- **THEN** Loading still ends within the bound with the existing refresh-to-retry notice instead of restarting forever
- **AND** once the scope is verified, its pull requests or empty text replace that notice without a manual refresh

### Requirement: Usage account tabs
A Usage provider card SHALL show its accounts as tabs directly under the card header, above the first quota, with one card per provider. One named account SHALL show its label in the same strip, bright and over the hairline but not underlined or interactive; with no known account name there SHALL be no strip. Choosing a tab SHALL only change the shown account and SHALL NOT switch a login. The bottom account dropdown SHALL NOT exist.

#### Scenario: Several Claude accounts
- **WHEN** Claude reports three accounts on the selected machine
- **THEN** the Claude card shows three tabs under its header with the shown account underlined and a hairline below the strip
- **AND** choosing another tab shows that account's quotas and remembers the choice for the machine without changing the Claude login
- **AND** Automatic Claude account still follows the session's account when it is on

#### Scenario: Codex or Copilot with several logins
- **WHEN** Codex or Copilot reports more than one account
- **THEN** one card for that provider shows account tabs instead of one card per account
- **AND** saved card order and quota pins keep their keys

#### Scenario: Long emails in a narrow panel
- **WHEN** account labels exceed the card width
- **THEN** each tab truncates with its full label as tooltip and the strip scrolls horizontally without wrapping or widening the card
- **AND** tabs are reachable by keyboard and selectable with Enter or Space

#### Scenario: Hidden account needs attention
- **WHEN** an account behind another tab needs a sign-in or a refresh
- **THEN** its tab shows a small quiet dot and its tooltip names the reason
- **AND** the shown tab never carries the dot, because its card already states it
- **AND** a press in the strip, including on its scrollbar, does not start a card drag

#### Scenario: Saved pins and order across the merge
- **WHEN** pins and a card order were saved while each Codex or Copilot login had its own card
- **THEN** every account's pins still show in the sidebar and the merged card takes the saved provider position

#### Scenario: One account
- **WHEN** a provider reports one named account
- **THEN** its card shows the account in the same strip slot, at the same height and spacing as several tabs, in the active tab's bright colour and weight over the full-width hairline
- **AND** the label has no accent underline and is not clickable, hoverable or a keyboard stop
- **AND** a sign-in or refresh state already shown in the card adds no dot to the only tab

#### Scenario: No known account name
- **WHEN** a provider's only account has no name or email
- **THEN** its card shows no tab strip

### Requirement: Usage refreshes globally
Usage cards SHALL NOT offer a per-provider refresh. The dialog's Refresh usage SHALL collect every enabled provider and every account, including accounts in hidden tabs. A card's Refresh required SHALL start that same global refresh. Sign-in and post-reset follow-up reads SHALL remain.

#### Scenario: Refresh usage
- **WHEN** the person activates Refresh usage with Claude, Codex and Copilot accounts present
- **THEN** the collector is asked about every provider and every account, not only shown tabs
- **AND** provider Retry-After holds are still respected

#### Scenario: Refresh required on a card
- **WHEN** a card shows Refresh required and the person activates it
- **THEN** the global refresh starts and no card has its own refresh button

### Requirement: Codex card omits credits balance
The Codex card SHALL NOT show a Credits balance, whatever its value, including from saved last-known reports. Codex reset credits and Copilot AI credits SHALL remain.

#### Scenario: Codex reports credits
- **WHEN** a Codex usage response or a saved last-known Codex report contains a credits balance
- **THEN** the Codex card shows no Credits row and the Resets row is unchanged
- **AND** Copilot's AI credits still appear

### Requirement: Usage card drag grip
When at least two Usage cards can be reordered, each card SHALL show a quiet six-dot grip in its header's trailing slot, aligned with the pin column, stronger on card hover, with a Drag to reorder tooltip. Pressing the grip or the card SHALL start the shared card drag. With one card the grip SHALL NOT show.

#### Scenario: Several cards
- **WHEN** the Usage dialog shows two or more provider cards
- **THEN** each card header ends with the grip, muted at rest and stronger on hover
- **AND** dragging from the grip reorders cards and saves the order as dragging the card does

#### Scenario: One card
- **WHEN** only one provider card is shown
- **THEN** no grip appears

### Requirement: Pull request details dialog
A left click on a Git PR row in ordinary and coordinator views, on Open and Closed tabs, SHALL open one details dialog instead of the browser. Ctrl/Cmd+click and the context menu's Open SHALL still open the browser, and the verdict chip keeps its own action. The dialog SHALL show title, number, repository, state, checks, updated time, tasks, a merge-state block and the PR URL as a browser link with copy.

#### Scenario: Plain click opens details
- **WHEN** the person clicks a PR row's title, number, checks count or task count
- **THEN** the details dialog opens for that PR and no browser starts
- **AND** the browser opens only from the dialog's link, Ctrl/Cmd+click on the row or the context menu's Open

#### Scenario: Facts appear at once and stay honest
- **WHEN** the dialog opens before its GitHub read completes
- **THEN** facts the panel already holds appear immediately and unknown facts read as unknown, never as passed or 0
- **AND** at most one details read starts for that opening, apart from bounded retries while GitHub reports an unknown merge state

#### Scenario: Live update and disappearance
- **WHEN** the panel receives a change to the open PR's head, state or checks, or the PR leaves the list
- **THEN** the dialog updates in place, or keeps its last facts with a no-longer-listed note and a working link

#### Scenario: Closing
- **WHEN** the person presses Esc, clicks outside or clicks close
- **THEN** the dialog closes and focus returns to the Git panel
- **AND** opening another PR afterwards opens a fresh dialog, so only one exists at a time

#### Scenario: Coordinator row without verified identity
- **WHEN** a coordinator row's dialog opens while the coordinator attachment is only remembered, stale or no longer lists that PR from a live task
- **THEN** the dialog shows the panel's facts and the link only, with no GitHub read, merge-state block or merge button

#### Scenario: More than 100 checks
- **WHEN** GitHub reports more check contexts than the read returned
- **THEN** the count line is marked incomplete and the block does not claim Ready or Able from the partial list

### Requirement: GitHub-faithful merge-state block
The dialog's merge-state block SHALL be driven by GitHub's merge state, mergeability, draft flag, review decision and required/optional check flags, and SHALL show GitHub's headline, detail and button state for checking, ready, able, required checks pending, required checks failing, review required, changes requested, blocked, behind, conflicts, draft, merged, closed and unavailable.

#### Scenario: Required check still pending while another failed
- **WHEN** GitHub reports the PR blocked, a required check is queued and other checks were cancelled
- **THEN** the Checks fact says Failed while the block says Some checks haven't completed yet with the count line
- **AND** the merge button is visible but disabled together with its dropdown part

#### Scenario: Optional checks failed
- **WHEN** GitHub reports the merge state UNSTABLE
- **THEN** the block says Able to merge with Some non-required checks were not successful and an active neutral merge button

#### Scenario: Everything passed
- **WHEN** GitHub reports the merge state CLEAN
- **THEN** the block says Ready to merge and the merge button is active and green

#### Scenario: Required checks failing
- **WHEN** GitHub reports the PR blocked and a required check failed with none pending
- **THEN** the block says Required checks failing, names the failing required checks and shows a disabled merge button

#### Scenario: Unavailable details
- **WHEN** the details read fails or GitHub keeps reporting an unknown merge state after the bounded retries
- **THEN** the block says Pull request details are unavailable while the panel's facts and the browser link remain

#### Scenario: Merged, closed or still checking
- **WHEN** the PR is merged or closed, or its merge state is still being read
- **THEN** no merge button is shown

### Requirement: Confirmed pull request merge
A merge from the dialog SHALL require verified identity, write permission, an active button, and a confirmation inside the dialog naming the PR, target branch, merging login and any check that did not pass. It SHALL re-read the PR, refuse if the head or mergeability changed, and merge only the head commit shown, with the repository's allowed method (squash first), never as admin bypass or auto-merge.

#### Scenario: Confirmed merge of the shown head
- **WHEN** the person confirms Squash and merge for a ready PR whose head is unchanged on the re-read
- **THEN** one merge request is sent with that head as the expected head and the block shows progress, then the merged state
- **AND** further clicks during the request send nothing

#### Scenario: Head moved before merging
- **WHEN** the re-read finds a different head or a state that no longer allows merging
- **THEN** no merge request is sent and the block shows the new state

#### Scenario: GitHub refuses
- **WHEN** GitHub rejects the merge
- **THEN** the block shows GitHub's reason and the PR stays unmerged in the dialog

#### Scenario: Merge queue or push restriction
- **WHEN** the base branch uses a merge queue, or branch rules do not let the signed-in login push to it
- **THEN** no active direct-merge button is shown and the block names the reason

#### Scenario: No permission or one method
- **WHEN** the signed-in login lacks write permission, or the repository allows a single merge method
- **THEN** the merge button is hidden, or shown without a method dropdown

#### Scenario: Fake GitHub layer in tests and previews
- **WHEN** tests, the screenshot preview or the isolated live window exercise merging
- **THEN** they use a fake GitHub layer that records the merge and never reaches GitHub

### Requirement: Copilot token periods
The Copilot Usage card SHALL show tokens for Today, Last 7 days and Last 30 days, labelled Copilot CLI and read on every collection from the collected machine's own Copilot CLI usage store, independently of the quota fetch. Periods SHALL use the viewer's local calendar days and include today. Each row SHALL show a compact value with its unit, a pin and no bar. Unknown data SHALL NOT show as zero.

#### Scenario: Readable store with one login
- **WHEN** the machine's Copilot CLI usage store is readable, its config lists exactly one github.com login matching the card's account login or id without case, and no GitHub token or other GitHub host is set in the collector's environment
- **THEN** the card shows Today, Last 7 days and Last 30 days as input plus output tokens, for example `6.1M tokens`, labelled Copilot CLI
- **AND** the hover text says that calls under an environment token or by a since logged-out login also count

#### Scenario: Quota report reused, held or failed
- **WHEN** the Copilot quota report is reused from this or another machine, held by a rate limit, rejected, expired, without a quota login, or missing
- **THEN** that run still reads the machine's own store and updates its token periods
- **AND** the token periods are kept apart from quota reports, so a reused report never carries another machine's tokens

#### Scenario: Store missing, unreadable or changed
- **WHEN** the store is absent, locked, lacks the expected table or columns, holds unparsable times, or the machine's Node has no built-in SQLite
- **THEN** the rows show that tokens are unavailable, with a reason naming the missing capability or file, and no number
- **AND** a period shows `0` only when the store was read and holds no calls in that period

#### Scenario: Calls without Copilot billing data
- **WHEN** the store holds calls without Copilot billing data, for example made with the person's own provider keys
- **THEN** those calls are left out of every total
- **AND** the hover text says how many calls were left out

#### Scenario: Ambiguous account
- **WHEN** the machine's Copilot config lists more than one login, a non-github.com host or no login, or a GitHub token or a non-github.com `COPILOT_GH_HOST` or `GH_HOST` is set in the collector's environment
- **THEN** no token number is shown under any account
- **AND** the card shows one muted line saying why the calls cannot be tied to the account

#### Scenario: Midnight rollover
- **WHEN** local midnight passes after a token period was read and no new read has succeeded yet
- **THEN** that period shows as unknown, not as the previous day's value
- **AND** the next successful read replaces it

#### Scenario: Private and unmodified store
- **WHEN** token periods are collected
- **THEN** only per-period sums leave the collector, never prompts, session identifiers, paths or request identifiers
- **AND** the store's data is never modified or copied; only SQLite's own read locks and WAL sidecar files are used

### Requirement: Pinned Copilot token periods
A pinned Copilot token period SHALL use the existing pin model and sidebar widget. It SHALL show only the Copilot icon and compact value, with no period text or percent sign. Its tooltip SHALL give the account, the period and the exact number. Token pins SHALL coexist with percentage pins, keep last-known values within their period, and leave existing saved pins unchanged.

#### Scenario: Pin a period
- **WHEN** the person pins Last 7 days on the Copilot card
- **THEN** the sidebar shows the Copilot icon with `6.1M`, in the same style and order rules as pinned percentages
- **AND** its hover row reads Copilot CLI, the account, `Last 7 days` and the exact token count with digit grouping

#### Scenario: Mixed pins in a narrow sidebar
- **WHEN** token pins and Claude or Codex percentage pins are pinned together and the sidebar is narrow
- **THEN** every pin keeps its own value and the existing compact fallback applies unchanged
- **AND** a single token pin shows only its icon and value, with no period caption and no progress bar

#### Scenario: Existing pins and retention
- **WHEN** Herdr starts with saved percentage pins, or a refresh fails after a token pin showed a value in the same period
- **THEN** saved percentage pins resolve as before
- **AND** the token pin keeps its last known value, and shows `---` only if none was ever known or its period has rolled over
