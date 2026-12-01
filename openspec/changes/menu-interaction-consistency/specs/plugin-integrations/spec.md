## ADDED Requirements

### Requirement: Symmetric Settings disclosure row insets
Settings expandable rows SHALL share the Plugins disclosure presentation with equal left/right content insets inside the hover fill. Usage Automatic reset provider rows SHALL align to the surrounding toggle-content column, and their fill SHALL stop before the scrollbar. Geometry corrections SHALL NOT change wording, counts, independent folding, consent, keyboard operation or reset behavior.

#### Scenario: Usage provider header hover
- **WHEN** the person hovers collapsed or expanded Claude or Codex under Automatic reset at 100% or 130% zoom
- **THEN** the fill has balanced left/right insets, the label and trailing chevron have the shared Plugins spacing from its edges, and no part extends beneath the scrollbar
- **AND** the row remains aligned with the column used by the setting toggles above it

#### Scenario: Plugins reference and other Settings consumers
- **WHEN** Requirements, Projects, Settings or another shared Settings disclosure row is hovered
- **THEN** it retains the same symmetric shared content/fill insets within its containing card or page
- **AND** text, tools, summary values and existing expansion actions remain unchanged

## MODIFIED Requirements

### Requirement: Shared account-style choice presentation
Enrollment and status-bar accounts SHALL share the muted 12px chevron, text-relative gap, upward popup anchor, menu shift and menu surface, bounds, rows and highlights. Accounts SHALL retain their existing pill geometry. The enrollment card SHALL match ordinary Git's height, padding, icon size, gaps and single-line vertical centres, adding only a trailing chevron without extra trigger height or padding. Account operations SHALL remain independent.

#### Scenario: Actual caller presentation parity
- **WHEN** both callers render their interactive triggers and choice menus
- **THEN** their shared choice presentation uses the same chevron glyph, 12px size, inherited muted colour and 6px text-to-chevron gap
- **AND** both use an upward popup with matching 180px minimum width, 360px maximum width, 280px maximum height, row height, insets, hover/highlight and selected-slot geometry
- **AND** the enrollment trigger is on the card's text side without replacing the existing info icon or message

#### Scenario: Compact enrollment card matches ordinary Git
- **WHEN** the ordinary repository enrollment notice and coordinator enrollment footer render with the same theme, zoom and sufficient width
- **THEN** their card height, horizontal and vertical padding, icon size and icon-to-message gap match
- **AND** the coordinator icon, text, Settings link and trailing chevron have one common vertical centre without a taller wrapper
- **AND** ordinary Git's card and the status-bar account control retain their existing appearance

#### Scenario: Native opener and dismissal
- **WHEN** the user presses the enrollment trigger with the left mouse button or dismisses its open menu
- **THEN** the opener press reaches native popup handling rather than being stopped by the trigger
- **AND** Escape and a backdrop click close the menu without opening Settings or changing enrollment

#### Scenario: Saved choice is not a permanent highlight
- **WHEN** an account menu opens by pointer or the pointer leaves a previously hovered account or enrollment row
- **THEN** there is no index-derived persistent row fill; a known current account retains only its trailing checkmark
- **AND** intentional keyboard navigation supplies a transient highlight independently of saved account selection, without a new account operation

### Requirement: Consistent sidebar options placement and dismissal
Spaces, Agents and Git options SHALL share menu row height, icon column, section-heading style and check column. Menus SHALL open below their three-dots trigger, right-aligned, remain inside the window and flip above when needed. The same trigger SHALL toggle its menu without dismissal followed by immediate reopening. Outside click, Escape and choosing a row SHALL close it, returning focus to its trigger without changing selection.

#### Scenario: Pointer opens and closes each menu
- **WHEN** the person clicks the Spaces, Agents or Git three-dots trigger
- **THEN** its menu opens below the visible trigger with the right edges aligned
- **AND** clicking that same trigger again closes it once and leaves it closed through repaint
- **AND** opening and dismissing performs no feature read or preference write

#### Scenario: Window edges and keyboard dismissal
- **WHEN** a menu opens near the window's bottom or side edge, or the person dismisses it with Escape or an outside click
- **THEN** its surface remains reachable inside the window, flipping above when necessary
- **AND** dismissal returns focus to the trigger without applying a row action
- **AND** keyboard opening, row navigation and selection remain usable

#### Scenario: Shared rows and choices
- **WHEN** a person chooses a current enabled row in any of the three menus
- **THEN** it applies its existing action once, closes the menu and restores trigger focus
- **AND** disabled or obsolete callbacks do nothing, and all three menus use matching row, icon, heading and check geometry
- **AND** Spaces retains its built-in and enabled-plugin icon toggles without extra messages or controls

#### Scenario: Checked rows and trigger background
- **WHEN** a sidebar options menu is open with the pointer outside its rows, without intentional keyboard row navigation
- **THEN** checked choices show only their trailing checkmarks, while its open trigger may retain its hover fill
- **AND** closing the menu with focus restored and the pointer elsewhere clears the trigger fill without disabling keyboard opening
