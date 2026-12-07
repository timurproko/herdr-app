## MODIFIED Requirements

### Requirement: Disabled plugin card status
Every disabled plugin card SHALL show a Disabled label through the existing shared status-badge presentation and right-column alignment. The label SHALL be derived from plugin enablement, not prerequisite results, and SHALL appear even when requirements are unchecked or absent. Showing it SHALL NOT initiate checks, clear preferences or misrepresent retained requirement facts as enabled readiness.

#### Scenario: Disabled Browser with unchecked requirements
- **WHEN** a plugin such as Trello is off and its Requirements section has no known status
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

### Requirement: Shared panel header tool ordering
Files and Git SHALL compose panel tools through one shared ordered helper: Pin, Refresh, Close. Refresh SHALL be adjacent to Close and use the shared two-arrow glyph. Pane reload glyphs SHALL remain unchanged.

#### Scenario: Consistent panel tools
- **WHEN** a panel header is revealed at 100% or 130% zoom
- **THEN** Files and Git show Pin, Refresh, Close on the same shared axis with existing size, gap and hover chrome
