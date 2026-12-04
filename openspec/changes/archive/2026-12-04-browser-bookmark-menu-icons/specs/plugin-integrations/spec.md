## MODIFIED Requirements

### Requirement: Git Refresh shares header-tool reveal
Ordinary and coordinator Git SHALL reveal Refresh with adjacent header tools on hover or applicable keyboard focus, with matching colour, spacing, targets and trailing alignment. Hidden pointer targets SHALL be inert. Background work SHALL NOT rotate or busy-disable a revealed Refresh; manual activation SHALL retain the shared 600ms feedback. Existing root/non-repository availability SHALL remain.

#### Scenario: Hover idle background and manual refresh
- **WHEN** the pointer enters or leaves either Git header during idle or background reads
- **THEN** Refresh reveals or hides like adjacent tools, retaining Pin, Refresh, Close order, a 24px target and the matching 12px Refresh glyph
- **AND** it has no new hover tooltip, uses the existing reveal animation and keeps its axis at 100% and 130% zoom
- **AND** an accepted manual activation rotates and briefly disables only its shared feedback control without delaying results or losing keyboard access

## ADDED Requirements

### Requirement: Shared panel header tool ordering
Files, Git and contextual Bookmarks SHALL compose panel tools through one shared ordered helper: Pin, Refresh, Close. Refresh SHALL be adjacent to Close and use the shared two-arrow glyph. Bookmarks SHALL omit Pin because its contextual Browser identity is not a held terminal source. Pane reload glyphs SHALL remain unchanged.

#### Scenario: Consistent panel tools
- **WHEN** a panel header is revealed at 100% or 130% zoom
- **THEN** Files and Git show Pin, Refresh, Close while Bookmarks shows Refresh, Close on the same shared axis with existing size, gap and hover chrome
