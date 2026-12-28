## MODIFIED Requirements

### Requirement: Connected space parent disclosure
Expanded connected coordinators SHALL show a far-right chevron aligned with machine headers, default expanded. Both expanded and collapsed coordinators SHALL show their connected child-space count on a fixed inner column without shifting Crew. Disclosure SHALL remain local, identity-scoped and nonportable, without changing native selection, shortcuts, paired reorder or compact membership. Only explicit disclosure actions SHALL open collapsed parent spaces, computer groups or Agents groups.

#### Scenario: Parent toggle and collapsed count
- **WHEN** the user activates the coordinator's fold control
- **THEN** all that parent's child rows toggle together without starting drag, selecting a different space or making discovery reads
- **AND** the chevron glyph axis, hit target and hover bounds match the machine header in both states
- **AND** Crew precedes count then chevron in both states, with Crew and count retaining their horizontal positions
- **AND** the count excludes the coordinator and counts connected spaces, not agents, tabs or tasks

#### Scenario: Keyboard navigation to a hidden child
- **WHEN** native keyboard or external navigation selects a child hidden by a collapsed parent
- **THEN** the parent remains collapsed and unselected, with no proxy indicator or change to the native target or shortcut mapping
- **AND** explicit folding does not itself select the parent, and disclosure controls remain separate from row selection and reorder

#### Scenario: Navigate from a collapsed coordinator to a child agent and back
- **WHEN** the person collapses a coordinator, selects its row and then selects an agent in a child project from Agents
- **THEN** the child becomes active without opening the coordinator or highlighting it in Spaces
- **AND** returning to the coordinator selects only its row and leaves its children hidden

#### Scenario: Saved folds across navigation and restart
- **WHEN** a tab, shortcut, palette action, notification click or focus change from Core targets a member of a collapsed space, computer or Agents group
- **THEN** the target receives focus and each group retains its own saved state across navigation and App restart
- **AND** activating the relevant disclosure control by pointer or keyboard, or an existing Expand all command, reveals the corresponding rows without changing focus to the parent

#### Scenario: Computer remains folded during other operations
- **WHEN** a folded computer reconnects or a rename is requested for a space hidden in that group
- **THEN** the computer remains folded and no invisible editor receives input

#### Scenario: Reorder a collapsed connected block
- **WHEN** the user drags the collapsed parent within its machine group
- **THEN** all hidden children move with the parent through acknowledged same-machine block operations
- **AND** expanding restores every child's identity and truthful number, while cancellation or changed captured membership commits no stale move

#### Scenario: Remote pair and invalid cross-machine link
- **WHEN** ready remote groups contain valid same-machine pairs or a candidate points across machines
- **THEN** valid pairs nest and fold independently inside their own machine group
- **AND** a cross-machine candidate stays independent under its own machine header without a cross-group connector, fold or move

### Requirement: Multiple connected project spaces
One coordinator SHALL support multiple validated same-machine project children through the existing contribution boundary, including legacy single-child links. Children SHALL retain native targets and shortcut numbers. Coordinator drags SHALL move the whole block in saved sibling order; child drags SHALL affect only siblings. Captured membership and acknowledgements SHALL be revalidated. Ambiguous ownership, cross-machine links and uncertain outcomes SHALL fail closed without replay.

#### Scenario: One, two and three project children
- **WHEN** validated contributions identify one, two or three children under one coordinator
- **THEN** all appear under that coordinator with shared connector anchors, independently selectable native numbers, and one parent fold hiding all children with the child-space count visible in both expanded and collapsed states
- **AND** selecting any hidden child leaves the parent collapsed and unselected without selecting another child or remapping shortcuts
- **AND** validated project children show the supplied safe repository display name rather than a task worktree basename or placement project key, while explicit user-renamed space titles take precedence

