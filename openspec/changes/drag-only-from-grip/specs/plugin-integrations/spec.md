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

## ADDED Requirements

### Requirement: Plugin card drag grip
When Settings Plugins shows at least two plugin cards, each card SHALL show the same six-dot grip in its header as a Usage card, and only that grip SHALL start the shared card drag.

#### Scenario: Reorder plugin cards
- **WHEN** a person drags a plugin card by its grip past the threshold
- **THEN** the cards reorder and the order is saved
- **AND** pressing and moving elsewhere on a card starts no drag
