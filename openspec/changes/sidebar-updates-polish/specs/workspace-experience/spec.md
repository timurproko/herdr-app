## MODIFIED Requirements

### Requirement: Matched sidebar heading top spacing
The Agents header SHALL add only enough top spacing for its three-dots hover box's clear gap below the divider to equal that box's right inset from the sidebar edge. This SHALL apply expanded and compact at supported zooms. Spaces SHALL remain unchanged. Heading and button sizes, title/button centring, row geometry, trailing columns, grouping, folding and native selection SHALL remain unchanged.

#### Scenario: Whole sidebar at supported zoom
- **WHEN** Spaces and Agents are both shown at 100% or 130% zoom
- **THEN** Agents' three-dots hover box has equal clear top and right gaps, measured outside the divider stroke
- **AND** only Agents header spacing changes; Spaces stays unchanged, the title and three-dots remain vertically centred together, and agent membership, row heights and disclosure behavior are preserved

#### Scenario: Compact sidebar
- **WHEN** the sidebar is collapsed or narrowed into its compact presentation
- **THEN** its centred Agents three-dots hover box has the same clear gap above it as on its right, without shrinking or moving the button horizontally
- **AND** no compact title or placeholder is introduced and existing rail alignment, row sizes and actions remain unchanged

### Requirement: Independent inline menu action feedback
Inline role-action buttons SHALL have distinct pointer-hover and matching keyboard-focus treatment, remain keyboard-reachable, and fit comfortably inside their enclosing rows. Their shared height, horizontal padding and text size SHALL be smaller than ordinary Settings row actions. Existing launch, enabled-state and event-isolation behavior SHALL remain unchanged.

#### Scenario: Start Crew within a highlighted profile
- **WHEN** a profile row exposes Start Crew and the pointer moves from elsewhere on the row onto that button
- **THEN** the button changes visibly against the row's highlight using the existing app button/menu palette
- **AND** moving off the button restores its resting appearance without changing the enclosing row action

#### Scenario: Keyboard reaches the inline action
- **WHEN** keyboard navigation reaches Start Crew in the new-tab menu or the shared Start-page presentation
- **THEN** the button remains visible and receives the same distinguishable treatment as pointer hover
- **AND** activating it invokes its existing role action once without also activating the ordinary profile row

#### Scenario: Shared compact inline sizing
- **WHEN** the + menu, Start page or another menu displays the shared inline role action at 100% or 130% zoom
- **THEN** the button uses the same reduced height, horizontal padding and text size, centred inside its unchanged enclosing row
- **AND** shrinking this inline action does not shrink ordinary Settings buttons or change row height, menu placement or popup dismissal
