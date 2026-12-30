## MODIFIED Requirements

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
- **THEN** the selected remembered coordinator shows the standard `Refreshing…` row and under-header line rather than ordinary folder Git or a restored prior-toggle PR inventory
- **AND** presentation memory contains no PR/task inventory, grants no action freshness and does not alter Crew ownership, task records or running agents

### Requirement: Stale coordinator presentation without action authority
When strict fleet action context is unavailable, the coordinator SHALL retain its shown same-home list with only the under-header glow for pending reconciliation, no body progress text and no Stale label. Cold context SHALL show `Refreshing…` below Open/Closed with that glow. Retained context SHALL NOT authorize GitHub reads or worker navigation. Fresh verification SHALL restore operation or replace invalid context. PR/task inventory SHALL NOT persist for restart.

#### Scenario: Status unavailable beyond action freshness
- **WHEN** a status read fails or times out after strict action freshness expires while the verified pair's native spaces still exist
- **THEN** the sidebar stays attached and previously shown Git rows, counts and folds remain with the breathing line while reconciliation is pending, no body Loading and no Stale label
- **AND** no new aggregate read or robot navigation uses the retained context as authorization
- **AND** Stale, the removed task heading and the generic incomplete-list notice do not appear in the header
- **AND** the line stops when work finishes or fails rather than animating solely because a retry deadline or unresolved total remains

#### Scenario: Cold restart before verification
- **WHEN** the selected coordinator is restored from durable pair identity but no task/PR facts have been verified in this runtime
- **THEN** Git shows its standard muted `Refreshing…` row and under-header glow without repository headers or counts, rather than switching to folder-based non-repository mode or showing partial sections
- **AND** only a fresh verified same-home status result can start task-linked GitHub reads

#### Scenario: Different selected space or confirmed home change
- **WHEN** the user selects another space or a completed read disproves or changes coordinator/home ownership
- **THEN** stale rows are not displayed or reused as facts for the unrelated destination
- **AND** ordinary folder Git and existing stale-generation guards remain intact

### Requirement: Selected-tab coordinator repository visibility
Coordinator Git SHALL withhold cold partial successes until first reads settle, with `Refreshing…` below Open/Closed, the under-header glow and no repository headers or counts. Warm return/refresh SHALL retain the list with the under-header line, no body Loading and in-place completion. Actionable notices SHALL appear immediately, without headers for zero-PR selected-tab sections. Eligibility SHALL precede folding; enrollment SHALL use full eligible inventory independently of section visibility.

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
- **AND** pending or unverified work uses one muted `Refreshing…` row instead of a false empty state

#### Scenario: Hidden section remains an enrollment choice
- **WHEN** a confirmed unenrolled repository has eligible PRs only in the other tab
- **THEN** the single pinned enrollment footer still includes it in canonical inventory order
- **AND** hiding its section does not enroll it, remove its fold state, or initiate or cancel reads

#### Scenario: Mixed successful repositories and a quietly deferred cold repository
- **WHEN** no compatible sections have previously been shown and admitted links include unread PRs in one repository while healthy siblings have supplied rows
- **THEN** only one muted `Refreshing…` row appears as body inventory feedback, with successful sibling headers and rows withheld until all admitted first reads settle
- **AND** queued, in-flight and quietly deferred work remain unresolved; genuine applicable failures may show their scoped notice immediately below Loading without repository headers or counts
- **AND** no error or rate-limit wording, placeholder PR, per-repository Loading flash or falsely complete global total is introduced
- **AND** the shared under-header line is the only progress animation while the row is shown

#### Scenario: Retry fills the existing section
- **WHEN** the existing cooldown expires while the panel remains shown, enabled and freshly verified, and its automatic retry succeeds
- **THEN** the complete eligible selected-tab success sections appear together when no unresolved first reads remain, without requiring a new event or manual refresh
- **AND** previously shown compatible section identities, folds, reveal depth and scroll anchors remain stable without clearing healthy last-good rows
- **AND** confirmed missing PRs, other-tab-only rows and expired history leave no empty section, while `Refreshing…` remains until unresolved work finishes

#### Scenario: Return to a previously visited coordinator
- **WHEN** the user returns to the same coordinator machine, owner, home and enable generation during the same runtime
- **THEN** the last compatible previously shown selected-tab sections, rows, counts and folds are shown immediately while current verification or membership reconciliation runs
- **AND** pending reconciliation uses only the stationary under-header breathing line, with no header bulb, body Loading or Stale label, and completion stops the line and updates the list in place
- **AND** newly loading partial success sections are withheld until first reads settle, while actionable notices appear immediately
- **AND** authoritative removals, state transitions and expiry reconcile without restoring incompatible facts or granting stale worker actions

