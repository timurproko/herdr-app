# Spec Delta

## ADDED Requirements

### Requirement: Coherent connected-child arrival
With fleet attachment enabled, adding or removing children SHALL preserve the established coordinator's disclosure choice while its machine, owner and home remain unchanged. A connected child SHALL never be drawn as its coordinator's sibling because disclosure or row readiness was applied before attachment. Replacing the coordinator identity SHALL NOT inherit another owner's fold.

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
- **THEN** its expanded-sidebar row is deferred rather than published as an ordinary sibling during reconciliation
- **AND** successful verification publishes it only in its parent's connected block, subject to that parent's disclosure
- **AND** pending presentation does not count an unverified child or grant nesting, colour writes, worker actions or move authority

#### Scenario: Canonical automatic slot precedes its terminal
- **WHEN** a new exact-machine native space has the established home's canonical adoption-derived automatic ID but its pane or terminal labels are not yet published
- **THEN** expanded Spaces defers that provisional slot without inventing a verified relationship or increasing the child count
- **AND** a status result before terminal publication does not authoritatively classify the slot as unrelated, while explicit incompatible placement prevents provisional deferral
- **AND** matching display names without the canonical native identity do not cause deferral

#### Scenario: Unknown or refused attachment
- **WHEN** a new space lacks exact pending-member evidence, attachment is disabled, or authoritative verification rejects its proposed relationship
- **THEN** it retains ordinary independent-space behavior under its own machine rather than being hidden or attached based only on a name
- **AND** failed or timed-out verification does not erase existing verified children or fabricate a successful relationship

#### Scenario: Explicit selection of a hidden child
- **WHEN** native navigation selects a connected child hidden by the parent's fold
- **THEN** existing selection-driven disclosure still reveals the selected native target
- **AND** mere child arrival without a selection transition does not unfold the coordinator

### Requirement: Safe sidebar topology transitions
Spaces and Agents SHALL render intermediate space, pane, terminal and relationship snapshots without exceptions or duplicate row identities. Native numbers and captured targets SHALL remain truthful. Agents SHALL retain its independent grouping and folds, ordered by the full connected-space projection rather than Spaces' currently visible rows.

#### Scenario: Split enrollment publications
- **WHEN** a worker's space, pane, terminal labels and verified relationship arrive in separate updates on a local or remote machine
- **THEN** every intermediate Spaces and Agents render completes with unique row identities and no view rendering error
- **AND** settled Agents groups follow the connected space order even while that coordinator is folded in Spaces

#### Scenario: Parent absent or stale relation
- **WHEN** a parent or child disappears, or an older relationship snapshot settles after a newer topology update
- **THEN** neither sidebar dereferences an absent row or emits the same native space at two depths
- **AND** absent, ambiguous and cross-machine identities grant no attachment or stale actions

#### Scenario: Existing Agents semantics
- **WHEN** Spaces folds or expands a coordinator during worker arrival
- **THEN** Agents keeps its configured folder/name grouping, group folds and counts independently of Spaces disclosure
- **AND** Priority ordering, pinned agents, native selection and running sessions remain unchanged
