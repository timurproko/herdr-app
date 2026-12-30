## MODIFIED Requirements

### Requirement: Usage card drag grip
When at least two Usage cards can be reordered, each card SHALL show a quiet six-dot grip in its header's trailing slot, aligned with the pin column, stronger on card hover, with a Drag to reorder tooltip and the shared drag hand cursor. Only the grip SHALL start the shared card drag; the rest of the card SHALL NOT. With one card the grip SHALL NOT show.

#### Scenario: Several cards
- **WHEN** the Usage dialog shows two or more provider cards
- **THEN** each card header ends with the grip, muted at rest and stronger on hover
- **AND** dragging from the grip reorders cards and saves the order
- **AND** pressing and moving elsewhere on a card starts no drag

#### Scenario: One card
- **WHEN** only one provider card is shown
- **THEN** no grip appears

#### Scenario: Hand over the grip
- **WHEN** the pointer is over a card's grip, anywhere in its control-sized box
- **THEN** the cursor is a hand: the pointing hand on Windows, where GPUI has no grab hand, and the grab hand elsewhere
- **AND** while the card is dragged the hand stays, also when the pointer leaves the grip

### Requirement: Usage account tabs reorder by drag
In a Usage card with two or more accounts, the person SHALL be able to drag an account tab left or right to a new place with the shared reorder interaction. The order SHALL be saved per machine and provider by stable account identity. A tab drag SHALL NOT move the card, and a card drag SHALL NOT move a tab. A card with one account SHALL look and behave as before.

#### Scenario: Drag a tab
- **WHEN** the person presses an account tab and moves it past the drag threshold toward another tab
- **THEN** the dragged tab dims and the shared drop line marks the insertion point, with no chip under the pointer
- **AND** on release the tabs take the new order, the shown account stays shown and the order is saved for the machine
- **AND** Automatic Claude account stays on and no account choice is saved

#### Scenario: Click, cancel and scroll
- **WHEN** the person releases a tab without passing the threshold
- **THEN** the tab is selected as before and no order changes
- **AND** Escape, leaving the strip or a press elsewhere cancels a drag without saving, and that Escape does not close the dialog
- **AND** while dragging near an edge of an overflowing strip, the strip scrolls

#### Scenario: Tab and card drags stay apart
- **WHEN** the person drags a tab, or drags the card by its grip
- **THEN** a tab drag never starts a card drag and a card drag never reorders tabs

#### Scenario: Accounts come and go
- **WHEN** a new account appears, or a saved account is temporarily missing or signed out
- **THEN** the new account is placed after the known ones and the missing account keeps its saved place when it returns, also after the other tabs were reordered
- **AND** a drop while a refresh replaces the accounts lands before the same tab, or saves nothing when that tab is gone
- **AND** stored values are bounded and invalid entries are ignored after restart

#### Scenario: Drop line in the gap
- **WHEN** a dragged tab's insertion point lies between two tabs
- **THEN** the line stands in the middle of the gap between them, at the same place whether the tab comes from the left or the right
- **AND** before the first tab or after the last one it stands just outside that label, fully visible and not clipped by the strip
- **AND** no tab, label or hairline moves while dragging

#### Scenario: Tooltips and cursor of draggable tabs
- **WHEN** the person points at a draggable account tab
- **THEN** it shows a tooltip only for its note or a label cut off at its maximum width, and its accessibility label is unchanged
- **AND** the pointer shows the hand, also during the drag over gaps and other tabs; on Windows it is the pointing hand
