# Spec Delta

## MODIFIED Requirements

### Requirement: Consistent Git stage and verdict boxes
Git stage controls SHALL share one fixed width equal to the widest natural caption in the finite stage set plus 6px padding on each side. The set SHALL include Build, Review, Approved and Build 2–99, not GitHub verdicts or larger rounds. Width SHALL follow the current interface font/style and zoom, never available space or historical labels. Stage and verdict controls SHALL retain 18px height, centred text and their guarded interactions.

#### Scenario: Common geometry across captions
- **WHEN** ordinary or coordinator rows show Build, Build 2 through Build 99, Review or Approved at 100% or 130% zoom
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

### Requirement: Git trailing alignment with Spaces
Git SHALL use the shared header trailing column, measured from each panel's inner edge, for main-header tools, bulk disclosure, repository disclosures and stage-button right edges. Icon centres SHALL share the column and stage boxes SHALL end on it. Row highlights SHALL retain their outer gutters, leading padding and radius. Managed stages SHALL have no title reservation; live fallback robots SHALL retain their 24px targets, captured actions and row geometry.

#### Scenario: Complete panel alignment
- **WHEN** ordinary or coordinator Git panels render at 280, 320, 360, 390 or 480 logical pixels and 75%, 100%, 125%, 130%, 150% or 200% zoom
- **THEN** Close, bulk disclosure and every repository-chevron glyph have equal horizontal centre in panel-relative coordinates, and the stage button's right edge lies on that axis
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
- **THEN** the shared axis and row/header heights and line positions are preserved without an empty stage reservation
- **AND** live fallback robot hit targets remain 24px square, ghost controls remain noninteractive and existing captured actions remain guarded
- **AND** hover, selected/pinned and ghost highlights retain equal Spaces-derived left/right gutters and corner radius

#### Scenario: Text chips replace the robot
- **WHEN** otherwise identical rows show Build, Review, Approved, a fallback robot or no control
- **THEN** managed stages appear only in the bottom-right label group and titles reclaim the removed stage reservation without overlap or an additional line
- **AND** all retain the existing 74px height and three fixed line boxes
- **AND** the stage's right edge shares the trailing icon centre line; absent controls reserve nothing

### Requirement: Consistent Git list content gutters
Ordinary and coordinator Git panels SHALL align repository section highlights, notices, Loading/empty states, scroll fades and the bottom enrollment banner to the same 8px left and right outer gutters as PR row highlights. Inner padding SHALL remain separate from those outer gutters. Header chrome and the Open/Closed strip SHALL use the shared trailing-column contract without changing those gutters.

#### Scenario: Panel feedback and footer
- **WHEN** either Git view shows repository sections, read notices, Loading or empty feedback, scroll fades or an enrollment banner
- **THEN** each uses the same left and right outer content-column edges as row highlights, including ordinary and coordinator enrollment banners
- **AND** existing feedback semantics, enrollment actions, pagination, scrolling and vertical geometry remain unchanged
- **AND** changing the shared trailing-column inset moves trailing header/list controls without moving the outer highlights or feedback column
