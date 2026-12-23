## MODIFIED Requirements

### Requirement: Disabled plugin card status
Every disabled plugin card SHALL show a Disabled label through the existing shared status-badge presentation and right-column alignment. The label SHALL be derived from plugin enablement, not prerequisite results, and SHALL appear even when requirements are unchecked or absent. Showing it SHALL NOT initiate checks, clear preferences or misrepresent retained requirement facts as enabled readiness.

#### Scenario: Disabled Browser with unchecked requirements
- **WHEN** a plugin such as Crew is off and its Requirements section has no known status
- **THEN** its card shows Disabled in the shared trailing status column rather than only an unexplained Check action
- **AND** enabling removes Disabled and restores normal requirement status behavior

#### Scenario: Every plugin and Settings scale
- **WHEN** any plugin is disabled, including one without prerequisites, at 100%, 125%, 130% or 150% host scale
- **THEN** the same shared card renderer supplies Disabled using existing badge styling without shifting switches, section actions or chevrons from the established Settings right-column grid
- **AND** unrelated saved plugin settings and requirement results remain unchanged by the display label


### Requirement: Shared requirement installation feedback
Every plugin requirement Install action SHALL keep its button label Install, disabled while its operation and settling check are active. Its right-hand status slot SHALL show the standard blue working bulb and Installing using the same shared presentation as Checking, without an ellipsis in the button. This SHALL NOT change transient-form feedback, action authority or machine isolation.

#### Scenario: Install pending or settling
- **WHEN** a plugin requirement Install operation or its settling check is in progress
- **THEN** the button still reads Install and is disabled, while the normal status slot displays the shared working bulb with Installing rather than Missing, Failed or a second button spinner
- **AND** repeated activation cannot dispatch a duplicate install

#### Scenario: Shared consumer parity
- **WHEN** Crew or another plugin installs a requirement through the common requirement action path
- **THEN** the same shared Install presentation applies without plugin-specific rendering or copied status components
- **AND** existing Checking geometry, colour and pulse are reused without changing Save or other transient-form labels

#### Scenario: Completion and context changes
- **WHEN** installation finishes, fails or becomes obsolete because the selected machine, plugin enablement or view changes
- **THEN** only current captured results restore the ordinary requirement status and action availability
- **AND** an obsolete operation cannot change the replacement machine's status or authorize another install


## REMOVED Requirements

### Requirement: Private action transport
**Reason**: The private action transport existed only for Trello credential setup, which is removed with the Trello plugin.
**Migration**: None. No remaining plugin performs secret-bearing Settings actions.
