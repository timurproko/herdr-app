## MODIFIED Requirements

### Requirement: Four managed pull request stages
Git SHALL derive Build, Review, Approved or Ready only from assigned managed labels and documented aliases using existing reads. Without a managed label, Git SHALL show no stage chip or fallback robot. One bottom-right chip SHALL use assigned-colour-derived text and unchanged raised fill, without title reservation or tooltip. CI, review decisions and agent metadata SHALL NOT invent stage or promote Approved to Ready.

#### Scenario: Current and historical label names
- **WHEN** an ordinary or coordinator PR has a managed Build, Review, Approved or Ready label, with or without the managed robot prefix and with any letter case
- **THEN** its single bottom-right plain chip shows canonical Build, Review, Approved or Ready, retaining the published current round for Build
- **AND** Rework and Changes needed map to Build, and Under review maps to Review, including previous robot-prefixed names
- **AND** unrelated labels remain unchanged and managed aliases collapse without duplicate stage pills or tooltips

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
- **AND** the 74px row and metadata lines remain unchanged, ordinary-only label groups retain their shared trailing icon-axis edge, and label-free metadata reserves no right-hand placeholder

#### Scenario: Planning-only build owner
- **WHEN** a live ship/fix task has only planned its linked PR, including an unapproved draft plan
- **THEN** an assigned managed Build label shows first-round Build and its guarded build-owner action, while an unlabelled plan shows no stage chip or robot
- **AND** Build asserts neither implementation approval nor completion, and a task without a PR contributes no row or chip

#### Scenario: Multiple labels and unavailable agents
- **WHEN** several managed aliases coexist or the selected stage has no live connected role target
- **THEN** deterministic precedence Build before Review before Approved before Ready produces one bottom-right plain chip with no separate robot or top chip
- **AND** within the winning role the current-name assignment wins over aliases, followed by normalized-name and exact-name ordering, so colour selection is independent of API order
- **AND** stage remains in the bounded coordinator group even when unrelated labels precede it
- **AND** unavailable Build, Review, Approved and Ready remain dim and inert without a tooltip or fallback PR action

#### Scenario: Assigned Ready is not computed readiness
- **WHEN** the PR carries Ready, including when its displayed checks or separate review decision disagree
- **THEN** its managed chip reads Ready with that label's derived text colour and guarded build-owner navigation
- **AND** green checks or an approved review without that assignment never synthesize Ready
- **AND** the app does not claim to have evaluated required checks, complete delivery or permission to merge

#### Scenario: Renamed managed label
- **WHEN** a label is renamed to a documented current name or historical alias
- **THEN** its managed role still matches case-insensitively and its current assigned colour is used
- **AND** an arbitrary unrecognised rename remains an unmanaged label until the compatibility mapping is updated, without inference from source-repository ids, colour, substrings or CI

#### Scenario: Missing or invalid managed label colour
- **WHEN** an assigned managed stage label has a missing or invalid colour
- **THEN** its stage chip remains visible using neutral theme text with the existing contrast safeguard and unchanged raised fill
- **AND** the colour fallback does not authorize a chip when the managed label itself is absent

#### Scenario: Cached and held rows lose a managed label
- **WHEN** an authoritative eligible label-bearing read removes the final managed label from a cached, pinned, held or coordinator row
- **THEN** the next row projection removes its stage chip without stale stage text, accessibility, tooltip, fallback robot or empty metadata reservation
- **AND** unrelated labels, row height, source identity, guarded actions and existing refresh eligibility remain intact
- **AND** motion previews use the same label-only projection and remain noninteractive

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

## ADDED Requirements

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
