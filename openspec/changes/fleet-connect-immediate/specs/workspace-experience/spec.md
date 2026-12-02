## MODIFIED Requirements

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
- **THEN** existing selection-driven disclosure still reveals the selected native target
- **AND** mere child arrival without a selection transition does not unfold the coordinator
