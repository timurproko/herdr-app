## ADDED Requirements

### Requirement: Coordinator with no open space
With Crew enabled and no space open, the + menu SHALL keep Coordinator and its C shortcut enabled. Either one SHALL open one space as New space does, then start Coordinator in that space through the same managed request.

#### Scenario: Row or shortcut with no space
- **WHEN** no space is open and the person chooses Coordinator or presses unmodified C in the + menu
- **THEN** one space opens on the menu's machine, following the Start page preference as New space does
- **AND** Coordinator starts in that space, and in no other, with the usual guards, choice and repair behavior

#### Scenario: Repeated request
- **WHEN** Coordinator is requested again while that request is still opening its space or starting
- **THEN** no second space or Coordinator is requested

#### Scenario: Space does not open
- **WHEN** the space request is refused, or the new space does not become ready and active in time
- **THEN** Coordinator is not started, a notice reports the failure and nothing is retried
