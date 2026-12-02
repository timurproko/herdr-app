# Spec Delta

## ADDED Requirements

### Requirement: Unified empty-space Start preference
Settings → Spaces SHALL expose Show Start page in empty spaces. ON SHALL open ordinary new spaces at Start and retain eligible spaces at Start after their final work tab closes or exits. OFF SHALL open ordinary new spaces with a native terminal and close spaces with their final work tab. The default SHALL be OFF. Last-tab confirmation SHALL remain independent.

#### Scenario: Settings wording
- **WHEN** Spaces settings renders
- **THEN** its switch title and accessible name are Show Start page in empty spaces
- **AND** its description is New spaces open on a Start page with a Terminal row and your exposed profiles, and a space stays in the sidebar when its last tab closes. Turn off to open a terminal straight away and close the space with its last tab.

#### Scenario: Last work tab closes on either machine
- **WHEN** the final work tab is closed in an eligible local or remote space with last-tab confirmation disabled or accepted
- **THEN** ON leaves the space in the sidebar showing Start with a Terminal row and exposed profiles
- **AND** OFF closes that space without keeping a Start placeholder

#### Scenario: Natural process exit
- **WHEN** the final terminal exits naturally in a prepared eligible local or remote space
- **THEN** ON retains Start and OFF permits native space removal without prompting
- **AND** existing ready-layout and lifecycle-observation limits remain applicable

#### Scenario: Existing confirmation entry points
- **WHEN** a final work tab is closed through its tab or pane control, the pane-backed Agents menu Close, picker, palette or close shortcut
- **THEN** the independent confirmation switch still governs the prompt and the Start switch governs retention
- **AND** non-last tabs, split-pane closure, captured targets and cancellation retain their existing safety behavior

#### Scenario: Toggle while spaces already exist
- **WHEN** the Start switch is changed with Settings open
- **THEN** subsequent user actions observe it without waiting for Settings to close
- **AND** OFF removes only terminal-free Start placeholders beside work, never kills work or immediately closes already-empty spaces
- **AND** ON prepares eligible connected spaces through existing lifecycle safeguards

#### Scenario: Established exceptions
- **WHEN** an automatic Firstmate-owned space ends or a user moves a final tab to another space
- **THEN** automatic-space nonretention and move-specific source retention remain unchanged
- **AND** a sole terminal-free Start space still closes silently through its explicit close controls under either switch value

### Requirement: Compatible inversion of existing empty-space preferences
The new positive preference SHALL preserve existing last-tab behavior: stored closeOnLastTab true maps to OFF, false to ON, and absence to OFF. Version-1 customization storage and portable snapshots SHALL remain readable and writable with the old field's unchanged meaning. Confirmation and fleet preferences SHALL NOT be reset, and no competing stored positive bit SHALL be required.

#### Scenario: Existing preferences and default
- **WHEN** an installation reads old true, old false or absent closeOnLastTab data
- **THEN** the new switch respectively reads OFF, ON or OFF without reversing the installation's last-tab policy
- **AND** no startup migration rewrites unrelated shared or runtime state

#### Scenario: Saving and portable round trip
- **WHEN** the positive switch is changed and preferences are exported and imported
- **THEN** ON serializes as closeOnLastTab false and OFF as true in the existing version-1 format
- **AND** older customization readers see the same last-tab close behavior, unrelated preference values remain intact, and runtime identities remain excluded

## MODIFIED Requirements

### Requirement: User-created spaces begin at Start
Ordinary Custom new-space actions SHALL honor Show Start page in empty spaces using the captured machine and folder. ON SHALL use the guarded Start adapter without selecting a configured Profile. OFF SHALL use native terminal creation without bootstrap arguments or a Start swap. Explicit agent launches SHALL remain unchanged. ON swaps SHALL close only acknowledged unchanged initial shells, retain uncertain work and never replay.

#### Scenario: Machine plus and New space row
- **WHEN** the person activates a connected local or remote machine's plus button or New space row, including the compact rail, with the Start switch ON
- **THEN** Start preparation uses that exact machine and the shared guarded adapter rather than selecting a configured agent/Profile launch
- **AND** the native outer shell still runs the user's startup profiles before the fixed inner command

#### Scenario: Menu shortcut picker and palette
- **WHEN** the person chooses New space through the tab-bar plus menu, workspace menu, picker, command palette or new-space shortcut with the Start switch ON
- **THEN** the action requests Start on the captured or applicable current machine through the shared adapter, subject to the documented native startup-profile limitation
- **AND** native terminal-spawning creation is contained in the guarded interim bridge rather than bypassing the Start choice

