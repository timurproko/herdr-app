## ADDED Requirements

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
Shared sidebar loading rows SHALL place Loading text at the same left edge and baseline, with the same row height and text size, as the first header or row replacing it. The status dot SHALL occupy a trailing column without moving text. Git ordinary/coordinator and other shared consumers SHALL follow this rule without changing read admission, loading lifecycle or warm-content retention.

#### Scenario: Loading replaced by repository header
- **WHEN** a cold Git read finishes and its Loading row is replaced by the first repository header
- **THEN** the text keeps its horizontal anchor, baseline and row height without a visible jump
- **AND** the dot sits in the trailing column before completion, not ahead of the text

#### Scenario: Shared consumer parity
- **WHEN** Files or another shared sidebar consumer replaces its loading row with content
- **THEN** its Loading text uses the same content text column and first-row vertical geometry
- **AND** the dot does not reserve leading space at 100% or 130% zoom

## MODIFIED Requirements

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
