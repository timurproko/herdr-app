## ADDED Requirements

### Requirement: Selected agent pull request scope
When a specific agent is selected and Git shows its ordinary repository, Current scope SHALL show only that agent's own pull request, resolved for its working copy and branch by the existing agent PR association. All scopes SHALL show today's repository-wide list with the agent's PR pinned. The menu, icons and stored choice SHALL be the coordinator's.

#### Scenario: Agent with its own pull request
- **WHEN** an agent whose branch has a pull request is selected and the shared choice is Current scope
- **THEN** Git shows that pull request alone in its Open or Closed tab and no other pull request of the repository
- **AND** choosing All scopes shows the repository-wide list again with the agent's pull request still pinned, without a new repository read when the list is already warm

#### Scenario: Agent without a pull request
- **WHEN** the selected agent's working copy has no associated pull request and the shared choice is Current scope
- **THEN** Git shows the existing empty-state text for the selected tab rather than another agent's or the repository's pull requests
- **AND** a pending association shows the existing agent Loading state and settles to the pull request or the empty state

#### Scenario: Scope follows the selected agent
- **WHEN** selection moves between agents, spaces or machines while the menu or a read is pending
- **THEN** Current scope always means the newly selected agent's working copy and branch, and stale menu callbacks or replies cannot apply to the replacement agent
- **AND** a plain shell with no agent keeps ordinary Git with disclosure only

### Requirement: Waiting coordinator Loading bound
A coordinator whose Git scope is still waiting for verification SHALL leave cold Loading within the existing one-minute bound, measured per machine and coordinator space rather than per provisional scope id or provider generation. Verification SHALL start a fresh bound for the verified scope.

#### Scenario: Provisional scope churn while waiting
- **WHEN** a waiting coordinator's provisional scope id or provider generation changes repeatedly within the minute, under Current or All scopes
- **THEN** Loading still ends within the bound with the existing refresh-to-retry notice instead of restarting forever
- **AND** once the scope is verified, its pull requests or empty text replace that notice without a manual refresh

## MODIFIED Requirements

### Requirement: Global Git repository disclosure control
Ordinary and coordinator Git SHALL show one three-dots options button at the right end of Open/Closed, replacing the bulk-disclosure icon. Its popup SHALL reuse the Agents/Spaces options-menu styling and offer the next Collapse all or Expand all action. Activation SHALL apply that default once and reset all individual exceptions, including hidden repositories. Coordinators and selected agents SHALL also offer the two PR scope choices; no robot toggle or extra messages SHALL appear.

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
- **AND** coordinator Git and a selected agent's Git additionally offer Current scope and All scopes under Show pull requests for, with exactly one active check mark and each existing scope icon retained; ordinary Git without a selected agent has disclosure only
- **AND** opening or dismissing performs no read or preference write; stale callbacks after source, tab, pin or enable changes cannot apply to a replacement context
- **AND** bulk actions remain unavailable during cold bootstrap, while Escape or outside dismissal changes nothing

### Requirement: Durable coordinator pull request scope choice
Git SHALL default to Current scope, preserving the verified coordinator-home task inventory rather than an author filter. The Current or All scopes choice SHALL be one client-local setting shared by coordinator and selected-agent views, persisting across visits, panel recreation, restart and disable/re-enable. Only the choice SHALL persist, not PR facts, cursors, credentials, inventory or fresh authority; it SHALL NOT enter portable exports.

#### Scenario: Checkable scope selection and restart
- **WHEN** a coordinator chooses All scopes, revisits Git, restarts or disables and re-enables the plugin
- **THEN** the corresponding checkable menu row is selected on return and fresh verified scope is required before reads
- **AND** returning to Current scope restores the existing eligible task view, history policy and scoped counts without rewriting Crew data
- **AND** existing saved tasks and all values retain their meaning under the new captions without preference migration

#### Scenario: One choice across coordinator and agent views
- **WHEN** the person chooses Current scope or All scopes while a coordinator is selected and then selects an agent, or the reverse
- **THEN** the newly shown view opens with the same choice checked and applies it without another menu action
- **AND** a choice made in another Git panel instance of the same client is picked up on its next render without a restart

#### Scenario: Absent invalid or ordinary context
- **WHEN** scope memory is absent, invalid or unsupported, or the source is a plain shell with no agent
- **THEN** coordinators and selected agents default safely to Current scope without overwriting unsupported data just by rendering, and plain-shell Git has no scope rows
- **AND** a held verified coordinator remains the effective source even if native selection moves to an ordinary space