#### Scenario: Combined and project populations
- **WHEN** legacy combined workers, placement-v1 project workers or both coexist for the same verified home
- **THEN** every exact same-machine native space is connected after validating task identity and placement labels, without changing crew.home or inferring links from names
- **AND** unsupported placement versions, mismatching authoritative projects or automatic IDs, conflicting same-child names, unsafe display names, wrong adoption IDs and cross-machine members do not establish a link

#### Scenario: Repository display name differs from project identity
- **WHEN** exact task, home, owner and native membership validate a per-project child whose safe repository display name differs from its authoritative placement project key
- **THEN** the name is accepted as display metadata without changing the project-derived automatic space ID or granting identity from the name
- **AND** legacy registered-name captions and directory-cased or dot-prefixed repository captions remain supported

#### Scenario: Internal repair named core beside an application project
- **WHEN** a verified home contains an application project child and an internal repair with task project crew:self, placement project crew:self, canonical self space ID and safe display name core
- **THEN** both children remain connected to their coordinator with count two and one parent disclosure
- **AND** the coordinator retains its verified recorded task-PR context rather than probing its non-repository working directory
- **AND** the legacy internal caption crew and a validated repair sharing placement project crew remain compatible

#### Scenario: Restored repository-named children
- **WHEN** verified repository-named child identities are restored after a mod reload or a preference off/on cycle
- **THEN** their safe display metadata survives validation and remembered nesting returns under the existing presentation rules
- **AND** remembered names do not grant fresh Git, worker navigation or colour authority before current verification

#### Scenario: Mixed generations within one combined space
- **WHEN** a valid same-home combined native space contains legacy workers and placement-v1 combined workers, including when the fleet view omits task projects
- **THEN** that single child remains connected after exact membership validation, with one connector and Crew only on its coordinator
- **AND** a change in the child's directory-derived title does not detach it or remove the coordinator's eligible task PRs

#### Scenario: Mixed combined fleet switched off and on
- **WHEN** the preference is switched off and on with Settings still open for a valid local or ready remote mixed combined fleet
- **THEN** off immediately hides nesting and revokes task inventory, while on immediately restores valid remembered presentation and starts current verification through the recurring Spaces owner
- **AND** without remembered identity, only successful current verification attaches the child and enables task PR reads; pending verification shows ordinary coordinator Loading rather than Not a git repository
- **AND** no dialog close, unrelated topology event, prior-toggle inventory or pre-toggle reply is required or accepted to complete the current binding

#### Scenario: Drag any member or change membership
- **WHEN** the parent or any child is dragged within its machine group
- **THEN** the parent moves the whole coordinator-first block in saved sibling order, while a child moves only among that parent's children without splitting another block or selecting/moving terminals
- **AND** the preview keeps the grabbed row's own number/name, and cancellation, changed captured child membership or concurrent native order stops further commands without replay

#### Scenario: Unsupported or ambiguous contribution
- **WHEN** project child identity is unverified, multiply owned, cross-machine or structurally unsupported
- **THEN** no inferred nesting or stale operational authority is granted from project names, and legacy valid single-child identities remain supported

#### Scenario: Existing Agents and compact rail
- **WHEN** the shared connector or fold primitives are used by Agents, or Spaces switches into compact rail
- **THEN** Agents uses the same connector placement and style as expanded connected Spaces and retains its collapsed-count behavior
- **AND** compact Spaces retains the coordinator and every independently selectable child badge in saved sibling order without connector, Crew label, parent disclosure or new dragging

### Requirement: Coherent connected-child arrival
With fleet attachment enabled, newly recognized Crew spaces SHALL wait for verified attachment before expanded-row publication, including first workers without saved pairs, for at most three seconds. Verified membership changes SHALL preserve disclosure for the same machine, owner and home. Pending presentation SHALL grant no attachment or action authority. Replacing the coordinator SHALL NOT inherit its predecessor's fold.

#### Scenario: Child added to a collapsed local or remote coordinator
- **WHEN** a collapsed coordinator on this computer or a ready remote machine gains another verified child while selection remains unchanged
- **THEN** the coordinator remains collapsed, only its connected-space count changes, and neither existing nor new children are drawn as siblings
- **AND** expanding afterwards shows each child once with its native number, inherited colour and existing tree connector

