# Spec Delta

## ADDED Requirements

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

### Requirement: Durable Agents bulk group disclosure
Agents SHALL offer Collapse all or Expand all as the first menu row above Group agents by when groups exist. It SHALL use Git's disclosure icon, wording and availability treatment. A bulk choice SHALL apply its captured desired default once and clear group exceptions; individual group toggles SHALL remain independent afterward. Disclosure SHALL survive refresh and recreation on this client without changing agent order, grouping, pins or navigation.

#### Scenario: Bulk choice and individual exception
- **WHEN** Agents has groups in Priority or Space mode and the person chooses Collapse all
- **THEN** all agent groups collapse and reopening the menu offers Expand all
- **AND** reopening or repainting never applies another bulk change
- **AND** an individual group can reopen alone; the next Expand all clears exceptions and expands every group
- **AND** groups encountered later follow the chosen default, including Pinned when present, without changing sub-agent disclosure

#### Scenario: Availability and empty pane
- **WHEN** Agents has no groups to fold or no established actionable group presentation
- **THEN** an empty pane offers no bulk row and an unavailable bulk row cannot activate through pointer or keyboard
- **AND** Group agents by retains Priority and Space with exactly one checked choice

#### Scenario: Refresh and older stored snapshots
- **WHEN** a bulk or individual fold is saved and refresh, a new frame or pane recreation observes an older saved snapshot
- **THEN** the newer chosen default and exceptions remain in force instead of flipping back
- **AND** genuinely newer cross-view saves, including a return to a previous value, reconcile normally
- **AND** refused persistence retains the current in-memory choice without a new message or rewriting unrelated settings

## MODIFIED Requirements

### Requirement: Global Git repository disclosure control
Ordinary and coordinator Git SHALL show one three-dots options button at the right end of Open/Closed, replacing the bulk-disclosure icon. Its popup SHALL reuse the Agents/Spaces options-menu styling and offer the next Collapse all or Expand all action. Activation SHALL apply that default once and reset all individual exceptions, including hidden repositories. Only coordinators SHALL additionally offer the two PR scope choices; no standalone robot toggle or extra messages SHALL appear.

#### Scenario: Collapse globally and visit another agent
- **WHEN** the default is expanded and the person chooses Collapse all in Git's options menu, then selects another agent or space
- **THEN** every repository section without a subsequent individual exception is collapsed, including a previously unseen repository
- **AND** reopening the menu offers Expand all without changing disclosure merely by opening it
- **AND** the selected agent's pinned PR remains visible and live above its collapsed section, and a lone pin still has no empty header
- **AND** collapsed repositories start no panel list or sibling PR refreshes

#### Scenario: Expand globally across both views and tabs
- **WHEN** the default is collapsed and the person chooses Expand all in Git's options menu
- **THEN** every eligible section uses expanded disclosure in ordinary and coordinator Git and both Open/Closed tabs
- **AND** newly expanded repositories in the shown context immediately resume normal eligible refresh, subject to existing request, machine, authority and cooldown guards
- **AND** sections encountered later follow the expanded default, subject to existing reveal limits and pagination rather than automatic mounting or fetching of every PR or hidden context

#### Scenario: Individual exception and next bulk action
- **WHEN** the global default is collapsed and the person opens one repository by its chevron
- **THEN** only that canonical repository opens and immediately resumes normal eligible refresh, and the menu still offers Expand all as its next action
- **AND** other repositories remain collapsed and quiet; returning to that repository restores the exception in either Git view
- **AND** the next bulk action expands all and clears every individual exception, including exceptions outside the current view
- **AND** the symmetric behavior applies to closing one repository under the expanded default

#### Scenario: Disclosure changes presentation only
- **WHEN** a bulk or individual fold changes
- **THEN** collapsing stops new group PR work and expanding admits normal refresh without changing the selected tab, repository order, agent selection, trailing icon axis or alignment
- **AND** existing pending-read and safety-selection guards reject obsolete work, including collapse followed by expansion before a response returns, without cancelling unrelated reads
- **AND** cold Loading represents admitted work only; headerless actionable failures, enrollment, remaining-row counts and pin behavior otherwise retain their existing policies

#### Scenario: One choice survives repaint and refresh
- **WHEN** one pointer or keyboard menu activation changes the bulk state and the panel rerenders or a pending or manual refresh completes
- **THEN** the state changes once and remains chosen until another explicit bulk or individual action
- **AND** duplicate or retired callbacks do not reverse it, a new menu choice can apply the opposite state once, and a pre-fix regression demonstrates the corrected sequence

#### Scenario: Standard options menu lifecycle
- **WHEN** the menu opens in ordinary Git or a coordinator context
- **THEN** it uses the same three-dots glyph, menu surface, icon/label rows, check marks, hover and dismissal treatment as Agents/Spaces options
- **AND** ordinary Git has disclosure only; coordinator Git additionally offers All scopes and Current scope under Show pull requests for, with exactly one active check mark and each existing scope icon retained
- **AND** opening or dismissing performs no read or preference write; stale callbacks after source, tab, pin or enable changes cannot apply to a replacement context
- **AND** bulk actions remain unavailable during cold bootstrap, while Escape or outside dismissal changes nothing

### Requirement: Durable coordinator pull request scope choice
Git SHALL default to Current scope, preserving today's verified coordinator-home task inventory rather than an author filter. Its All scopes choice SHALL persist like other client-local Git view state across coordinator visits, panel recreation, restart and disable/re-enable. Ordinary views SHALL ignore without erasing it. Only the choice SHALL persist, not PR facts, cursors, credentials, inventory or fresh authority; it SHALL NOT enter portable exports.

#### Scenario: Checkable scope selection and restart
- **WHEN** a coordinator chooses All scopes, revisits Git, restarts or disables and re-enables the plugin
- **THEN** the corresponding checkable menu row is selected on return and fresh verified scope is required before reads
- **AND** returning to Current scope restores the existing eligible task view, history policy and scoped counts without rewriting Crew data
- **AND** existing saved tasks and all values retain their meaning under the new captions without preference migration

#### Scenario: Absent invalid or ordinary context
- **WHEN** scope memory is absent, invalid or unsupported, or the source is an ordinary agent
- **THEN** a coordinator defaults safely to task scope without overwriting unsupported data just by rendering, and ordinary Git has no scope rows
- **AND** a held verified coordinator remains the effective source even if native selection moves to an ordinary space
