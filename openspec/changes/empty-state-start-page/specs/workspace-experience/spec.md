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
Ordinary user new-space actions in Custom SHALL finish on the Start launcher listing Terminal and Profiles, preserving machine and folder without automatically launching an agent or profile. Until native mod-only creation exists, one isolated adapter MAY bootstrap a plain shell with startup profiles disabled, replacing it only after Start is acknowledged. Failed swaps SHALL retain the shell.

#### Scenario: Machine plus and New space row
- **WHEN** the person activates a connected local or remote machine's plus button or New space row, including the compact rail
- **THEN** a new space opens on Start on that exact machine through the guarded plain-shell swap, without starting an agent or profile

#### Scenario: Menu shortcut picker and palette
- **WHEN** the person chooses New space through the tab-bar plus menu, workspace menu, picker, command palette or new-space shortcut
- **THEN** the action opens Start on the captured or applicable current machine without inheriting an agent launch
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
- **THEN** the approved adapter creates only a fixed plain shell, prepares Start in the background where possible and closes only its captured initial terminal after Start is acknowledged
- **AND** failed or ambiguous swaps leave the shell rather than closing the space, never mutate Core documents or native files, and never replay creation automatically
- **AND** with no existing space, the native first-space reveal may briefly show the plain shell; this remains a documented limit pending a native capability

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

#### Scenario: Close target changes before handling
- **WHEN** the original Start pane disappears or the captured space gains work before its close action is handled
- **THEN** the action revalidates the original target and does not silently close another focused space or newly running work
