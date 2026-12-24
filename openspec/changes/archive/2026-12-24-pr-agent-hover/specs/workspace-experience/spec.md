## ADDED Requirements

### Requirement: Agents panel shows linked pull request hover
The Agents panel SHALL give agents tied to the hovered Git pull request the existing row hover background, or the selected-hover blend when focused, and SHALL publish the hovered agent for Git. It SHALL NOT expand groups, scroll, or change selection on hover. Without a valid Git hover record it SHALL render exactly as before.

#### Scenario: Linked agent in a collapsed group or on the rail
- **WHEN** a pull request is hovered whose linked agent sits in a collapsed Agents group, or the sidebar is collapsed to the rail
- **THEN** the collapsed group header, or the agent's compact rail item, shows the hover background
- **AND** the group stays collapsed and the list does not scroll

#### Scenario: Git disabled or hidden
- **WHEN** the Git plugin is disabled or its panel is closed
- **THEN** Agents rows look and behave exactly as without this feature, and hovering an agent writes nothing Git consumes