#### Scenario: Child membership changes without changing the owner
- **WHEN** an established folded block gains, loses or reorders children for the same machine, coordinator, owner and home
- **THEN** the parent's disclosure choice survives membership changes and reload
- **AND** captured reorder operations still reject changed membership rather than treating fold continuity as move authority

#### Scenario: Recognized worker precedes its verified relation
- **WHEN** an exact machine-qualified worker's native membership and placement identify it as a pending member of an established coordinator home before the current relationship read finishes
- **THEN** its expanded-sidebar row is deferred rather than published as an ordinary sibling during the bounded arrival window
- **AND** successful verification within that window publishes it only in its parent's connected block, subject to that parent's disclosure
- **AND** pending presentation does not count an unverified child or grant nesting, colour writes, worker actions or move authority

#### Scenario: Canonical automatic slot precedes its terminal
- **WHEN** a new exact-machine native space has the established home's canonical adoption-derived automatic ID but its pane or terminal labels are not yet published
- **THEN** expanded Spaces defers that provisional slot within the arrival window without inventing a verified relationship or increasing the child count
- **AND** a status result before terminal publication does not authoritatively classify the slot as unrelated, while explicit incompatible placement prevents provisional deferral
- **AND** matching display names without the canonical native identity do not cause deferral

#### Scenario: First worker without a remembered pair
- **WHEN** a unique live coordinator on this computer or a ready remote machine gains its first canonical Crew automatic space before any child relationship has been saved
- **THEN** the expanded row waits within the same three-second arrival window through separate space, pane, terminal-label and recorded-task publications
- **AND** this applies independently to combined and per-project placement, including the internal self slot, without linking across machines or using display names as identity
- **AND** successful verification within the window makes its first visible expanded row an attached child, never a detached top-level row

#### Scenario: Task address publication follows native creation
- **WHEN** a recognized first or subsequent worker's terminal metadata is visible but the recorded task is still preparing without its terminal address
- **THEN** an incomplete or pre-arrival status result does not prematurely release the provisional expanded row during its arrival window
- **AND** bounded reconciliation can observe the later address without waiting for the normal healthy polling interval or another user action
- **AND** a late obsolete reply cannot release or attach a different candidate

#### Scenario: Bounded unresolved arrival fallback
- **WHEN** a provisional space remains unresolved three seconds after first recognition because metadata is incomplete or verification is unavailable, failed or still busy
- **THEN** its expanded row becomes independently visible on the next runnable lifecycle or render turn, without requiring another click
- **AND** partial labels, retries, repeated renders and refreshes do not renew that budget or repeatedly hide the same released identity
- **AND** later successful verification may attach the visible row, while existing verified children retain their established presentation through uncertainty

#### Scenario: Unknown or refused attachment
- **WHEN** a new space lacks safe pending-member evidence, attachment is disabled, or authoritative verification disproves its proposed relationship
- **THEN** it retains ordinary independent-space behavior under its own machine rather than being hidden or attached based only on a name
- **AND** ambiguous coordinators, conflicting placement and cross-machine identities do not gain a fabricated relationship
- **AND** failed or timed-out verification does not erase existing verified children or fabricate a successful relationship

#### Scenario: Disabled feature and compact navigation
- **WHEN** attachment or Crew is disabled during provisional arrival, or Spaces is shown in its compact rail
- **THEN** disablement immediately bypasses arrival deferral and retains ordinary independent behavior
- **AND** compact presentation always retains every native selection badge and its truthful shortcut number regardless of an expanded-row hold
- **AND** no provisional row hold changes native selection, terminal placement or saved space colours

#### Scenario: Explicit selection of a hidden child
- **WHEN** native navigation selects a connected child hidden by the parent's fold
- **THEN** the child remains the native target and the coordinator remains collapsed, even if selection precedes verified attachment
- **AND** child arrival alone does not unfold the coordinator either
