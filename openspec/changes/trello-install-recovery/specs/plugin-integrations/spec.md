## ADDED Requirements

### Requirement: Shared requirement installation feedback
Every plugin requirement Install action SHALL keep its button label Install, disabled while its operation and settling check are active. Its right-hand status slot SHALL show the standard blue working bulb and Installing using the same shared presentation as Checking, without an ellipsis in the button. This SHALL NOT change transient-form feedback, action authority or machine isolation.

#### Scenario: Install pending or settling
- **WHEN** a plugin requirement Install operation or its settling check is in progress
- **THEN** the button still reads Install and is disabled, while the normal status slot displays the shared working bulb with Installing rather than Missing, Failed or a second button spinner
- **AND** repeated activation cannot dispatch a duplicate install

#### Scenario: Shared consumer parity
- **WHEN** Trello or another plugin installs a requirement through the common requirement action path
- **THEN** the same shared Install presentation applies without plugin-specific rendering or copied status components
- **AND** existing Checking geometry, colour and pulse are reused without changing Save or other transient-form labels

#### Scenario: Completion and context changes
- **WHEN** installation finishes, fails or becomes obsolete because the selected machine, plugin enablement or view changes
- **THEN** only current captured results restore the ordinary requirement status and action availability
- **AND** an obsolete operation cannot change the replacement machine's status or authorize another install
