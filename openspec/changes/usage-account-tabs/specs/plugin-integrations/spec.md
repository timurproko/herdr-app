# Plugin integrations delta

## ADDED Requirements

### Requirement: Usage account tabs
A Usage provider card SHALL show its accounts as tabs directly under the card header, above the first quota, with one card per provider. One named account SHALL show its label in the same strip, bright and over the hairline but not underlined or interactive; with no known account name there SHALL be no strip. Choosing a tab SHALL only change the shown account and SHALL NOT switch a login. The bottom account dropdown SHALL NOT exist.

#### Scenario: Several Claude accounts
- **WHEN** Claude reports three accounts on the selected machine
- **THEN** the Claude card shows three tabs under its header with the shown account underlined and a hairline below the strip
- **AND** choosing another tab shows that account's quotas and remembers the choice for the machine without changing the Claude login
- **AND** Automatic Claude account still follows the session's account when it is on

#### Scenario: Codex or Copilot with several logins
- **WHEN** Codex or Copilot reports more than one account
- **THEN** one card for that provider shows account tabs instead of one card per account
- **AND** saved card order and quota pins keep their keys

#### Scenario: Long emails in a narrow panel
- **WHEN** account labels exceed the card width
- **THEN** each tab truncates with its full label as tooltip and the strip scrolls horizontally without wrapping or widening the card
- **AND** tabs are reachable by keyboard and selectable with Enter or Space

#### Scenario: Hidden account needs attention
- **WHEN** an account behind another tab needs a sign-in or a refresh
- **THEN** its tab shows a small quiet dot and its tooltip names the reason
- **AND** the shown tab never carries the dot, because its card already states it
- **AND** a press in the strip, including on its scrollbar, does not start a card drag

#### Scenario: Saved pins and order across the merge
- **WHEN** pins and a card order were saved while each Codex or Copilot login had its own card
- **THEN** every account's pins still show in the sidebar and the merged card takes the saved provider position

#### Scenario: One account
- **WHEN** a provider reports one named account
- **THEN** its card shows the account in the same strip slot, at the same height and spacing as several tabs, in the active tab's bright colour and weight over the full-width hairline
- **AND** the label has no accent underline and is not clickable, hoverable or a keyboard stop
- **AND** a sign-in or refresh state already shown in the card adds no dot to the only tab

#### Scenario: No known account name
- **WHEN** a provider's only account has no name or email
- **THEN** its card shows no tab strip

### Requirement: Usage refreshes globally
Usage cards SHALL NOT offer a per-provider refresh. The dialog's Refresh usage SHALL collect every enabled provider and every account, including accounts in hidden tabs. A card's Refresh required SHALL start that same global refresh. Sign-in and post-reset follow-up reads SHALL remain.

#### Scenario: Refresh usage
- **WHEN** the person activates Refresh usage with Claude, Codex and Copilot accounts present
- **THEN** the collector is asked about every provider and every account, not only shown tabs
- **AND** provider Retry-After holds are still respected

#### Scenario: Refresh required on a card
- **WHEN** a card shows Refresh required and the person activates it
- **THEN** the global refresh starts and no card has its own refresh button

### Requirement: Codex card omits credits balance
The Codex card SHALL NOT show a Credits balance, whatever its value, including from saved last-known reports. Codex reset credits and Copilot AI credits SHALL remain.

#### Scenario: Codex reports credits
- **WHEN** a Codex usage response or a saved last-known Codex report contains a credits balance
- **THEN** the Codex card shows no Credits row and the Resets row is unchanged
- **AND** Copilot's AI credits still appear

### Requirement: Usage card drag grip
When at least two Usage cards can be reordered, each card SHALL show a quiet six-dot grip in its header's trailing slot, aligned with the pin column, stronger on card hover, with a Drag to reorder tooltip. Pressing the grip or the card SHALL start the shared card drag. With one card the grip SHALL NOT show.

#### Scenario: Several cards
- **WHEN** the Usage dialog shows two or more provider cards
- **THEN** each card header ends with the grip, muted at rest and stronger on hover
- **AND** dragging from the grip reorders cards and saves the order as dragging the card does

#### Scenario: One card
- **WHEN** only one provider card is shown
- **THEN** no grip appears
