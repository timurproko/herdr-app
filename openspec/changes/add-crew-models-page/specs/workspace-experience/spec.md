# Spec Delta

## MODIFIED Requirements

### Requirement: Literal profile and shell launch behavior
Selecting another shell SHALL open a new native tab rather than replace an existing terminal. Profile launch requests SHALL preserve machine identity and literal command arguments except for an explicit managed Start Crew action, which SHALL use Crew's fixed launcher with the displayed plan's revision and choice token. A profile requiring a coordinator role SHALL refuse launch when that role's prerequisites cannot be established, without silently falling back to an ordinary launch.

#### Scenario: Shell selection with an active terminal
- **WHEN** the user selects another shell from the Custom launch controls
- **THEN** the host opens a new tab using that shell
- **AND** the existing terminal is not restarted, replaced or given injected input

#### Scenario: Required role unavailable
- **WHEN** a role-marked profile lacks its configured repository or another required role prerequisite
- **THEN** the app reports the refusal without launching an ordinary unmarked session

#### Scenario: Legacy or ordinary launch
- **WHEN** a person starts a profile normally or uses Start Crew with a legacy home or a tool known to predate the contract
- **THEN** existing profile command mapping, arguments, account and resume behavior remain intact with the usual role guards

#### Scenario: Managed new conversation
- **WHEN** a person explicitly starts Crew from the menu or Start page and the eligible managed choice is the first saved choice for that machine and home
- **THEN** one click shows the model and account and starts without an extra dialog
- **AND** a new Core terminal uses Crew's new-conversation launcher with that exact revision and choice token, preserving shell and presentation but no profile model, prompt, auth or resume arguments
- **AND** neither editing nor applying settings starts a coordinator or alters a running conversation

#### Scenario: Backup choice
- **WHEN** a backup or changed choice would start instead
- **THEN** Herdr shows the new model and account and asks before launching that exact choice

#### Scenario: No silent substitution
- **WHEN** the owner blocks startup, the plan is unavailable or changed, resume cannot be verified or startup is uncertain
- **THEN** Herdr reports the refusal or uncertainty without a silent fallback, alternate login, new chat or replay
- **AND** a changed plan requires showing the new choice and another explicit decision
