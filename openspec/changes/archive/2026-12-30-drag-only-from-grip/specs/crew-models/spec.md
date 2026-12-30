## MODIFIED Requirements

### Requirement: Reorder worker cards for display
People SHALL be able to reorder On demand, Hard, Normal, Simple, each numbered rule and Not in use with the Usage card drag interaction while keeping numbered rules in their original relative order. A changed order SHALL persist immediately per selected machine by stable card identity, independently of Crew policy, drafts, model order and routing.

#### Scenario: Drag a card
- **WHEN** the person drags a worker card by its top-right six-dot grip, including on an empty tier
- **THEN** the grip, hover emphasis, hand cursor, dimmed source, floating label and insertion line match Usage
- **AND** dropping moves only the dragged card before an earlier target or after a later target as indicated; Normal and its numbered rules move independently

#### Scenario: Place a rule independently
- **WHEN** a person drags Creative work or another expanded, empty or collapsed rule by its trailing grip
- **THEN** it can move relative to tiers and Not in use without changing its number, content, conditions, draft, routing or priority
- **AND** the grip occupies the same trailing slot as a tier grip, after Add model when shown
- **AND** a target that would invert numbered rules shows no insertion line and releasing there makes no change or preference write

#### Scenario: Reopen for the same or another machine
- **WHEN** the person returns after a drop, including after restarting or discarding draft edits
- **THEN** each machine shows its own saved order without requiring Apply; unknown or duplicate keys are ignored and missing cards follow in default order
- **AND** opening alone never writes the preference
- **AND** a legacy order without rule positions places rules after Normal, missing rules leave no blank cards and newly visible rules enter in numeric order without duplicating cards or disturbing saved tier order

#### Scenario: A staged deletion is discarded after another card moves
- **WHEN** the last rule is moved below Simple, its deletion is staged, another visible card is moved and the draft is discarded
- **THEN** the restored rule retains its saved slot and the other move persists because drops replace only visible slots in the full order

#### Scenario: A rule has left the saved policy
- **WHEN** a deletion is applied or an external deletion is loaded, including with a stale saved placement
- **THEN** the removed key cannot block a remaining rule’s drag and the next saved drop omits the key; a later rule of that number joins in numeric order

#### Scenario: Tier identity survives a move
- **WHEN** Hard is moved above On demand and Normal and Not in use change position
- **THEN** all tier contents, default efforts, pending edits and rule numbers stay attached to their original identities and the move creates no Crew edit
- **AND** adding or editing a Hard model still targets Hard, its row grip still defaults to Normal rather than On demand, and unused models still default to Normal

#### Scenario: Independent gestures
- **WHEN** the person uses a model grip, drags a row or unused chip, or operates an embedded control
- **THEN** no card reorder starts and model actions continue to target the intended tier, regardless of its position
- **AND** dragging a card never triggers a row action or opens a control

#### Scenario: Card surface is not a drag source
- **WHEN** the person presses a card anywhere but its grip and moves past the threshold
- **THEN** no card reorder starts

#### Scenario: Canceled or stale card drag
- **WHEN** a drag is canceled, ends without a move, or becomes stale on refresh, navigation, machine change or plugin disablement
- **THEN** no display order or Crew edit is written and no stale drop can affect another page

## ADDED Requirements

### Requirement: Drag worker rows from their grip
A worker row SHALL start a drag only from its trailing six-dot grip. Its Model field, edit and remove buttons, Effort control and other cells SHALL do only their own action and SHALL NOT start a row or card drag.

#### Scenario: Click the Model field
- **WHEN** a person clicks a worker Model field and moves the pointer afterwards
- **THEN** the replace-model picker opens and no row is dimmed and no drop line appears

#### Scenario: Drag from the grip
- **WHEN** a person drags a row grip past the threshold onto another position or list
- **THEN** the row moves there, or is copied with Alt held
