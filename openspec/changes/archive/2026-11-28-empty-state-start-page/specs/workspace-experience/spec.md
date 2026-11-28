# Spec Delta

## ADDED Requirements

### Requirement: Right sidebar suspension without an open space
When no space is shown in Custom, the right sidebar SHALL be hidden and its available title-bar toggle SHALL remain visible, dimmed and inert. Its shortcut SHALL do nothing. Suspension SHALL preserve the user's prior sidebar visibility, selected view and session hold, restoring them when a space opens, subject to enabled plugins.

#### Scenario: Last open space disappears
- **WHEN** the main window reaches its No space open state with Files or Git enabled
- **THEN** the right sidebar is hidden and its title-bar toggle is dimmed and noninteractive
- **AND** clicking the toggle or invoking its shortcut changes neither layout visibility nor remembered sidebar choices

#### Scenario: Space opens after suspension
- **WHEN** a local or remote space becomes shown after the no-space state
- **THEN** the sidebar resumes the prior open or closed state and selected view, subject to plugin availability
- **AND** the toggle is enabled again without requiring an extra click or deleting an existing session hold

#### Scenario: Plugin availability changes during suspension
- **WHEN** one or both sidebar plugins are disabled while no space is shown
- **THEN** existing plugin hiding and enabled-view fallback rules still apply without erasing the remembered sidebar choice
- **AND** both plugins disabled still hides the toggle, while a later enabled plugin and shown space restore eligible interaction

#### Scenario: Queued layout acknowledgements
- **WHEN** the host publishes intermediate hide or show snapshots while the selected space changes
- **THEN** forced suspension is not recorded as the user's new closed preference
- **AND** obsolete callbacks cannot reopen the sidebar in the no-space state or overwrite the restored choice

### Requirement: User-created spaces begin at Start
Ordinary Custom new-space actions SHALL request Start with the captured machine and folder, not select a configured agent/Profile launch. Until native mod-only creation exists, the adapter MAY request a fixed inner shell; the host still runs the user's interactive/login shell profiles first. Profiles may start agents or block preparation. Only acknowledged Start and unchanged shell identity SHALL permit closing the initial terminal; failed swaps SHALL retain it without replay.

#### Scenario: Machine plus and New space row
- **WHEN** the person activates a connected local or remote machine's plus button or New space row, including the compact rail
- **THEN** Start preparation uses that exact machine and the shared guarded adapter rather than selecting a configured agent/Profile launch
- **AND** the native outer shell still runs the user's startup profiles before the fixed inner command

#### Scenario: Menu shortcut picker and palette
- **WHEN** the person chooses New space through the tab-bar plus menu, workspace menu, picker, command palette or new-space shortcut
- **THEN** the action requests Start on the captured or applicable current machine through the shared adapter, subject to the documented native startup-profile limitation
- **AND** native terminal-spawning creation is contained in the guarded interim bridge rather than bypassing the Start choice

#### Scenario: Worktree space creation
- **WHEN** the person creates or opens a worktree requiring a new space
- **THEN** ordinary worktree creation/opening finishes on Start with the requested folder retained through the guarded plain-shell swap
- **AND** creation explicitly forwarding an agent retains its existing behavior, and selecting an already-open space adds no Start tab

#### Scenario: Launcher remains idle
- **WHEN** Start is mounted, warmed, rendered or revisited before a launch choice
- **THEN** no terminal or agent starts
- **AND** explicit Terminal or Profile selection retains existing machine-scoped launch and prerequisite checks

#### Scenario: Interim swap and safe fallback
- **WHEN** the host lacks terminal-free space creation
- **THEN** the approved adapter requests a fixed inner shell through the native user-profile wrapper, prepares Start in the background where possible and closes only its captured initial terminal after Start is acknowledged
- **AND** failed or ambiguous swaps leave the terminal and any profile-started work rather than closing the space, never mutate Core documents or native files, and never replay creation automatically
- **AND** native startup-profile execution and a possible first-space terminal reveal remain accepted limits pending native mod-only creation

#### Scenario: Startup profile blocks or takes over
- **WHEN** native creation runs a blocking or exec-style startup profile and Start preparation reaches its deadline
- **THEN** the original terminal, including any profile-started agent, remains as-is in its nonempty space
- **AND** neither subsequent lifecycle turns nor expiry of the request lease starts a second creation or destructive swap attempt

### Requirement: Silent close of a Start-only space
The pane-header close action in a space containing only terminal-free Start tabs SHALL close that exact space immediately, with no confirmation or toast, regardless of last-tab confirmation or retention preferences. A Start pane mixed with terminals or other work SHALL NOT qualify for this bypass.

#### Scenario: Start header close under every preference combination
- **WHEN** the person clicks X on the sole Start pane of a local or remote Start-only space with either last-tab switch on or off
- **THEN** that captured space closes silently without preparing another Start tab or reporting a retention error
- **AND** no confirmation dialog or notification appears

#### Scenario: Real work remains
- **WHEN** a Start pane shares a split or space with a terminal, agent or other work pane
- **THEN** the Start-only space-close bypass does not close that work
- **AND** existing ordinary close and confirmation rules remain authoritative

#### Scenario: Fresh Start header in a split
- **WHEN** a freshly rendered Start pane header shares its tab with a terminal or another work pane
- **THEN** its X issues the ordinary pane-close operation for only that captured Start pane, preserving the other pane and space under every last-tab preference
- **AND** a stale split header cannot escalate to whole-space close if its sibling disappears

#### Scenario: Close target changes before handling
- **WHEN** the original Start pane disappears or the captured space gains work before its close action is handled
- **THEN** the action revalidates the original target and does not silently close another focused space or newly running work
