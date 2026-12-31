# Spec Delta

## MODIFIED Requirements

### Requirement: Literal profile and shell launch behavior
Selecting another shell SHALL open a new native tab rather than replace an existing terminal. Ordinary profile requests SHALL preserve machine identity and literal command arguments. A required role SHALL refuse launch if its prerequisites cannot be established. Coordinator SHALL be a separate managed request on the active space's machine, using Crew's fixed launcher with the displayed plan's revision and choice token, never a synthetic profile launch.

#### Scenario: Shell selection with an active terminal
- **WHEN** the user selects another shell from the Custom launch controls
- **THEN** the host opens a new tab using that shell
- **AND** the existing terminal is not restarted, replaced or given injected input

#### Scenario: Required role unavailable
- **WHEN** a role-marked profile lacks its configured repository or another required role prerequisite
- **THEN** the app reports the refusal without launching an ordinary unmarked session

#### Scenario: Legacy or ordinary launch
- **WHEN** a person starts a profile normally, including one with a saved legacy Crew flag
- **THEN** existing profile command mapping, arguments, account and resume behavior remain intact with the usual guards and no Coordinator request
- **WHEN** the person instead chooses Coordinator with no configured home, Profile settings or a tool lacking managed launch
- **THEN** Herdr requires setup or update without creating a home, launching a literal profile, using the old worker login preference or rewriting legacy data

#### Scenario: Managed new conversation
- **WHEN** a person chooses Coordinator from + or Start and Crew confirms the eligible named preference for the active space's machine and home
- **THEN** one click shows the model, profile, safe account caption and effort and starts without an extra dialog if the plan remains unchanged
- **AND** a new Core terminal uses Crew's new-conversation launcher with that exact revision and choice token, preserving shell, role labels and presentation but no profile model, prompt, auth or resume arguments
- **AND** neither editing nor applying settings starts a coordinator or alters a running conversation

#### Scenario: Coordinator-only harness
- **WHEN** Crew returns a valid managed plan selecting `codex`, `opencode` or `copilot`
- **THEN** Herdr accepts that harness on the same guarded path as `claude`, `a1` or `pi`, without requiring it to be a worker agent or constructing CLI arguments
- **AND** a skipped route stays skipped with Crew's reason and can never be substituted for the selected route

#### Scenario: Backup choice
- **WHEN** a backup or changed choice would start instead, including after loss of a saved CLI or login
- **THEN** Herdr shows the exact choice from Crew's saved plan with its model, profile, safe account caption and effort and asks before launching that choice
- **AND** Auto also requires confirmation, even for the first candidate in its saved order
- **AND** cancellation starts nothing, and confirmation does not rewrite the preference or backup order

#### Scenario: No silent substitution
- **WHEN** the owner blocks startup, the plan is unavailable or changed, resume cannot be verified or startup is uncertain
- **THEN** Herdr reports the refusal or uncertainty without a silent fallback, alternate login, new chat or replay
- **AND** an existing owner directs the person to the existing session; uncertain startup directs them to check the terminal
- **AND** a changed plan requires showing the new choice and another explicit decision, with a fresh owner, revision and choice check after presentation

#### Scenario: Repair a broken saved choice
- **WHEN** a saved profile or login no longer works and Crew has no eligible saved backup
- **THEN** Herdr explains the problem and opens Intelligence for that machine to repair the saved choice without starting anything or discarding an existing draft
- **AND** a missing, malformed or uncertain response never constitutes permission to guess a backup

#### Scenario: Captured launch and pending guards
- **WHEN** the Settings machine differs from the active space, or a request is repeated while another coordinator is starting on that machine
- **THEN** only the active space's machine and its Crew home can be targeted and at most one start is pending for that machine across both surfaces
- **AND** an absent, disconnected, stale or disabled target or expired request cannot dispatch or redirect the launch to another machine

### Requirement: Independent inline menu action feedback
Inline role-action buttons where still used SHALL have distinct pointer-hover and matching keyboard-focus treatment, remain keyboard-reachable, and fit comfortably inside their enclosing rows. Their shared height, horizontal padding and text size SHALL be smaller than ordinary Settings row actions. Coordinator SHALL use a standalone row rather than an inline role action.

#### Scenario: Start Crew within a highlighted profile
- **WHEN** a person points to a profile row in + or Start, including one previously marked for Crew
- **THEN** no Start Crew chip appears and the whole row retains its ordinary profile action
- **AND** any remaining shared inline action elsewhere still highlights independently and returns to rest on pointer exit without changing its enclosing row action

#### Scenario: Keyboard reaches the inline action
- **WHEN** a person navigates + or Start by keyboard
- **THEN** the Coordinator row replaces the former inline focus targets and activating it once does not also launch an ordinary profile
- **AND** any remaining shared inline action elsewhere retains visible focus matching hover, its enabled state and isolated keyboard activation

#### Scenario: Shared compact inline sizing
- **WHEN** another menu displays the shared inline role action at 100% or 130% zoom
- **THEN** the button uses the same reduced height, horizontal padding and text size, centred inside its unchanged enclosing row
- **AND** shrinking this inline action does not shrink ordinary Settings buttons or change row height, menu placement or popup dismissal

## ADDED Requirements

### Requirement: Coordinator entry on both launch surfaces
With Crew enabled, + and Start SHALL show one standard row first above Terminal with the outline robot, the label Coordinator and the C hint, without a second line. Crew being off SHALL hide the action and disable its shortcut. No configured role profile SHALL be required.

#### Scenario: Ordinary visibility and shortcuts
- **WHEN** either surface opens, including with no visible profiles or only hidden Crew-marked profiles
- **THEN** Coordinator takes no profile number, hidden profiles stay hidden and 1–9 retain the order of ordinary visible available profiles
- **AND** Terminal, profile scrolling and other actions remain reachable within the existing bounded layout

#### Scenario: Local key only
- **WHEN** the person presses unmodified C once while the enabled menu or Start surface has focus
- **THEN** it invokes the same guarded action as the row exactly once, with normal popup dismissal
- **AND** modified keys, repeats, typing in fields or terminals, and stale callbacks after Crew is disabled do not invoke it
