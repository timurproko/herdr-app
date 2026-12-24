## ADDED Requirements

### Requirement: Usage account tabs reorder by drag
In a Usage card with two or more accounts, the person SHALL be able to drag an account tab left or right to a new place with the shared reorder interaction. The order SHALL be saved per machine and provider by stable account identity. A tab drag SHALL NOT move the card, and a card drag SHALL NOT move a tab. A card with one account SHALL look and behave as before.

#### Scenario: Drag a tab
- **WHEN** the person presses an account tab and moves it past the drag threshold toward another tab
- **THEN** the shared drop line marks the insertion point and a chip with the account follows the pointer
- **AND** on release the tabs take the new order, the shown account stays shown and the order is saved for the machine

#### Scenario: Click, cancel and scroll
- **WHEN** the person releases a tab without passing the threshold
- **THEN** the tab is selected as before and no order changes
- **AND** Escape, leaving the strip or a press elsewhere cancels a drag without saving
- **AND** while dragging near an edge of an overflowing strip, the strip scrolls

#### Scenario: Tab and card drags stay apart
- **WHEN** the person drags a tab, or drags the card by its body or grip
- **THEN** a tab drag never starts a card drag and a card drag never reorders tabs

#### Scenario: Accounts come and go
- **WHEN** a new account appears, or a saved account is temporarily missing or signed out
- **THEN** the new account is placed after the known ones and the missing account keeps its saved place when it returns
- **AND** stored values are bounded and invalid entries are ignored after restart

### Requirement: Usage widget follows card and tab order
The sidebar Usage widget SHALL list pins by provider in card order, then by account in tab order, then in the card's row order, quota windows before Copilot token periods. Every widget form SHALL use this order and SHALL update at once after a card or tab drop.

#### Scenario: Several providers and accounts
- **WHEN** Claude has three accounts with pins, Codex and Copilot have pins, and the person drags Codex above Claude and the third Claude tab first
- **THEN** the widget shows Codex pins, then the third Claude account's, then the other Claude accounts' in tab order, then Copilot's
- **AND** the full, narrow, collapsed and hover forms show the same order without a refresh

#### Scenario: Several pins of one account
- **WHEN** one account has Weekly pinned before Session
- **THEN** the widget shows Session before Weekly, as the card lists them, and a Copilot token period after that account's quota windows
