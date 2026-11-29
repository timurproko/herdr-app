# Spec Delta

## ADDED Requirements

### Requirement: Cold Git bootstrap precedes remembered folding
Shown enabled Git SHALL complete bounded initial repository discovery and first reads before remembered folding gates group work. Bulk disclosure SHALL be disabled throughout first Loading. Once authoritative sections and counts are available, saved folds SHALL apply and disclosure SHALL enable. Body Loading SHALL NOT remain without active read/verification work or a scheduled retry; terminal failures SHALL leave actionable feedback rather than idle Loading.

#### Scenario: Restart with every section saved collapsed
- **WHEN** ordinary or coordinator Git starts without session PR facts and every repository is saved collapsed
- **THEN** first discovery and normal bounded first reads run despite the saved folds, while bulk disclosure is inert for pointer and keyboard activation
- **AND** Loading is replaced atomically by eligible headers with real counts and saved collapsed bodies, or by authoritative empty/error feedback, and bulk disclosure becomes usable
- **AND** neither fake zero-count headers nor partial successful sections appear beside cold Loading

#### Scenario: Quiet or failed first read
- **WHEN** initial work is deferred, superseded, fails, or loses its task before producing authoritative content
- **THEN** the panel retains Loading only with active work or a scheduled eligible retry, otherwise exposes existing actionable recovery feedback
- **AND** hidden, disabled, offline or unverified contexts do not gain read authority from bootstrap

### Requirement: Git refresh remains usable during work
Git Refresh SHALL retain its normal contrast and pointer/keyboard action while same-context reads are busy, with existing loading pulse feedback. Busy activation SHALL request real fresh reads, superseding obsolete demand and retaining at most one latest replacement rather than accumulating duplicate flights. Existing shared execution admission, route/authority guards and quiet capacity recovery SHALL remain authoritative; other panels SHALL remain unchanged.

#### Scenario: Repeated activation during a held read
- **WHEN** the person activates Refresh repeatedly while an ordinary or coordinator read is in progress
- **THEN** at least one genuinely fresh replacement read runs for the latest demand, and obsolete results cannot overwrite that demand
- **AND** already-dispatched work may settle before the single replacement, without a per-click request queue, duplicate concurrent reads or raw execution-capacity errors
- **AND** the last-good list remains visible during warm replacement and loading feedback represents actual work

## MODIFIED Requirements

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

### Requirement: One complete-lifecycle Git loading animation
Ordinary and coordinator Git SHALL show one loading animation at a time: a cold Loading dot or a stationary full-width 1px accent line immediately below the header for warm work. The line SHALL ease from zero opacity without a full-line first frame, breathe from zero on a 2400ms ease-in-out cycle, and ease back to zero on completion. The cold dot SHALL retain its nonzero breathing minimum. Reduced motion SHALL stay static. Other panels SHALL remain unchanged.

#### Scenario: Cold ordinary and coordinator work
- **WHEN** enabled shown Git begins work without compatible previously shown content
- **THEN** cold Loading retains its 7px dot, 6px gap, blue 12px text and placement, with the shared Git breathing rhythm and no moving line or repository headers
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
- **AND** other panels' loading feedback is unchanged

### Requirement: Git trailing alignment with Spaces
Git SHALL use the shared header trailing column, measured from each panel's inner edge, for main-header tools, bulk disclosure and repository disclosures. Icon centres SHALL share the column. The stage-button-to-row-right-edge gap SHALL be half its prior value, derived locally without moving header icons. Row highlights SHALL retain their outer gutters, leading padding and radius. Managed stages SHALL have no title reservation; live fallback robots SHALL retain their 24px targets, captured actions and row geometry.

#### Scenario: Complete panel alignment
- **WHEN** ordinary or coordinator Git panels render at 280, 320, 360, 390 or 480 logical pixels and 75%, 100%, 125%, 130%, 150% or 200% zoom
- **THEN** Close, bulk disclosure and every repository-chevron glyph have equal horizontal centre in panel-relative coordinates, and the stage-button-to-row-right-edge gap is half the previous value at that zoom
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