#### Scenario: One cold repository fails while others load
- **WHEN** one admitted repository has an actionable first-read failure and other repositories have pending or deferred first reads
- **THEN** one muted `Refreshing…` row remains with the under-header glow and the failed repository's applicable scoped notice appears beneath it without any repository header or count
- **AND** successful partial sections remain withheld; when all remaining reads succeed, confirm absence or fail actionably, eligible successes and headerless failure-only notices appear and Loading disappears
- **AND** actionable failures without authoritative PR state keep internal totals uncertain rather than inventing exact totals, even after the body Loading disappears

#### Scenario: Background refresh of an already shown list
- **WHEN** the coordinator list is on screen and known PR facts refresh without new unread membership or lost verification
- **THEN** existing sections and rows remain mounted without body Loading or Stale text, and only the under-header line animates throughout pending work
- **AND** new unread membership or pending verification also uses the line only; it stops and the list updates in place when the update finishes
- **AND** new partial success sections are withheld until first reads settle, while current authoritative removals, history expiry and state transitions remain effective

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
- **THEN** previously shown compatible rows remain with only the under-header breathing line for pending work, no body Loading and no Stale text anywhere
- **AND** cold verification uses the ordinary `Refreshing…` row and under-header glow without repository headers/counts, extra Verifying header, invented PRs, skeleton values or partial success sections

#### Scenario: Off and on with slow or failed first verification
- **WHEN** a verified coordinator list is switched off and back on and the first current read is slow, interrupted or fails
- **THEN** off uses ordinary Git and clears inventory; on shows `Refreshing…` for the current candidate, never Not a git repository while verification is pending or awaiting retry
- **AND** no previous inventory returns across off/on and retained presentation grants no reads or worker navigation

#### Scenario: Negative completes before toggle without a panel render
- **WHEN** authoritative absence completes without a Git render, then attachment is switched off/on and new verification is pending or fails
- **THEN** `Refreshing…` appears without old inventory or Stale resurrection
- **AND** only current fresh verification can populate the list

#### Scenario: Changed coordinator owner with verification pending
- **WHEN** a previous owner has a positive or negative result and a different labelled owner begins verification
- **THEN** the current candidate shows `Refreshing…` rather than ordinary folder Git or the previous inventory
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
- **THEN** the cold `Refreshing…` row retains sanitized reason/time in its tooltip without a dot, Stale text or notifications
- **AND** the former warm header bulb and its tooltip are absent; bounded runtime diagnostics and the local log remain available without a replacement header tooltip
- **AND** a cold unverified coordinator candidate gains no attachment, PR inventory, GitHub-read permission or worker-navigation authority from that feedback

#### Scenario: Runtime privacy and retention
- **WHEN** diagnostics are retained across mod replacement or inspected by an agent
- **THEN** their bounded runtime facts and customization log remain readable locally and excluded from portable preferences
- **AND** recovery history does not become a durable authorization record or contain raw task, transcript or authentication data

### Requirement: One complete-lifecycle Git loading animation
Ordinary and coordinator Git SHALL use the same stationary full-width 1px accent glow between the Git header and Open/Closed for cold and warm progress. The line SHALL ease from zero opacity, breathe from zero on a 2400ms ease-in-out cycle, and ease back to zero on completion. Reduced motion SHALL stay static. The list SHALL NOT contain a loading dot or spinner.

#### Scenario: Cold ordinary and coordinator work
- **WHEN** enabled shown Git begins work without compatible previously shown content
- **THEN** the header glow accompanies a single muted `Refreshing…` row below Open/Closed, without repository headers, a spinner or a dot
- **AND** the same line continues without restarting if cold results appear while other work remains active
- **AND** actionable failures, coherent inventory publication and count uncertainty remain unchanged

#### Scenario: Warm background and manual work
- **WHEN** shown Git performs warm return, verification, manual, webhook or safety work
- **THEN** one full-width thin accent line eases in from transparent and breathes by opacity only without positional motion, stepping or a sudden full-line first frame, while the existing list remains mounted without body Loading or Stale text
- **AND** overlapping work retains the same animation lifecycle until the last pending operation finishes and Refresh stays static, at normal contrast and usable for fresh replacement reads
- **AND** routine rerenders do not restart the line at full opacity or reset its phase

