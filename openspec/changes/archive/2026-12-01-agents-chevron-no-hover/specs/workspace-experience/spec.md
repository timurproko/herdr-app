# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Agents group chevrons match Spaces`
- TO: `### Requirement: Agents group headers are single toggles`

## MODIFIED Requirements

### Requirement: Agents group headers are single toggles
Each Agents group header SHALL be one focusable whole-row toggle with correct expanded/collapsed accessibility state. Its chevron SHALL only indicate disclosure, with no separate hover, pressed treatment, pointer target or focus stop. Existing row hover, folding, counts, status indicators and geometry SHALL remain. Spaces disclosure controls SHALL remain unchanged.

#### Scenario: Chevron hover and activation
- **WHEN** an expanded or folded Agents group header is hovered over its label, count or chevron at 100% or 130% zoom
- **THEN** only the existing whole-header hover treatment appears, with no chevron square background or separate pressed treatment
- **AND** clicking anywhere on the header toggles that group exactly once and changes the indicator direction without selecting an agent or changing membership, count or ordering

#### Scenario: Keyboard disclosure
- **WHEN** the user navigates to an Agents group header by keyboard
- **THEN** the header is one focusable toggle whose accessible state reflects whether the group is expanded or collapsed
- **AND** Enter or Space toggles that group exactly once and updates its accessible state, while the chevron has no independent focus stop or action

#### Scenario: Existing header and compact behavior
- **WHEN** the user activates the rest of a group header or switches Agents into its compact rail
- **THEN** ordinary header folding remains available and the compact rail gains no group-header controls
- **AND** numeric/status rails, child-agent folding, sidebar gutters and row heights retain their existing geometry

#### Scenario: Separate Spaces controls remain distinct
- **WHEN** the user hovers or activates a connected-space row or its separate chevron
- **THEN** the row still selects its native space while the chevron independently folds its children with its existing square-hover treatment
- **AND** Spaces machine headers, their controls and all other panes retain their existing behavior
