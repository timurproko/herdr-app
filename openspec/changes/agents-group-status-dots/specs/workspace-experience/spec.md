# Spec Delta

## ADDED Requirements

### Requirement: Distinct collapsed Agents group states
Collapsed Space/Pinned Agents groups SHALL show one indicator per distinct non-idle state among members and live nested sub-agents, ordered Needs you tile, Working dot, Done dot. Repeated states SHALL produce no duplicates. Idle and Priority headers SHALL retain their existing absence of indicators. Working SHALL retain the shared pulse and motion policy. Expanded headers and compact-rail rows SHALL remain unchanged.

#### Scenario: Working and Done together
- **WHEN** a collapsed group contains Working and Done agents
- **THEN** the header shows one blue pulsing Working dot followed by one solid green Done dot
- **AND** neither agent count nor state ranking suppresses either dot

#### Scenario: One state or repeated states
- **WHEN** all members of a collapsed Space/Pinned group have the same non-idle state
- **THEN** exactly one indicator shows that state with today's size, colour and shape
- **AND** Idle-only groups show none, Idle never adds an indicator to a mixed group, and unrecognized states do not invent additional status types

#### Scenario: Three distinct active states
- **WHEN** a collapsed group contains Needs you, Working and Done, optionally with Idle
- **THEN** its indicators appear in that fixed order with no Idle indicator
- **AND** Needs you retains its existing compact exclamation tile, size, colour and styling

#### Scenario: Pinned and Priority membership
- **WHEN** a Pinned or Priority group is collapsed
- **THEN** Pinned uses the same distinct-state rule as a Space group while Priority keeps no summary indicators
- **AND** group membership, priority ordering, held-Done behavior, counts and saved disclosure remain unchanged

#### Scenario: Nested and remote agents
- **WHEN** a collapsed group contains local or remote members with live nested sub-agents
- **THEN** its summary includes those nested displayed states without duplicate non-idle indicators, regardless of individual parent folds
- **AND** existing child normalization still treats child Error as Needs you and child Done as Idle, while remote machine labels and group counts retain their current meaning

#### Scenario: Expanded group and reduced motion
- **WHEN** the group is expanded or the host applies reduced-motion behavior
- **THEN** expanded headers remain dot-free and agents retain their existing individual status presentation
- **AND** collapsed Working dots use the same animation and motion policy as existing agent Working dots, without extra per-dot scheduling

### Requirement: Stable multi-status group trailing columns
Collapsed group indicators SHALL occupy the existing trailing cluster before count and chevron, using the existing shared trailing-element gap. Extra indicators SHALL grow left without shifting count or chevron axes relative to neighboring Agents or Spaces rows. Labels SHALL truncate on one line rather than wrap or overlap. Group row height, single-status dot placement and whole-row disclosure semantics SHALL remain unchanged.

#### Scenario: Different summary widths at both zooms
- **WHEN** neighboring groups show zero, one, two or three status indicators with one-, two- or three-digit counts at 100% or 130% zoom
- **THEN** count and chevron columns stay aligned across all rows and with the Spaces inner and outer trailing columns
- **AND** each added status slot extends the cluster left using the same trailing-slot gap as count and chevron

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
