## ADDED Requirements

### Requirement: Consistent empty states
Custom empty states SHALL share one component that draws an icon, a title and an optional hint with the same theme colours and weights in a compact size for sidebar sections and a roomy size for the main content; only sizes and spacing differ. Sidebar empty states SHALL show icon and title only. Shortcuts in hints SHALL use the status bar's key format. Empty states SHALL clip within short sections and narrow sidebars.

#### Scenario: Sidebar section is empty
- **WHEN** the Agents section has no agent status
- **THEN** it shows the compact empty state with its icon and the title No agents yet, without a hint line
- **AND** its existing tooltip remains

#### Scenario: Shortcut in a hint
- **WHEN** an empty state hint names a shortcut
- **THEN** the shortcut appears in the status bar's lowercase dash format, such as ctrl-shift-n

#### Scenario: Short section
- **WHEN** a section is shorter than its empty state
- **THEN** the empty state is clipped or hidden without overlapping neighbouring sections

### Requirement: Custom No space open state
When no space is shown in Custom, the main content SHALL show the roomy empty state with the stacked-layers icon, the title No space open and the new-space shortcut hint, in place of Herdr's own placeholder, without changing right sidebar suspension.

#### Scenario: Last space closes
- **WHEN** the main window reaches its no-space state in Custom
- **THEN** the main content shows the layers icon, No space open and the new-space shortcut hint
- **AND** the right sidebar stays hidden under the existing suspension rule

#### Scenario: Space opens
- **WHEN** a space becomes shown
- **THEN** the empty state is replaced by the space's tabs and panes

### Requirement: Spaces empty state
When it is known that no listed machine has a space, the Spaces section SHALL show one compact empty state with the stacked-layers icon and the title No spaces yet below the machine headers, whether those groups are expanded or collapsed. It SHALL NOT be shown while a machine is loading, being listed, disconnected or in error, SHALL NOT repeat per machine, and the collapsed sidebar rail SHALL show no block.

#### Scenario: Several machines without spaces
- **WHEN** This computer and other machines are listed and none has a space
- **THEN** one layers-icon empty state appears below the machine headers
- **AND** an expanded machine keeps its New space row

#### Scenario: A machine is not known yet
- **WHEN** no space is listed but a machine is still loading, disconnected or being reconnected
- **THEN** no Spaces empty state is shown

#### Scenario: A space exists
- **WHEN** any listed machine has a space
- **THEN** no Spaces empty state is shown
