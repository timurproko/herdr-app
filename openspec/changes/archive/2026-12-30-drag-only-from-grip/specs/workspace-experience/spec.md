## ADDED Requirements

### Requirement: A reorder needs a held press
A shared reorder SHALL start only when the pointer moves past the drag threshold while the left button pressed on its drag source is still held. A click SHALL never leave a row, card, tab or icon dimmed or show a drop line, including when the clicked control takes the release.

#### Scenario: Click then move
- **WHEN** a person clicks a draggable item or a control and then moves the pointer without a button held
- **THEN** no drag state, floating label or drop line appears and nothing is reordered

#### Scenario: Press without movement
- **WHEN** a person presses a grip and releases it without moving past the threshold
- **THEN** no drag state appears and no order changes

#### Scenario: Release lost during a drag
- **WHEN** a drag is shown and a later pointer move reports no held left button
- **THEN** the drag is canceled without a reorder