#### Scenario: Idle failure cooldown and retired callbacks
- **WHEN** work completes or fails
- **THEN** the cold or warm line eases smoothly to zero before its presentation retires, without changing list geometry or asserting additional active work
- **AND** hide, disable or context retirement removes obsolete feedback immediately; obsolete work cannot retain or clear a newer context's loading feedback
- **AND** dormant cooldowns and uncertain totals do not assert active warm work; unresolved cold inventory may retain Loading only while active work or a scheduled eligible retry exists

#### Scenario: Work resumes during exit
- **WHEN** new eligible same-context work starts while the line is fading out
- **THEN** the line resumes smoothly without a full-opacity flash or a stale cleanup removing current activity

#### Scenario: Reduced motion
- **WHEN** reduced motion is requested
- **THEN** Git uses a static dim line with the same geometry and work admission conditions, without an animation loop or animated entrance or exit
- **AND** the cold row remains plain text with no substitute animation

### Requirement: Exclusive cold Git loading presentation
Ordinary and coordinator Git SHALL show one muted `Refreshing…` row at the empty-state position below Open/Closed with the shared under-header glow during cold reads. Repository headers, counts and partial successes SHALL wait for coherent publication. Actionable failures SHALL remain visible without headers during loading; failure-only sections SHALL remain headerless afterward.

#### Scenario: Ordinary identity arrives before its first page
- **WHEN** the repository identity is known but no compatible selected-tab page or published section is ready
- **THEN** the standard `Refreshing…` row and header glow represent the pending list, without a repository header or zero section count
- **AND** the header and eligible rows appear together when ready, replacing Loading; an empty result instead shows its single header-position empty text without a header

#### Scenario: Coordinator mixed pending success and failure
- **WHEN** a cold coordinator has successful sibling reads and unresolved first reads, with or without actionable repository failures
- **THEN** one `Refreshing…` row remains with the header glow, all repository headers/counts and successful partial rows are withheld, and applicable failures remain visible as scoped notices
- **AND** failures are not hidden by saved folds while their headers are withheld
- **AND** after first reads settle, eligible nonempty sections use their ordinary headers, failure-only sections remain headerless and Loading disappears

#### Scenario: Warm empty and nonempty results
- **WHEN** a compatible previously published list or authoritative empty result refreshes
- **THEN** that presentation remains without body Loading, and only the under-header line animates while work is active
- **AND** visible failures, pins, folds, paging and scroll behavior retain their existing policy except that zero-row headers remain absent

### Requirement: Header-position Git body feedback
Ordinary and coordinator Git SHALL place list-replacing empty and non-read informational text at the first repository header text's left edge and vertical position, with the same single-line row height at the current zoom. Confirmed repository absence SHALL use the standard muted body empty state. Applicable read failures and status notices SHALL use the pinned notice footer instead. Cold progress SHALL use the same muted row as the empty state.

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
- **WHEN** ordinary, selected-agent or coordinator Git waits for a first result or refreshes a warm list
- **THEN** the cold `Refreshing…` row uses the same component, colour, font size, weight, padding, baseline, height and position as `No open pull requests` at 100% and 130% zoom without a repository header
- **AND** the same stationary under-header line indicates both updates, while warm work retains the existing list or known empty state without `Refreshing…`

### Requirement: Stable sidebar Loading text anchor
Shared panel loading rows SHALL read `Refreshing…` in the same muted style and position as the panel's empty message, without a dot, spinner or extra indentation. Sidebars SHALL show the existing progress glow under their header while that row is shown, static under reduced motion. Read admission, loading lifetime and warm-content retention SHALL remain unchanged.

#### Scenario: Loading replaced by repository header
- **WHEN** a cold Git read finishes and its Loading row is replaced by the first repository header
- **THEN** the former `Refreshing…` text and the header text share their left edge, baseline, line-box height and row height
- **AND** no indicator or gap shifts the label away from the empty-state anchor

#### Scenario: Shared consumer parity
- **WHEN** Files or another shared sidebar consumer replaces its loading row with content
- **THEN** `Refreshing…` occupies the same muted empty-message position at 100% and 130% zoom without a filename prefix or indicator
- **AND** the Files sidebar uses the shared header glow during that message and retains its loaded filename geometry

#### Scenario: Headerless and separate surfaces
- **WHEN** a headerless file viewer waits for content or a Settings popup loads
- **THEN** the viewer uses the shared muted `Refreshing…` message without adding a header, dot or spinner
- **AND** Settings loading and Plugins Checking retain their own presentation
