## MODIFIED Requirements

### Requirement: Collapsed Agents group status precedence
Collapsed Space/Pinned Agents groups SHALL show at most one indicator from members and normalized live descendants, with Needs you above Working above Done above Idle. Idle SHALL use the same grey dot as agent rows; unknown-only or empty groups SHALL show nothing. Priority headers SHALL remain indicator-free. Needs you SHALL retain its compact exclamation tile; Working SHALL retain its shared blue bulb and pulse. Expanded headers and compact-rail rows SHALL remain unchanged.

#### Scenario: Working and Done together
- **WHEN** a collapsed group contains Working and Done agents without Needs you
- **THEN** the header shows exactly one blue pulsing Working bulb and no green Done bulb
- **AND** Working wins regardless of member order or the number of Done members

#### Scenario: All Done or mixed Done and Idle
- **WHEN** a collapsed Space/Pinned group has at least one Done agent and no Working or Needs you agent
- **THEN** it shows one green Done bulb, including all-Done and Done+Idle groups
- **AND** Idle adds no second indicator and unrecognized states do not invent indicators

#### Scenario: Idle-only and unknown membership
- **WHEN** a collapsed Space/Pinned group contains at least one Idle agent but no Needs you, Working or Done agent
- **THEN** it shows exactly one grey Idle dot using the same size, colour, alignment and styling as the row Idle dot in the existing single status slot
- **AND** unknown members do not suppress that Idle fallback, while empty or unknown-only groups show no indicator

#### Scenario: Needs you takes precedence
- **WHEN** a collapsed group contains Needs you with any combination of Working, Done or Idle
- **THEN** it shows only the existing Needs you exclamation tile, with unchanged size, colour and styling
- **AND** neither Working nor Done nor Idle adds a second indicator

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
