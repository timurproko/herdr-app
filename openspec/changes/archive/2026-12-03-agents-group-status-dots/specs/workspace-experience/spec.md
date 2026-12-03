# Spec Delta

## ADDED Requirements

### Requirement: Collapsed Agents group status precedence
Collapsed Space/Pinned Agents groups SHALL show at most one indicator, chosen from members and normalized live descendants with Needs you above Working above Done. Idle SHALL contribute nothing, and Priority headers SHALL remain indicator-free. Needs you SHALL retain its compact exclamation tile; Working SHALL retain its shared blue bulb and pulse. Expanded headers and compact-rail rows SHALL remain unchanged.

#### Scenario: Working and Done together
- **WHEN** a collapsed group contains Working and Done agents without Needs you
- **THEN** the header shows exactly one blue pulsing Working bulb and no green Done bulb
- **AND** Working wins regardless of member order or the number of Done members

#### Scenario: All Done or mixed Done and Idle
- **WHEN** a collapsed Space/Pinned group has at least one Done agent and no Working or Needs you agent
- **THEN** it shows one green Done bulb, including all-Done and Done+Idle groups
- **AND** Idle-only groups show none and unrecognized states do not invent indicators

#### Scenario: Needs you takes precedence
- **WHEN** a collapsed group contains Needs you with any combination of Working, Done or Idle
- **THEN** it shows only the existing Needs you exclamation tile, with unchanged size, colour and styling
- **AND** neither Working nor Done adds a second indicator

#### Scenario: Pinned and Priority membership
- **WHEN** a Pinned or Priority group is collapsed
- **THEN** Pinned uses the same single-indicator precedence as a Space group while Priority keeps no summary indicators
- **AND** group membership, priority ordering, held-Done behavior, counts and saved disclosure remain unchanged

#### Scenario: Nested and remote agents
- **WHEN** a collapsed group contains local or remote members with live nested sub-agents
- **THEN** its single indicator accounts for normalized nested states using the same precedence, regardless of individual parent folds
- **AND** existing child normalization still treats child Error as Needs you and child Done as Idle, while remote machine labels and group counts retain their current meaning

#### Scenario: Expanded group and reduced motion
- **WHEN** the group is expanded or the host applies reduced-motion behavior
- **THEN** expanded headers remain dot-free and agents retain their existing individual status presentation
- **AND** collapsed Working dots use the same animation and motion policy as existing agent Working dots, without extra per-dot scheduling

### Requirement: Stable single-status group trailing columns
Collapsed group headers SHALL retain the original one 16px status slot before the fixed count and chevron slots, with the existing trailing-element gap. State mixtures SHALL NOT add slots or reduce the name width. Count and chevron axes SHALL remain aligned with neighboring Agents and Spaces rows. Truncation, row height and whole-row disclosure semantics SHALL remain unchanged.

#### Scenario: Mixed states retain original geometry at both zooms
- **WHEN** neighboring collapsed groups contain single or mixed states with one-, two- or three-digit counts at 100% or 130% zoom
- **THEN** at most one 16px status slot appears with the original 4px gap before the count, and count/chevron columns stay aligned with Spaces
- **AND** the group name retains the same width as the original single-indicator layout

#### Scenario: Long label and no header status
- **WHEN** a narrow expanded sidebar shows a long group name or an expanded group without summary dots
- **THEN** the label uses only the remaining space and never wraps or overlaps metadata
- **AND** the same trailing columns, row height and single whole-header toggle remain intact

#### Scenario: Separate Spaces connection status
- **WHEN** Spaces renders local or remote machine headers and connected-space groups beside Agents
- **THEN** its machine-connection status, child counts and disclosure controls retain their existing behavior
- **AND** agent-state aggregation does not replace or multiply machine-connection dots

## MODIFIED Requirements

### Requirement: Agents Space groups combine machines
With **Group agents by: Space**, Agents SHALL show one group per displayed name, exact in case and spelling, combining every machine's agents. Count and folded status SHALL cover all members; rows SHALL keep machine labels and order. The group SHALL sit at its earliest member's existing position and have one fold state. Priority ordering, pins, selection and Spaces SHALL be unchanged.

#### Scenario: Same name on two machines
- **WHEN** the local machine and `pc2` both have agents grouped under `coordinator`
- **THEN** Agents shows one `coordinator` header whose count is the total of both machines' agents
- **AND** the `pc2` row still shows its `pc2` label while the local row shows none

#### Scenario: Folded merged group status
- **WHEN** a merged group is folded and one machine's member is working while another machine's member is idle
- **THEN** the header shows one Working dot and no Idle indicator, matching a single-machine group with those members

#### Scenario: Position and fold state
- **WHEN** a name exists locally and on a remote machine
- **THEN** the merged group sits in the local block at its local Spaces position
- **AND** folding it hides the agents of every machine and keeps that state when another machine's agent arrives or leaves

#### Scenario: Different case or Priority mode
- **WHEN** group names differ only in case, or Agents is grouped by Priority
- **THEN** differently cased names stay separate groups and Priority sections and order are unchanged
