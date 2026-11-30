## MODIFIED Requirements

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

### Requirement: Global Git repository disclosure control
Ordinary and coordinator Git SHALL show one three-dots options button at the right end of Open/Closed, replacing the bulk-disclosure icon. Its popup SHALL reuse the Agents/Spaces options-menu styling and offer the next Collapse all or Expand all action. Activation SHALL apply that default once and reset all individual exceptions, including hidden repositories. Only coordinators SHALL additionally offer the two PR scope choices; no standalone robot toggle or extra messages SHALL appear.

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
- **AND** ordinary Git has disclosure only; coordinator Git additionally offers This agent's pull requests and All pull requests, with exactly one active check mark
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
Git SHALL align main-header tools, the Open/Closed options control and repository disclosures on the shared header icon-centre column measured from each panel's inner edge. Stage-to-row-right-edge gaps SHALL be halved locally without moving header icons. Highlights SHALL retain outer gutters, leading padding and radius. Managed stages SHALL reserve no title space; live fallback robots SHALL retain 24px targets, captured actions and row geometry.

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
- **AND** a fallback robot retains its 24px target centred on the same icon axis

#### Scenario: Missing agent, folded header and motion preview
- **WHEN** an agent is absent, a repository header folds or a PR is pinned, scrolled or shown as a motion-preview row
- **THEN** the shared icon axis and row/header heights and line positions are preserved without an empty stage reservation
- **AND** the reduced stage trailing gap applies consistently in every row variant, without moving fallback robot targets
- **AND** live fallback robot hit targets remain 24px square, ghost controls remain noninteractive and existing captured actions remain guarded
- **AND** hover, selected/pinned and ghost highlights retain equal Spaces-derived left/right gutters and corner radius

#### Scenario: Text chips replace the robot
- **WHEN** otherwise identical rows show Build, Review, Approved, a fallback robot or no control
- **THEN** managed stages appear only in the bottom-right label group and titles reclaim the removed stage reservation without overlap or an additional line
- **AND** all retain the existing 74px height and three fixed line boxes
- **AND** stages retain one common width fitted to the existing longest-caption set, their reduced gap does not move header icons in Git or other panels, and absent controls reserve nothing

### Requirement: Git outage retains visible manual recovery
For a shown eligible repository context, Git's header Refresh SHALL remain available through transient failures, retry waits and active reads, revealed by the same hover/focus treatment as adjacent tools. It SHALL be usable except during its short manual feedback window. Activation SHALL demand a real fresh read through existing shared admission, with at most one latest replacement for busy demand, rather than merely repainting stale cached content.

#### Scenario: Refresh during outage
- **WHEN** the shown ordinary or coordinator list retains rows and a retry notice and the person reveals the header tools
- **THEN** header Refresh is visibly present and pointer or keyboard activation outside its manual feedback window forces an eligible fresh read
- **AND** repeated busy activations do not create a per-click queue or permit obsolete publication

## ADDED Requirements

### Requirement: Git Refresh shares header-tool reveal
Ordinary and coordinator Git SHALL reveal Refresh with adjacent header tools on hover or applicable keyboard focus, with matching colour, spacing, targets and trailing alignment. Hidden pointer targets SHALL be inert. Background work SHALL NOT rotate or busy-disable a revealed Refresh; manual activation SHALL retain the shared 600ms feedback. Existing root/non-repository availability SHALL remain.

#### Scenario: Hover idle background and manual refresh
- **WHEN** the pointer enters or leaves either Git header during idle or background reads
- **THEN** Refresh reveals or hides like adjacent tools, retaining Refresh, Pin, Close order, a 24px target and the matching 12px Refresh glyph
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
Git SHALL default to This agent's pull requests, preserving today's verified coordinator-home task inventory rather than an author filter. Its All choice SHALL persist like other client-local Git view state across coordinator visits, panel recreation, restart and disable/re-enable. Ordinary views SHALL ignore without erasing it. Only the choice SHALL persist, not PR facts, cursors, credentials, inventory or fresh authority; it SHALL NOT enter portable exports.

#### Scenario: Checkable scope selection and restart
- **WHEN** a coordinator chooses All pull requests, revisits Git, restarts or disables and re-enables the plugin
- **THEN** the corresponding checkable menu row is selected on return and fresh verified scope is required before reads
- **AND** returning to This agent's pull requests restores the existing eligible task view, history policy and scoped counts without rewriting Crew data

#### Scenario: Absent invalid or ordinary context
- **WHEN** scope memory is absent, invalid or unsupported, or the source is an ordinary agent
- **THEN** a coordinator defaults safely to task scope without overwriting unsupported data just by rendering, and ordinary Git has no scope rows
- **AND** a held verified coordinator remains the effective source even if native selection moves to an ordinary space
