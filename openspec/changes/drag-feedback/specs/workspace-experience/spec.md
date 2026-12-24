## ADDED Requirements

### Requirement: Settings reorder grips show the drag hand
In Settings › Profiles and Terminals, each draggable row and its six-dot Drag to reorder grip SHALL show the shared drag hand cursor: the pointing hand on Windows, where GPUI has no grab hand, and the grab hand elsewhere, closed while dragging. A row that cannot be dragged, such as one confirming its removal, SHALL show no drag hand.

#### Scenario: Pointing at a grip
- **WHEN** the pointer is over a Profiles or Terminals grip or its row
- **THEN** the cursor is a hand, and over empty space beside the list it is the arrow

#### Scenario: Dragging a row
- **WHEN** the person drags a terminal or profile row from its grip over other rows
- **THEN** the hand stays until the drop or cancel

#### Scenario: Removal confirmation
- **WHEN** a profile row is asking to confirm its removal
- **THEN** neither the row nor its grip shows a drag hand
