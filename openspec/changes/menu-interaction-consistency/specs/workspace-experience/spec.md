## ADDED Requirements

### Requirement: Distinct checked and transient menu states
Customization-owned menu choices SHALL show a trailing checkmark for a known selected value, not a persistent row fill. Row fill SHALL indicate only current pointer hover or deliberate keyboard navigation, with matching treatment within each menu. Pointer movement SHALL release obsolete keyboard highlighting. Unaffected menu families SHALL retain their pre-152 appearance except for explicitly requested state and geometry corrections.

#### Scenario: Selected row with pointer elsewhere
- **WHEN** a panel, shell, account, machine, plugin or other choice menu is opened by pointer with a known selected item and the pointer is outside its rows
- **THEN** only the selected item's trailing checkmark identifies the saved choice, with no row background
- **AND** opening an action-only menu invents no checked item

#### Scenario: Pointer and keyboard highlights
- **WHEN** the person hovers a row or navigates rows with the keyboard
- **THEN** that transient target receives the menu's existing clearly visible highlight and all other rows remain unfilled unless independently hovered
- **AND** moving the pointer to another row retires the obsolete keyboard highlight rather than leaving a second latched row
- **AND** the checked item remains checked without changing any saved value until activation

#### Scenario: Shell identity is ambiguous
- **WHEN** an Open tab shell menu cannot uniquely establish which offered terminal corresponds to the captured shell
- **THEN** it shows no fabricated chosen checkmark or default first-row background
- **AND** existing captured-machine new-tab actions remain available under their existing guards

#### Scenario: Trigger focus after dismissal
- **WHEN** a menu trigger keeps keyboard focus after its menu closes and the pointer is elsewhere
- **THEN** its background returns to rest rather than remaining filled because it is focused
- **AND** pointer hover or an open menu may fill the trigger without removing accessible keyboard focus

### Requirement: Reachable toggling menu triggers
Every customization-owned click-triggered menu SHALL open beside its trigger without covering it, below by default or above when space requires. Clicking the same trigger again SHALL close the menu once without reopening. Outside click and Escape SHALL close without activating an item. Title, plus, pill and field triggers SHALL share this behavior while retaining their existing actions and captured scope.

#### Scenario: Title and plus triggers remain clickable
- **WHEN** the person clicks a Files or Git panel title, a terminal title or the new-tab plus button
- **THEN** its menu opens outside the trigger bounds with that trigger still visible and clickable
- **AND** clicking the same trigger again closes it and it stays closed through subsequent repaint

#### Scenario: Account and field triggers near an edge
- **WHEN** an account, machine, plugin or other choice trigger opens near a window edge
- **THEN** its popup stays inside the viewport above or below without covering the trigger
- **AND** same-trigger click, outside click and Escape all close it without selecting a value or performing a feature action

### Requirement: Independent inline menu action feedback
Inline role-action buttons SHALL have their own visible pointer-hover and matching keyboard-focus treatment, distinguishable from their enclosing row highlight. The action SHALL be reachable and retained during keyboard navigation. The shared action's existing launch, enabled-state and event-isolation behavior SHALL remain unchanged.

#### Scenario: Start Crew within a highlighted profile
- **WHEN** a profile row exposes Start Crew and the pointer moves from elsewhere on the row onto that button
- **THEN** the button changes visibly against the row's highlight using the existing app button/menu palette
- **AND** moving off the button restores its resting appearance without changing the enclosing row action

#### Scenario: Keyboard reaches the inline action
- **WHEN** keyboard navigation reaches Start Crew in the new-tab menu or the shared Start-page presentation
- **THEN** the button remains visible and receives the same distinguishable treatment as pointer hover
- **AND** activating it invokes its existing role action once without also activating the ordinary profile row

### Requirement: Balanced bounded menu geometry
Plain action and choice menus SHALL have equal top and bottom padding and content-sized widths bounded to the available viewport. Popup sizing SHALL include borders, insets, section labels, separators and visible rows so the last item is not clipped. Searchable, checkbox and colour pickers SHALL retain their functional content geometry and balanced list insets rather than becoming plain action menus.

#### Scenario: Panel Show menu bottom edge
- **WHEN** the Files and Git choices appear in the panel Show menu at 100% or 130% zoom
- **THEN** the final row has the same standard outer padding below it as the first content has above it, without touching or crossing the rounded surface edge
- **AND** the menu remains content-sized and all visible choices fit within its declared popup height

#### Scenario: Long menu and functional picker
- **WHEN** a menu has long labels, many choices, search chrome or a footer
- **THEN** it remains viewport-bounded with readable or scrollable content, balanced list padding and reachable final items
- **AND** unchanged headings, separators, icons and search/selection controls preserve their baseline geometry except for documented corrections

### Requirement: Matched sidebar heading top spacing
The expanded Agents heading SHALL have the same title-to-section-top inset as Spaces, measured from its own divider or top boundary. The three-dots trigger SHALL stay vertically centred with its title. Grouping, folding, trailing columns, compact-mode behavior and native selection SHALL remain unchanged.

#### Scenario: Whole sidebar at supported zoom
- **WHEN** Spaces and Agents are both shown at 100% or 130% zoom
- **THEN** their section headings have matching top spacing and vertically aligned title/three-dots centres
- **AND** removing surplus Agents padding does not change agent membership, row heights or group disclosure behavior
