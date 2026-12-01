## MODIFIED Requirements

### Requirement: Matched sidebar heading top spacing
The Agents section SHALL have the same section-top rhythm as Spaces, measured from the preceding divider or top boundary in the complete sidebar. Expanded titles and their three-dots triggers SHALL remain vertically centred together. Compact controls SHALL retain equivalent top breathing room. Grouping, folding, trailing columns and native selection SHALL remain unchanged.

#### Scenario: Whole sidebar at supported zoom
- **WHEN** Spaces and Agents are both shown at 100% or 130% zoom
- **THEN** their section headings have matching top spacing and vertically aligned title/three-dots centres
- **AND** correcting Agents padding does not change agent membership, row heights or group disclosure behavior

#### Scenario: Compact sidebar
- **WHEN** the sidebar is collapsed or narrowed into its compact presentation
- **THEN** the Agents options control retains the same section-top spacing rhythm rather than sitting against the divider
- **AND** no compact title or placeholder is introduced and the existing rail axis, rows and actions remain unchanged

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
