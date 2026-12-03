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