#### Scenario: Worktree space creation
- **WHEN** the person creates or opens a worktree requiring a new space
- **THEN** ordinary worktree creation/opening retains its requested folder and finishes on Start through the guarded plain-shell swap when ON, or a native terminal when OFF
- **AND** creation explicitly forwarding an agent retains its existing behavior, and selecting an already-open space adds no Start tab

#### Scenario: Launcher remains idle
- **WHEN** Start is mounted, warmed, rendered or revisited before a launch choice
- **THEN** no terminal or agent starts
- **AND** explicit Terminal or Profile selection retains existing machine-scoped launch and prerequisite checks

#### Scenario: Interim swap and safe fallback
- **WHEN** the Start switch is ON and the host lacks terminal-free space creation
- **THEN** the approved adapter requests a fixed inner shell through the native user-profile wrapper, prepares Start in the background where possible and closes only its captured initial terminal after Start is acknowledged
- **AND** failed or ambiguous swaps leave the terminal and any profile-started work rather than closing the space, never mutate Core documents or native files, and never replay creation automatically
- **AND** native startup-profile execution and a possible first-space terminal reveal remain accepted limits pending native mod-only creation

#### Scenario: Startup profile blocks or takes over
- **WHEN** native creation with the Start switch ON runs a blocking or exec-style startup profile and Start preparation reaches its deadline
- **THEN** the original terminal, including any profile-started agent, remains as-is in its nonempty space
- **AND** neither subsequent lifecycle turns nor expiry of the request lease starts a second creation or destructive swap attempt

#### Scenario: Native terminal landing when OFF
- **WHEN** any ordinary local or remote new-space route is activated with the Start switch OFF
- **THEN** one native space opens directly with its normal terminal launch and the captured machine/folder
- **AND** no temporary fixed shell, platform-verification exec, bootstrap tab marker, Start tab or initial-tab close is requested
- **AND** the route does not require the Start adapter's receiver or queue to be available

#### Scenario: Preference changes after an accepted Start request
- **WHEN** the switch turns OFF after an ON creation request has already entered the guarded adapter
- **THEN** that request retains its captured Start preparation and unchanged-shell cleanup safeguards
- **AND** subsequent creation actions use the new OFF value without replaying or retargeting the in-flight request

### Requirement: New-space actions are delivered or explained
Every ordinary Custom new-space action SHALL either create a space on its captured machine using the selected Start/terminal policy or show a short plain reason. Start-adapter cross-mod delivery SHALL remain transient and one-shot, including with no open spaces. Duplicate, unavailable, interrupted and expired adapter requests SHALL NOT disappear silently or replay after restart. Capacity contention SHALL NOT expose raw exec-limit errors or permit replay of a submitted creation.

#### Scenario: Local and remote sidebar entry points
- **WHEN** the person clicks This computer's or a connected remote machine's header plus, empty New space row or compact creation plus
- **THEN** the request reaches its creation path despite independent mod storage policies, including when the target has zero spaces
- **AND** one space opens at Start when ON or directly with a terminal when OFF on the captured machine with its captured folder, or a short failure reason appears

#### Scenario: Other existing creation routes
- **WHEN** an ordinary menu, palette, picker, shortcut or worktree action requests a new space
- **THEN** it uses the same delivered-or-explained behavior without losing its captured target
- **AND** explicit agent worktree requests and existing-space navigation retain their prior behavior

#### Scenario: Creation cannot be admitted
- **WHEN** the selected machine is unavailable, or an ON request has no creation receiver, an equivalent request in progress or a full bounded request queue
- **THEN** the person sees a short reason instead of an unexplained no-op
- **AND** no fallback creates a space on a different machine

#### Scenario: Busy execution during preparation
- **WHEN** ON platform verification waits behind many running execs or receives a confirmed pre-start capacity refusal
- **THEN** the read waits safely within the request's finite lifetime and creation proceeds once capacity is available, or a short timeout or busy reason appears
- **AND** capacity errors do not masquerade as another operating system or automatically replay a creation command

#### Scenario: Interrupted or unacknowledged delivery
- **WHEN** ON delivery or preparation fails to acknowledge within its bounded lifetime, or its owning task is replaced
- **THEN** the current running app reports an interrupted or uncertain result without silently treating it as success
- **AND** any existing initial terminal or profile-started work remains untouched and no submitted creation is automatically repeated

#### Scenario: Restart and duplicate delivery
- **WHEN** the app restarts with old Start-adapter progress metadata or a duplicate adapter command reaches another mounted receiver
- **THEN** old persisted metadata cannot authorize creation, and a current request creates at most one space
- **AND** creation payloads are not restored from durable shared values or portable preferences

#### Scenario: Intended Start close behavior remains
- **WHEN** a successfully created Start-only space is closed with its pane-header X
- **THEN** that exact space closes silently under the existing last-tab preferences
- **AND** a failed preparation never uses that silent-close path to remove initial terminal work
