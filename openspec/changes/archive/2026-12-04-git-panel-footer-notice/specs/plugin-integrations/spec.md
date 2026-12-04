# Spec Delta

## ADDED Requirements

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
- **AND** no enrollment footer is added to Files or an absent Bookmarks panel

## MODIFIED Requirements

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
