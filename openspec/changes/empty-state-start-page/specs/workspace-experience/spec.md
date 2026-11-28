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
Every ordinary user new-space action in Custom SHALL open a space whose initial content is the terminal-free Start launcher listing Terminal and Profiles. Creation SHALL preserve the requested machine and folder and SHALL NOT launch an agent, terminal or placeholder process. Launching work SHALL require an explicit launcher choice.

#### Scenario: Machine plus and New space row
- **WHEN** the person activates a connected local or remote machine's plus button or New space row, including the compact rail
- **THEN** a new space opens on Start on that exact machine with no automatically started process

#### Scenario: Menu shortcut picker and palette
- **WHEN** the person chooses New space through the tab-bar plus menu, workspace menu, picker, command palette or new-space shortcut
- **THEN** the action opens Start on the captured or applicable current machine without inheriting an agent launch
- **AND** it does not bypass the Start choice through native terminal-spawning creation

#### Scenario: Worktree space creation
- **WHEN** the person creates or opens a worktree requiring a new space
- **THEN** that space opens on Start with the requested worktree folder retained and no implicit terminal or agent
- **AND** selecting an already-open worktree space retains ordinary navigation without adding a Start tab

#### Scenario: Launcher remains idle
- **WHEN** Start is mounted, warmed, rendered or revisited before a launch choice
- **THEN** no terminal or agent starts
- **AND** explicit Terminal or Profile selection retains existing machine-scoped launch and prerequisite checks

#### Scenario: Unsupported host creation capability
- **WHEN** the host cannot create a space with a terminal-free first pane
- **THEN** the customization does not substitute a briefly running process, mutate Core documents or patch native binaries to claim terminal-free creation
- **AND** the missing capability remains an explicit delivery blocker rather than a silently weakened acceptance condition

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
