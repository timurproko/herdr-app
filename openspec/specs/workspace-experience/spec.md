# workspace-experience Specification

## Purpose
Describe the Custom layout's main workspace interactions and safety boundaries without turning every visual detail or feature control into an independent capability.

## Requirements

### Requirement: Composed Custom workspace
The app SHALL provide a Custom layout and theme with coordinated workspace, tab, pane, settings and status controls while preserving native terminal/session ownership. Custom interactions SHALL use supported host operations except for separately reviewed compatibility exceptions.

#### Scenario: Custom layout is selected
- **WHEN** the user explicitly enables the Custom layout on a supported host
- **THEN** its workspace controls compose the selected spaces, tabs, panes and enabled panels
- **AND** selecting the layout does not replace native binaries or automatically import personal profiles

### Requirement: Target-bound workspace operations
Rename, close, panel-pin and workspace actions SHALL preserve their captured machine-qualified target rather than silently retarget current focus. Cancellation SHALL leave that target unchanged. Ordinary native operations outside Custom entrypoints SHALL retain their native behavior.

#### Scenario: Focus changes during a confirmation
- **WHEN** a user opens a close confirmation and then focuses another space
- **THEN** confirmation remains bound to the originally captured space
- **AND** cancelling does not close either space

#### Scenario: Per-tab sidebar pin
- **WHEN** a user pins the displayed right sidebar and navigates to another agent, tab, pane or space
- **THEN** the sidebar retains its captured machine, folder and agent/space source, view and open state rather than restoring a per-tab choice
- **AND** native selection changes normally without changing the held sidebar source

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

### Requirement: Narrow same-machine tab movement
Moving a tab SHALL retain its terminals and splits and require minimum supported versions, required capabilities, understood generation/document shape and same-machine destinations, not exact reviewed versions. Unknown identity, unsupported targets or stale state SHALL fail closed. Uncertain results SHALL NOT be treated as success or replayed. The menu SHALL use consistent outline chevrons and readable wrapping refusals.

#### Scenario: Supported move to another space
- **WHEN** a user explicitly moves a supported tab to another space on the same verified machine
- **THEN** the tab's running terminals and split structure are preserved
- **AND** their working directories are not changed by the move

#### Scenario: Unknown host or different machine
- **WHEN** a move targets a different machine, lacks a required method or command, uses an unknown generation/document shape, or is below App 0.1.15 or Core 0.1.19
- **THEN** the app refuses the document mutation with an actionable reason
- **AND** does not rebuild the host or create a replay job

#### Scenario: Unreviewed newer host with capabilities
- **WHEN** App and Core versions are newer than last reviewed but meet minimum versions, generation, required capabilities and all target/shape/safety checks
- **THEN** the submenu lists same-machine destination spaces and permits the explicit move
- **AND** absence from a reviewed-version list is not a refusal, including on local routing and remote targets

#### Scenario: Unreviewed remote routing without a capability
- **WHEN** a newer local routing Core or target Core lacks a required method or reports an unknown generation
- **THEN** remote moving refuses before a document mutation with the actual incompatibility
- **AND** a complete capability set at the other Core cannot bypass that refusal

#### Scenario: Navigation chevron consistency
- **WHEN** the parent tab menu displays Move to and the submenu displays Back
- **THEN** Move to has a leading right-pointing outline chevron matching Back's left-pointing outline chevron in size, color and icon-column alignment
- **AND** Move to has no duplicate trailing text arrow, while actual destination rows retain their numbered colored badges

#### Scenario: Readable refusal
- **WHEN** preflight rejects a missing capability, unsupported generation, below-minimum version or unsafe document shape
- **THEN** the submenu retains Back and shows the detected facts and unmet requirement in a wrapping, inert explanation without a single-line ellipsis
- **AND** its content has sufficient layout height and remains reachable within the bounded scroll area
- **AND** Left or Escape returns to the parent menu without submitting a move

### Requirement: Best-effort terminal copy-on-select feedback
On supported Windows hosts, Custom SHALL observe terminal selections once window facts become available and provide best-effort copy-on-select feedback through its custom centered terminal-font popup, not the app's standard notification. Missing startup facts SHALL NOT permanently disable observation. Feedback SHALL NOT expose copied contents or change terminal input, focus, selection, or clipboard contents.

#### Scenario: Cold startup
- **WHEN** window/platform facts are initially unavailable and Windows facts are later published
- **THEN** the observer begins tracking selections without a reload or restart

#### Scenario: Mouse selection copy
- **WHEN** copy-on-select is enabled and a settled terminal selection is followed by a readable nonempty clipboard update
- **THEN** the observer shows one custom centered terminal-font popup with the copied character count
- **AND** the native selection and clipboard remain unchanged by the observer

#### Scenario: Original custom presentation
- **WHEN** terminal copy feedback is displayed in its source tab
- **THEN** the popup retains revision 42d2325's bottom-center placement within the terminal area, terminal font, white text, theme popover background and border, rounded geometry and fade/slide animation
- **AND** its wording is “Copied N chars to clipboard” with singular “char” for one character
- **AND** the standard notification system receives no terminal-copy notification

#### Scenario: Popup lifetime and source tab
- **WHEN** the popup is shown and no newer settled copy replaces it
- **THEN** it fades/slides in over 180 ms after a 16 ms arming delay, stays for 2000 ms and fades/slides out over 180 ms
- **AND** it is not displayed in another tab

#### Scenario: Copy-on-select disabled
- **WHEN** copy-on-select is disabled while a selection is pending
- **THEN** pending feedback is canceled and no new selection feedback is scheduled
- **AND** re-enabling resumes observation with a fresh clipboard baseline

#### Scenario: Canceled or stale selection
- **WHEN** a pending selection is cleared, superseded, or no longer belongs to the focused terminal/tab
- **THEN** the observer does not show its stale custom popup

#### Scenario: Same-text selection inference
- **WHEN** a new settled selection infers a copy of the same nonempty clipboard text
- **THEN** the observer produces at most one popup for that selection
- **AND** a later clipboard update for that selection does not produce another popup

#### Scenario: Best-effort limitations
- **WHEN** no copy-success event is available from the host
- **THEN** feedback remains explicitly documented as selection-and-clipboard inference, not guaranteed copy confirmation
- **AND** explicit or repeated shortcut copies with unchanged selections are not promised reliable notifications
- **AND** a held drag or unrelated clipboard activity can still be mistaken for a completed copy

### Requirement: Optional coordinator fleet attachment
Settings → Spaces SHALL expose **Connect fleet space to coordinator**, defaulting off and portable as a boolean. Enabled verified same-machine fleets SHALL appear as indented numbered children using the Agents child-row connector pattern and the coordinator's badge colour. Neither row SHALL show a chain; only the coordinator SHALL show Crew within an attached block. Independent native identities and ordinary selected/inactive text states SHALL remain.

#### Scenario: First use and disabled setting
- **WHEN** the preference is absent or false
- **THEN** spaces retain independent numbering, ordinary Crew tag rules, ordering and selection behavior
- **AND** no attachment-specific discovery is started

#### Scenario: Connected fleet
- **WHEN** attachment and Crew are enabled and live ownership identifies one coordinator and one fleet on the same machine
- **THEN** the fleet appears directly below the coordinator as an indented child with the same connector shape, stroke, colour and spacing as an Agents child row
- **AND** the fleet retains its own native-selection number in the ordinary 16px rounded badge, using the coordinator's resolved colour without changing the fleet's saved colour
- **AND** neither row has a chain icon, the coordinator alone has the attached block's Crew pill, and unrelated plugin tags remain
- **AND** inactive child names use ordinary muted styling and selected names retain ordinary selected foreground and weight
- **AND** worktree markers and ahead/behind counts remain available without displacing the numbered child badge or connector

#### Scenario: Compact rail attachment
- **WHEN** a verified pair is shown in the compact rail
- **THEN** both spaces retain separately selectable numbered badges in the existing size and position, using the coordinator's colour
- **AND** the rail remains badge-only without chain icons, connector lines, Crew pills or names
- **AND** expanded-mode parent folding does not hide compact badges, and ordinary hover and name/directory tooltips remain

#### Scenario: Coordinator recolouring
- **WHEN** the coordinator's colour changes while attached
- **THEN** both badges and either member's drag chip use that colour in expanded and compact views
- **AND** the fleet's saved colour and Automatic setting remain untouched

#### Scenario: Direct colour choice during fleet changes
- **WHEN** the user chooses a colour or Automatic by mouse or keyboard from a palette that targets the space whose menu was opened, and that exact native ID still exists on its captured machine
- **THEN** only that space's saved colour or Automatic choice changes, even when Crew verification is unavailable, workers exit before Crew records completion, or new children arrive
- **AND** the open palette does not redirect that choice to a different space if an attachment changes

#### Scenario: Direct source removed or replaced
- **WHEN** a direct palette's captured space ID no longer exists on its captured machine
- **THEN** no colour or Automatic write occurs, including when a same-named replacement has another native ID or the captured ID is only present on another machine

#### Scenario: Colour chosen from the attached fleet
- **WHEN** the fleet's colour menu captures a pair that remains unchanged and freshly verified at the time the user chooses a colour or Automatic
- **THEN** the palette reflects and changes the captured coordinator's colour and synchronizes both badges and either drag chip
- **AND** mouse and keyboard choices leave the fleet's saved colour and Automatic flag unchanged
- **AND** other menu actions target the clicked fleet without moving focus, names, tabs or terminals

#### Scenario: Pair changes while its colour menu is open
- **WHEN** a fleet menu targets its captured coordinator and the captured attachment changes, a member disappears, attachment is disabled or fresh action verification becomes unavailable
- **THEN** no stale colour write occurs and the action does not silently retarget another coordinator or the fleet's independent colour
- **AND** reopening after detachment uses the fleet's independent colour controls

#### Scenario: Independent navigation
- **WHEN** the user clicks a visible child rather than dragging it
- **THEN** that native fleet is selected, not the coordinator, without moving terminals
- **AND** clicking the coordinator selects the coordinator, while its separate fold control changes only disclosure

#### Scenario: Fleet name selection and hover
- **WHEN** an attached child is selected, inactive or hovered
- **THEN** its text, selected background, hover and drag-time interaction suppression match ordinary space behavior while retaining its child indentation
- **AND** compact selection and hover remain ordinary numbered-space controls without names

#### Scenario: Unverified or broken relationship
- **WHEN** no prior verified attachment exists, or completed evidence establishes an absent, ambiguous, cross-machine or changed relationship
- **THEN** unrelated spaces are not attached by name and remain ordinary spaces in their original machine groups without changing focus or sessions
- **AND** no connector crosses machine headers and no cross-machine reorder or parent fold is introduced
- **AND** uncertain refreshes retain valid remembered presentation rather than briefly detaching it

#### Scenario: Disable or preference round trip
- **WHEN** attachment or Crew is disabled
- **THEN** nesting, attached parent disclosure and inherited child colour disappear without closing or moving either space or replaying an earlier order
- **AND** independent Crew tag rules and the fleet's saved colour and Automatic setting return, as on confirmed unlinking
- **AND** only the preference boolean is exported, not fold identities, homes, tasks, terminals or pair bindings

#### Scenario: Numbered badges identify native selection targets
- **WHEN** attachment projects a fleet ahead of an unrelated space without changing native order
- **THEN** expanded rows, compact badges and drag chips retain native selection-command and shortcut numbers
- **AND** native order coordinator, unrelated space, fleet displays as coordinator 1, child fleet 3, unrelated 2, and detachment restores native row order
- **AND** attachment never silently reorders native spaces or remaps shortcuts to make displayed digits consecutive

### Requirement: Linked spaces reorder as one block
Dragging a displayed coordinator SHALL reorder its whole same-machine block, coordinator first. Dragging a connected child SHALL reorder only that child among its siblings. Remembered last-verified identity SHALL suffice for space-only ordering. Gestures SHALL NOT cross machines, split another block, select a space or move terminals. Cancellation or changed captured identity SHALL NOT commit stale ordering. Unlinked spaces SHALL retain ordinary reordering.

#### Scenario: Drag the coordinator or the fleet
- **WHEN** the user drags a coordinator to a valid position in its own machine group
- **THEN** the final displayed and acknowledged native order puts the coordinator and all its children at that position in their existing sibling order
- **AND** every source row remains dimmed with one external block insertion marker
- **AND** the floating preview contains exactly one chip showing the grabbed coordinator's own numbered badge and name, without stacked rows or a chain
- **AND** the active space and running terminals are unchanged

#### Scenario: Coordinator-origin chip
- **WHEN** the user starts dragging the coordinator row of an attached pair
- **THEN** the single floating chip shows that coordinator's numbered badge and name with the same resolved fill as its sidebar row
- **AND** cancellation retains that chip identity through its return and fade

#### Scenario: Fleet-origin chip
- **WHEN** the user starts dragging an attached child row
- **THEN** the single floating chip shows the child's own native number and name with the coordinator's resolved badge colour, matching its sidebar badge
- **AND** only that child dims and the insertion marker stays among its siblings; the preview does not substitute the coordinator, show a chain or use the child's independent saved colour
- **AND** cancellation retains that chip identity through its return and fade

#### Scenario: Drop beside another linked pair
- **WHEN** a coordinator block or an ordinary space is dropped on a member of another linked block
- **THEN** the destination resolves to an edge of that block rather than between its members
- **AND** a child-origin gesture cannot join or move that other block

#### Scenario: Cancellation or relationship changes
- **WHEN** a gesture is cancelled, a member disappears, completed verification changes the displayed relationship, or attachment is disabled before release
- **THEN** no stale block or sibling move is committed
- **AND** cancellation never activates the grabbed row

#### Scenario: Native move acknowledgements fail
- **WHEN** the host does not acknowledge a public ordering command or captured membership changes during a multi-command move
- **THEN** the app stops the remaining sequence and reports the failure or uncertain result
- **AND** it does not restore an old whole document or persist a retry for a later session

#### Scenario: Ordinary spaces and worktrees
- **WHEN** attachment is off or a dragged space has no displayed current or remembered link
- **THEN** existing same-machine independent reorder behavior is preserved
- **AND** its single preview chip retains that space's own numbered badge, independent colour and name
- **AND** repository discovery does not regroup unrelated worktree spaces

#### Scenario: Remembered link before background verification
- **WHEN** exact remembered space identities exist and attachment is enabled while verification is pending, failed or expired
- **THEN** the coordinator can move the displayed block and a child can move only within its displayed sibling group without awaiting Crew status
- **AND** this permission covers only native space ordering, not tab or terminal movement, worker navigation, messaging or coordinator colour writes

#### Scenario: Sibling boundary and singleton
- **WHEN** a child is dragged above its first sibling, below its last sibling, toward its parent, outside its coordinator or toward another machine
- **THEN** the insertion target is clamped within its original siblings or the gesture cancels without a write
- **AND** a coordinator with only one child offers no effective child reorder, and no gesture reparents a child

#### Scenario: Persistence numbering and connectors
- **WHEN** a sibling reorder is acknowledged and the app subsequently restarts
- **THEN** native saved space order restores the chosen sibling order without a separate portable child-order preference
- **AND** native shortcut numbers, expanded and compact badge order, and last-child connector placement follow that acknowledged order
- **AND** selection remains on the same native space and coordinator dragging retains the new sibling order

### Requirement: Aligned space worktree markers
Expanded Spaces SHALL retain plugin tags at the existing trailing tag edge after ahead/behind counts and worktree markers. Untagged worktree markers SHALL retain the machine-header chevron axis. Nested child indentation and parent disclosure SHALL NOT remove metadata or add chain icons. Worktree visibility and rename behavior SHALL remain unchanged.

#### Scenario: Ordinary and attached worktree rows
- **WHEN** local or remote machine groups show ordinary worktree spaces or a connected child with a worktree marker and no plugin tags
- **THEN** worktree markers stay on the machine-chevron axis at the existing right inset
- **AND** the child badge and connector remain at their nested left position without moving trailing markers

#### Scenario: Worktree marker beside plugin tags
- **WHEN** a worktree row has Crew or unrelated plugin tags
- **THEN** metadata order remains name, ahead/behind counts, worktree marker and tags, with no chain slot
- **AND** only the connected block's coordinator shows Crew, unrelated tags keep their tooltips and relative order, and a child's unrelated tags remain
- **AND** the final tag retains the ordinary tag-only right edge, while attachment-off rows retain their independent order

#### Scenario: Hidden marker and renaming
- **WHEN** worktree icons are switched off or a row is renamed
- **THEN** its worktree marker is hidden under existing rules
- **AND** the worktree switch does not hide the child connector or numbered badge, while editing suppresses that row's ordinary tags and nonediting controls
- **AND** visible tags retain their trailing edge and rename still captures the clicked native space

### Requirement: Stable verified fleet presentation during refresh
Fleet presentation SHALL use a bounded host-local last-verified pair record independently of fresh action authority. With attachment enabled, exact remembered native space identities SHALL restore the first render before verification completes. Disablement SHALL hide but preserve memory. Failed, slow or abandoned reads SHALL retain it. Completed contradictory evidence or confirmed missing spaces SHALL clear or replace memory. Remembered presentation SHALL NOT grant fresh operational authority.

#### Scenario: Successful refresh cycle
- **WHEN** delayed status refresh from Git or Spaces verifies the same pair
- **THEN** every intermediate expanded projection retains the nested block, truthful numbered badges and coordinator colour, coordinator-only Crew pill and current parent fold state
- **AND** there is no intermediate independent-colour, detached-position, chain-icon or duplicate-Crew frame

#### Scenario: Unrelated model and focus changes
- **WHEN** unrelated spaces, tabs or panes are added, removed, renamed, reordered or selected on either machine, or focus/relay/Git refresh occurs
- **THEN** no detached projection of the verified pair appears
- **AND** binding invalidation depends on pair identities, coordinator home/owner and adoption facts, not unrelated topology
- **AND** pending or successful same-binding refreshes preserve child nesting and fold state

#### Scenario: Failed or timed-out refresh
- **WHEN** a previously verified pair's read fails, is malformed, times out or expires without completion
- **THEN** remembered presentation remains while both native spaces exist until completed contradictory evidence or feature disablement
- **AND** elapsed time alone does not detach the pair, including long outages
- **AND** memory remains bounded to exact machine/space/home identities with at most one verified pair per known machine, never action authorization

#### Scenario: Completed relationship change
- **WHEN** a completed successful read establishes missing ownership or a different valid pair
- **THEN** the prior attachment and invalid remembered identity are removed or replaced atomically without a temporary unknown publication
- **AND** late older results cannot resurrect it or apply its fold state to a different pair

#### Scenario: No verified history
- **WHEN** first verification is pending, fails or is ambiguous with no valid memory
- **THEN** no pairing is inferred from names, role hints or an unverified snapshot

#### Scenario: Restart, mod reload or layout switch
- **WHEN** both remembered native spaces still exist after restart, reload, update or layout change with attachment enabled
- **THEN** the first available space frame restores their nested block, numbered badges with coordinator colour, coordinator-only Crew pill and saved parent disclosure before verification completes
- **AND** background verification can replace or disprove the pair without an intermediate detached frame
- **AND** persisted identity contains no reports, task records, PR inventory, credentials or transcripts and is not portable

#### Scenario: Relevant identity changes during a read
- **WHEN** owner/home or adoption evidence changes while verification is pending
- **THEN** fresh actions lose eligibility immediately but remembered presentation remains until completion
- **AND** missing native space identities or explicit disablement detach immediately rather than leaving ghost children

#### Scenario: Disable and restore remembered pairing
- **WHEN** attachment or Crew is switched off and on while both remembered spaces exist
- **THEN** off hides nesting immediately without erasing pair memory, and on restores the nested picture and its local fold state before any read completes
- **AND** verification refreshes authority independently of that picture

#### Scenario: Remembered space is absent
- **WHEN** an exact remembered native space is missing from the current snapshot
- **THEN** no attached ghost row or name-based substitute appears
- **AND** authoritative ready-layout absence clears invalid memory outside render, while an unready remote snapshot alone does not erase it

### Requirement: Independent attached-space identity and tags
A coordinator and all its connected children SHALL remain independently selectable native spaces with distinct tabs and terminals. Expanded blocks SHALL show Crew only on the coordinator before its far-right chevron, retain unrelated plugin tags and show no chain icons. Child presentation/folding SHALL NOT grant native operations or replace captured targets.

#### Scenario: Attached row selection and tags
- **WHEN** a verified coordinator and fleet are attached in Spaces
- **THEN** selecting either targets its own native space without moving tabs or terminals
- **AND** child indentation and connectors coexist with ordinary selected/inactive name treatment
- **AND** the coordinator's Crew label uses Agents machine-label styling and retains its tooltip before the disclosure chevron at the far right, while the child has no Crew label or chain icon
- **AND** unrelated plugin tags remain on both rows with existing metadata order and tooltips

#### Scenario: Attachment removed
- **WHEN** attachment is disabled or a relationship is authoritatively broken
- **THEN** separate native identities and ordinary plugin tag rules remain without inherited child colour, connectors, chains or parent disclosure
- **AND** disabling Crew hides its tags without closing or moving either space

### Requirement: Live fleet attachment preference propagation
Changes to the fleet attachment switch SHALL propagate in the next render while Settings remains open. Enablement SHALL immediately show a valid remembered pair and start background verification; without memory it SHALL attach only after successful first verification. Disablement SHALL immediately hide attachment without erasing remembered identity. Local and ready remote groups SHALL obey the same rule without granting unverified operational authority.

#### Scenario: Enable while Settings remains open
- **WHEN** attachment is enabled with Settings open and both spaces of a remembered same-machine pair exist
- **THEN** the next render shows the coordinator and its indented child, subject to saved disclosure, with truthful numbers, coordinator colour and coordinator-only Crew before a read completes
- **AND** background verification starts without waiting for close or another interaction
- **AND** Settings, native order, focus, tabs and terminals remain unchanged

#### Scenario: Disable while Settings remains open
- **WHEN** attachment is disabled with Settings open and an attached pair visible
- **THEN** independent order returns immediately with native numbers, independent tag rules and the fleet's own saved badge colour
- **AND** nesting and parent disclosure disappear without another event and pair memory remains available

#### Scenario: Verification still pending or unavailable
- **WHEN** enablement has no valid previously verified identity
- **THEN** no relationship, inherited colour or child connector is fabricated before success
- **AND** failed or ambiguous verification leaves independent rows

#### Scenario: Disable before verification completes
- **WHEN** attachment is enabled and disabled while its verification is pending
- **THEN** the superseded reply cannot reattach or overwrite remembered identity after disabling
- **AND** a later enable can restore valid memory and initiate current verification with Settings still open

#### Scenario: Repeated verified off/on cycles
- **WHEN** a verified pair is repeatedly toggled with immediate, one-second or fifteen-second off intervals
- **THEN** off immediately restores independent presentation and on restores valid nesting and local disclosure in the same render while verifying
- **AND** no freshness, transport latency or abandoned-reader wait delays memory restoration
- **AND** ready remote groups restore their own same-machine pairs independently

#### Scenario: Older reply after a newer toggle
- **WHEN** a pre-toggle reply arrives before or after the current successful reply
- **THEN** it cannot replace binding, presentation, verification age, remembered identity or retry state
- **AND** discarding it cannot delay or erase the current result

#### Scenario: Large verification response and interrupted processing
- **WHEN** a valid supported response of up to one MiB arrives during enablement
- **THEN** bounded processing publishes its pair without watchdog interruption or dependence on closing Settings
- **AND** abandoned processing is replaced by the existing lifecycle within the next two-second recovery interval rather than the transport lease
- **AND** commands remain bounded, superseded replies cannot publish, and interruption never erases remembered presentation

#### Scenario: Pretty-printed large legacy status
- **WHEN** legacy status emits a supported response up to one MiB and 4096 tasks over tens of thousands of lines
- **THEN** collection and field projection complete within the normal allowance without a format-induced timeout
- **AND** cost grows with input bytes, lines and task count rather than repeatedly copying accumulated output

#### Scenario: Other Spaces switches
- **WHEN** either last-tab preference changes with Settings open
- **THEN** subsequent close actions and empty-space reconciliation see it without waiting for dialog close
- **AND** confirmation, process-exit and automatic-space exceptions remain unchanged

### Requirement: Quiet Core apply footer
Custom Settings → Core SHALL keep its pre-Apply hint unchanged while applying and restarting, without duplicating runtime progress in the footer. The Status row SHALL retain runtime progress and failures SHALL remain visible in the existing page error area. The footer SHALL retain its geometry through completion, with an empty hint and disabled Discard/Apply when no changes remain.

#### Scenario: Idle and pending edits
- **WHEN** Core Settings is idle with no pending changes
- **THEN** its reserved footer hint is empty and Discard/Apply are disabled
- **AND** a pending permission change shows “Apply restarts core with all agents.”, while a sign-in-only edit shows “Unapplied changes”

#### Scenario: Applying settings before restart
- **WHEN** the user clicks Apply and the settings save is still pending
- **THEN** controls and Discard/Apply are disabled and the pre-Apply hint stays unchanged
- **AND** the footer does not show Applying, Starting, Stopping or Restarting

#### Scenario: Core restart in progress
- **WHEN** the permission apply operation is restarting Core
- **THEN** the Status row shows Restarting and the footer keeps the pre-Apply hint
- **AND** the reserved hint area and action buttons do not change position or dimensions

#### Scenario: Successful apply
- **WHEN** fresh runtime facts confirm the operation has completed with no remaining edits
- **THEN** the footer hint becomes empty and Discard/Apply stay disabled in the same positions
- **AND** the Status row shows the actual runtime state

#### Scenario: Failed or indeterminate apply
- **WHEN** applying fails or its outcome is unknown
- **THEN** the existing page error area still reports the failure or unknown outcome
- **AND** the footer does not substitute progress or error text for the pending-change hint
- **AND** unknown outcomes remain protected against duplicate submission

### Requirement: Verified Core control recovery
After apply, Core Settings SHALL restore eligible runtime controls as soon as fresh runtime facts confirm Running and no operation or inspection remains active. Cached Running facts SHALL NOT authorize controls during reconciliation. Completion SHALL NOT leave a permanent disabled state, and offline, unsupported and unknown-permission guards SHALL remain intact.

#### Scenario: Delayed post-restart inspection
- **WHEN** a restart has completed but the required fresh runtime inspection has not finished
- **THEN** the page retains truthful transition or checking feedback and keeps unsafe controls disabled
- **AND** cached Running facts do not imply that the post-restart state is already verified

#### Scenario: Fresh Running result
- **WHEN** post-restart inspection returns supported, reachable, signed-in Running facts with known permissions and no pending operation
- **THEN** Permissions, the sign-in toggle, Stop and Reboot are enabled immediately without another timer or manual refresh
- **AND** Discard/Apply remain disabled if there are no pending edits

#### Scenario: Different machine or failed verification
- **WHEN** the user changes machines during completion or verification fails
- **THEN** completion cannot enable another machine's controls or grant permission from cached facts
- **AND** existing error and offline behavior is preserved

### Requirement: Connected space parent disclosure
Expanded connected coordinators SHALL show a far-right chevron aligned with machine headers, default expanded. Both expanded and collapsed coordinators SHALL show their connected child-space count on a fixed inner column without shifting Crew. Disclosure SHALL remain local, identity-scoped and nonportable, without changing native selection, shortcuts, paired reorder or compact membership. Only explicit disclosure actions SHALL open collapsed parent spaces, computer groups or Agents groups.

#### Scenario: Parent toggle and collapsed count
- **WHEN** the user activates the coordinator's fold control
- **THEN** all that parent's child rows toggle together without starting drag, selecting a different space or making discovery reads
- **AND** the chevron glyph axis, hit target and hover bounds match the machine header in both states
- **AND** Crew precedes count then chevron in both states, with Crew and count retaining their horizontal positions
- **AND** the count excludes the coordinator and counts connected spaces, not agents, tabs or tasks

#### Scenario: Keyboard navigation to a hidden child
- **WHEN** native keyboard or external navigation selects a child hidden by a collapsed parent
- **THEN** the parent remains collapsed and unselected, with no proxy indicator or change to the native target or shortcut mapping
- **AND** explicit folding does not itself select the parent, and disclosure controls remain separate from row selection and reorder

#### Scenario: Navigate from a collapsed coordinator to a child agent and back
- **WHEN** the person collapses a coordinator, selects its row and then selects an agent in a child project from Agents
- **THEN** the child becomes active without opening the coordinator or highlighting it in Spaces
- **AND** returning to the coordinator selects only its row and leaves its children hidden

#### Scenario: Saved folds across navigation and restart
- **WHEN** a tab, shortcut, palette action, notification click or focus change from Core targets a member of a collapsed space, computer or Agents group
- **THEN** the target receives focus and each group retains its own saved state across navigation and App restart
- **AND** activating the relevant disclosure control by pointer or keyboard, or an existing Expand all command, reveals the corresponding rows without changing focus to the parent

#### Scenario: Computer remains folded during other operations
- **WHEN** a folded computer reconnects or a rename is requested for a space hidden in that group
- **THEN** the computer remains folded and no invisible editor receives input

#### Scenario: Reorder a collapsed connected block
- **WHEN** the user drags the collapsed parent within its machine group
- **THEN** all hidden children move with the parent through acknowledged same-machine block operations
- **AND** expanding restores every child's identity and truthful number, while cancellation or changed captured membership commits no stale move

#### Scenario: Remote pair and invalid cross-machine link
- **WHEN** ready remote groups contain valid same-machine pairs or a candidate points across machines
- **THEN** valid pairs nest and fold independently inside their own machine group
- **AND** a cross-machine candidate stays independent under its own machine header without a cross-group connector, fold or move

### Requirement: Connected space badge and connector anchors
Expanded Spaces and Agents SHALL share a continuous stem under the parent icon centre and a 24px indent aligning each child icon with the parent label. Intermediate branches SHALL continue the stem; the last SHALL turn with a 6px radius. Both SHALL use the Agents 1.5px theme input stroke and 4px gap before the child icon. Geometry SHALL scale with zoom without changing native numbering, selection, compact membership or whole-block reorder.

#### Scenario: Expanded connected row at supported zoom
- **WHEN** a coordinator and one, two or three children are shown at 100% or 130% zoom
- **THEN** the connector runs down from the horizontal centre of the parent badge and across toward the child badge
- **AND** the left edge of the child numbered badge aligns with the left edge of the coordinator name, rather than sitting farther right
- **AND** all badges retain ordinary size and native shortcut numbers, shared parent colour, selected/inactive text, hover and row heights
- **AND** intermediate children connect to the continuing stem and only the last child has the final rounded corner; removing a sibling updates the last-child corner without breaking continuity

#### Scenario: Nested children and sidebar states
- **WHEN** either list shows one or several children, including nested agents, in light or dark themes at 100% or 130% zoom
- **THEN** each level uses the same anchors and gap, and ancestor stems continue past descendants only where another sibling follows
- **AND** selection and hover leave connectors in place, long names truncate without moving counts, times or status dots, and row heights and icons stay unchanged
- **AND** collapsing the parent hides its children and their lines without changing count behaviour

### Requirement: Multiple connected project spaces
One coordinator SHALL support multiple validated same-machine project children through the existing contribution boundary, including legacy single-child links. Children SHALL retain native targets and shortcut numbers. Coordinator drags SHALL move the whole block in saved sibling order; child drags SHALL affect only siblings. Captured membership and acknowledgements SHALL be revalidated. Ambiguous ownership, cross-machine links and uncertain outcomes SHALL fail closed without replay.

#### Scenario: One, two and three project children
- **WHEN** validated contributions identify one, two or three children under one coordinator
- **THEN** all appear under that coordinator with shared connector anchors, independently selectable native numbers, and one parent fold hiding all children with the child-space count visible in both expanded and collapsed states
- **AND** selecting any hidden child leaves the parent collapsed and unselected without selecting another child or remapping shortcuts
- **AND** validated project children show the supplied safe repository display name rather than a task worktree basename or placement project key, while explicit user-renamed space titles take precedence

#### Scenario: Combined and project populations
- **WHEN** legacy combined workers, placement-v1 project workers or both coexist for the same verified home
- **THEN** every exact same-machine native space is connected after validating task identity and placement labels, without changing crew.home or inferring links from names
- **AND** unsupported placement versions, mismatching authoritative projects or automatic IDs, conflicting same-child names, unsafe display names, wrong adoption IDs and cross-machine members do not establish a link

#### Scenario: Repository display name differs from project identity
- **WHEN** exact task, home, owner and native membership validate a per-project child whose safe repository display name differs from its authoritative placement project key
- **THEN** the name is accepted as display metadata without changing the project-derived automatic space ID or granting identity from the name
- **AND** legacy registered-name captions and directory-cased or dot-prefixed repository captions remain supported

#### Scenario: Internal repair named core beside an application project
- **WHEN** a verified home contains an application project child and an internal repair with task project crew:self, placement project crew:self, canonical self space ID and safe display name core
- **THEN** both children remain connected to their coordinator with count two and one parent disclosure
- **AND** the coordinator retains its verified recorded task-PR context rather than probing its non-repository working directory
- **AND** the legacy internal caption crew and a validated repair sharing placement project crew remain compatible

#### Scenario: Restored repository-named children
- **WHEN** verified repository-named child identities are restored after a mod reload or a preference off/on cycle
- **THEN** their safe display metadata survives validation and remembered nesting returns under the existing presentation rules
- **AND** remembered names do not grant fresh Git, worker navigation or colour authority before current verification

#### Scenario: Mixed generations within one combined space
- **WHEN** a valid same-home combined native space contains legacy workers and placement-v1 combined workers, including when the fleet view omits task projects
- **THEN** that single child remains connected after exact membership validation, with one connector and Crew only on its coordinator
- **AND** a change in the child's directory-derived title does not detach it or remove the coordinator's eligible task PRs

#### Scenario: Mixed combined fleet switched off and on
- **WHEN** the preference is switched off and on with Settings still open for a valid local or ready remote mixed combined fleet
- **THEN** off immediately hides nesting and revokes task inventory, while on immediately restores valid remembered presentation and starts current verification through the recurring Spaces owner
- **AND** without remembered identity, only successful current verification attaches the child and enables task PR reads; pending verification shows ordinary coordinator Loading rather than Not a git repository
- **AND** no dialog close, unrelated topology event, prior-toggle inventory or pre-toggle reply is required or accepted to complete the current binding

#### Scenario: Drag any member or change membership
- **WHEN** the parent or any child is dragged within its machine group
- **THEN** the parent moves the whole coordinator-first block in saved sibling order, while a child moves only among that parent's children without splitting another block or selecting/moving terminals
- **AND** the preview keeps the grabbed row's own number/name, and cancellation, changed captured child membership or concurrent native order stops further commands without replay

#### Scenario: Unsupported or ambiguous contribution
- **WHEN** project child identity is unverified, multiply owned, cross-machine or structurally unsupported
- **THEN** no inferred nesting or stale operational authority is granted from project names, and legacy valid single-child identities remain supported

#### Scenario: Existing Agents and compact rail
- **WHEN** the shared connector or fold primitives are used by Agents, or Spaces switches into compact rail
- **THEN** Agents uses the same connector placement and style as expanded connected Spaces and retains its collapsed-count behavior
- **AND** compact Spaces retains the coordinator and every independently selectable child badge in saved sibling order without connector, Crew label, parent disclosure or new dragging

### Requirement: Shared sidebar trailing grid
Spaces and Agents SHALL share trailing label and disclosure/status rails without changing native row semantics. Spaces SHALL show lowercase `crew` in plain Agents machine-label style with its tooltip: before count/disclosure with children, at the machine-chevron column without empty rails otherwise. Counts, machine plus and rename approve SHALL share an inner axis; chevrons and rename cancel an outer axis. Terminal Crew SHALL remain unchanged.

#### Scenario: Expanded and collapsed coordinator metadata
- **WHEN** a coordinator with connected children is shown expanded or collapsed in a local or remote group
- **THEN** its role text reads `crew` on the same label rail and the child count stays visible on the same inner column before the chevron
- **AND** machine-header plus, connected child count and space-rename approve are centred on the same inner axis, while all Spaces chevrons and rename cancel share the outer axis
- **AND** labels are regular 12px dim text without fill, border or pill padding; unrelated tags retain their existing styling and metadata order
- **AND** previous Spaces references to Crew pills describe the Crew role label, whose presentation remains this plain-label contract with lowercase visible text

#### Scenario: Long names and zoom
- **WHEN** long space or machine names are shown at default or narrow expanded-sidebar widths at 100% or 130% zoom with one or several connected children
- **THEN** names truncate without moving the fixed trailing columns, overlapping labels/counts or displacing connectors and numbered badges
- **AND** row height, selection, hover, compact rail, native shortcuts and captured whole-block reorder remain unchanged

#### Scenario: Missing role or children
- **WHEN** a space has no Crew role label or no connected children
- **THEN** no role label or child count is fabricated and ordinary tag, worktree, hover, selection and truncation behavior remains unchanged
- **AND** Agents retains its existing numeric rail and collapsed-count behavior

#### Scenario: Crew label without child controls
- **WHEN** a space row has a crew label but no child spaces, or combined view is off
- **THEN** the label sits at the right with its text right edge on the machine-header chevron column at both 100% and 130% zoom
- **AND** absent count and disclosure reserve no empty rails; when real child controls exist, Crew stays immediately before them in its existing inner column

#### Scenario: Sidebar-only casing
- **WHEN** the same coordinator is represented in Spaces and a terminal-pane header
- **THEN** its Spaces role text is `crew` while the terminal-pane badge remains `Crew`
- **AND** the sidebar casing does not rename plugin identity, alter role authority, change unrelated labels or rewrite shared tag contributions

### Requirement: Space rename trailing alignment
Inline space rename SHALL retain 24px action buttons and a 4px input-to-actions gap shared with tab rename. Its inter-button gap SHALL use the shared trailing-tool spacing. Cancel SHALL occupy the machine-chevron axis on every space row, replacing coordinator disclosure while editing. Confirm SHALL share the machine-plus and child-count axis to its left. Editing SHALL retain captured target, full initial selection and existing Enter, Escape and blur behavior.

#### Scenario: Parent child and ordinary inline editors
- **WHEN** rename opens on a coordinator, child or ordinary space
- **THEN** the Cancel target shares the machine/coordinator chevron centre and 24px hover bounds with the sidebar's 8px outer gutter preserved
- **AND** Confirm uses the shared adjacent-tool gap on the machine-plus and child-count axis, the input ends 4px before Confirm, and ordinary tags/count/disclosure are suppressed while editing
- **AND** Enter saves only the captured space, Escape or blur cancels unchanged, and repeated rename does not reset an existing draft or selection

### Requirement: Global project-space switch in Spaces settings
Enabled Crew SHALL contribute one standard Spaces row immediately below Connect fleet space to coordinator, titled Separate space per project. Its switch SHALL show global Herdr intent: absent/off means combined; on means per-project. Title and description SHALL have no per-machine wording. Existing row, toggle and badge presentation SHALL be reused.

#### Scenario: Standard row and wording
- **WHEN** Spaces settings renders with Crew enabled
- **THEN** the row appears directly below Connect fleet space to coordinator
- **AND** its description is Give each project its own space under the coordinator for new work; running agents stay where they are.
- **AND** the row uses neighboring settings geometry with no new visual pattern or machine selector

#### Scenario: Intent remains global
- **WHEN** homes disagree about mode or the selected machine or coordinator changes
- **THEN** the switch retains the same saved intent rather than displaying the first returned home mode
- **AND** turning fleet attachment off does not change or pause this independent Crew policy

#### Scenario: Restart and preference round trip
- **WHEN** Herdr restarts or its existing preferences are exported and restored
- **THEN** the one boolean intent survives and missing intent defaults off
- **AND** target homes, observations, pending work and errors are excluded from portable preferences
- **AND** runtime application status is rechecked rather than restored as confirmed success

#### Scenario: Crew disabled
- **WHEN** Crew is disabled and later re-enabled
- **THEN** its row hides and new policy work stops while disabled
- **AND** re-enablement restores the same intent and resumes eligible reconciliation

### Requirement: Capability-aware global switch availability
Separate space per project SHALL show saved on/off intent without routine checking, pending or success lines. It MAY be disabled during bounded background application. Only completed unsuccessful application or confirmed unreachability SHALL produce one short line per affected machine. Unsupported Crew SHALL disable the switch without guessing a version requirement. Partial success SHALL NOT imply complete application or erase another machine's failure.

#### Scenario: Installed Crew lacks the capability
- **WHEN** an inspected target machine's installed Crew cannot advertise worker-space-local-set version 1
- **THEN** the switch is disabled with one short Crew-support reason naming that machine
- **AND** existing intent remains visible and unchanged, with unsupported targets not counted as applied
- **AND** no install, update, ownership workaround or unsupported setter is attempted

#### Scenario: One refused home or offline machine
- **WHEN** one capable home matches intent but another attempt finishes refused, fails or cannot reach its machine
- **THEN** the row preserves intent and shows one concise failure line naming each affected machine, using the existing row styling without Pending or progress badges
- **AND** multiple failed homes on the same machine are summarized once, while successes produce no line
- **AND** no optimistic global success, rollback of intent or raw command dump is shown

#### Scenario: Off, on and unresolved presentation at both zooms
- **WHEN** synthetic native fixtures render off, on, applying and completed refusal states at 100% and 130%
- **THEN** the title, description, standard switch and any concise failure line remain legible without overlap or overflow
- **AND** normal application and success show no machine status lines and fixtures do not alter real Crew configuration or running coordinators

#### Scenario: Bounded application and interrupted continuation
- **WHEN** supported reachable homes are being updated, including after a slow or interrupted callback or a retired request
- **THEN** the existing lifecycle resumes eligible reconciliation after the finite command allowance without another click or closing Settings
- **AND** optional toggle disablement ends when the attempt settles rather than remaining latched forever
- **AND** an uncertain setter remains serialized through its transport bound and requires readback before another write; hidden progress never fabricates success

### Requirement: Consistent workspace inline rename presentation
Tab and space inline rename SHALL share field and action presentation: button and icon sizes, field-to-action and inter-action gaps, vertical centring, hover and focus treatment. Entering rename SHALL preserve row height and limit tab width growth to the editable field and required actions. Visual unification SHALL NOT change captured targets, native input ownership or save/cancel behavior.

#### Scenario: Default and narrow rename layouts
- **WHEN** a tab or space enters inline rename at default or narrow widths
- **THEN** both editors show the same-sized field, check and cancel controls with identical icons, gaps, vertical alignment, hover and focus styling
- **AND** fields shrink or tabs use their existing scrolling/expansion behavior without overlapping or clipping the action controls, changing row height or adding unnecessary tab-width growth

#### Scenario: Rename completion and cancellation
- **WHEN** the user submits, cancels, presses Escape or blurs a tab or space inline editor
- **THEN** the original owner-bound save, cancel and focus-restoration rules still apply without terminal input or unintended drag
- **AND** sidebar agent rows retain their existing behavior without gaining a new rename feature

### Requirement: One held right-sidebar context
The header pin SHALL hold one sidebar source and view across agents and spaces until unpinned. Changing Files or Git while pinned SHALL change only the held view. Unpinning SHALL resume following the current native selection with the ordinary shared panel choice. Pinning SHALL NOT focus or mutate any agent, terminal, tab or space.

#### Scenario: Switch views after navigating away
- **WHEN** Files is pinned for agent A, agent B in another space is selected and Git is chosen from the sidebar title
- **THEN** Git uses A's captured source and remains pinned rather than adopting B
- **AND** choosing Files again retains A's captured folder

#### Scenario: Unpin from another agent
- **WHEN** the sidebar is held for A and the user unpins while B is selected
- **THEN** the sidebar releases A and follows B using the ordinary shared view and visibility
- **AND** it does not select A, restore an old per-tab pin or alter either agent

#### Scenario: Close and reopen while pinned
- **WHEN** the person closes a pinned sidebar, navigates elsewhere and reopens it with the existing sidebar toggle
- **THEN** the pin and held source remain, while visibility changes explicitly
- **AND** no new control, information message or option is added

#### Scenario: Source directory changes after capture
- **WHEN** the original terminal changes directory while the sidebar is pinned
- **THEN** the held directory does not follow that change or the newly selected agent
- **AND** existing Refresh and live data updates remain scoped to the held source rather than producing a static screenshot

### Requirement: Session-only sidebar pin and compatibility
The held sidebar context SHALL exist only in the running app session, excluded from durable and portable preferences. Restart SHALL begin unpinned and follow the current agent. Legacy per-tab choices SHALL migrate without inventing a held source. Unknown future formats SHALL remain untouched and SHALL NOT enable pin changes.

#### Scenario: Restart with a valid source
- **WHEN** the app restarts after a sidebar was pinned, even if its source identities still exist
- **THEN** the pin starts unpressed and the sidebar follows the current agent
- **AND** no held context, rendered inventory or read/action authority is restored

#### Scenario: Old per-tab state
- **WHEN** the app encounters the previous per-tab view and visibility records that contain no captured content source
- **THEN** it preserves their shared default and initializes the new single pin as unpressed
- **AND** it does not pick an arbitrary old pin or infer an agent from current selection

#### Scenario: Missing or disconnected source
- **WHEN** the held source disappears or its machine becomes unavailable
- **THEN** the sidebar never substitutes the currently selected agent or another machine with a matching local identifier
- **AND** existing unavailable, last-good or empty behavior applies without new pin-specific messages, and Unpin remains available

### Requirement: Agents group headers are single toggles
Each Agents group header SHALL be one focusable whole-row toggle with correct expanded/collapsed accessibility state. Its chevron SHALL only indicate disclosure, with no separate hover, pressed treatment, pointer target or focus stop. Existing row hover, folding, counts, status indicators and geometry SHALL remain. Spaces disclosure controls SHALL remain unchanged.

#### Scenario: Chevron hover and activation
- **WHEN** an expanded or folded Agents group header is hovered over its label, count or chevron at 100% or 130% zoom
- **THEN** only the existing whole-header hover treatment appears, with no chevron square background or separate pressed treatment
- **AND** clicking anywhere on the header toggles that group exactly once and changes the indicator direction without selecting an agent or changing membership, count or ordering

#### Scenario: Keyboard disclosure
- **WHEN** the user navigates to an Agents group header by keyboard
- **THEN** the header is one focusable toggle whose accessible state reflects whether the group is expanded or collapsed
- **AND** Enter or Space toggles that group exactly once and updates its accessible state, while the chevron has no independent focus stop or action

#### Scenario: Existing header and compact behavior
- **WHEN** the user activates the rest of a group header or switches Agents into its compact rail
- **THEN** ordinary header folding remains available and the compact rail gains no group-header controls
- **AND** numeric/status rails, child-agent folding, sidebar gutters and row heights retain their existing geometry

#### Scenario: Separate Spaces controls remain distinct
- **WHEN** the user hovers or activates a connected-space row or its separate chevron
- **THEN** the row still selects its native space while the chevron independently folds its children with its existing square-hover treatment
- **AND** Spaces machine headers, their controls and all other panes retain their existing behavior

### Requirement: Independently visible Spaces Crew labels
Spaces' Show icons menu SHALL include a Crew label toggle only while Crew is enabled, using the existing checked menu-row treatment and defaulting on. Its saved choice SHALL affect only Crew labels in Spaces, not terminal-pane badges, unrelated tags, fleet attachment, counts, disclosure, selection or Crew operations.

#### Scenario: Default and toggled label
- **WHEN** Crew is enabled and no visibility preference exists
- **THEN** Show icons contains a checked Crew label entry after Machine status and Worktree icon, and eligible space rows show their existing lowercase crew label
- **AND** clicking the entry hides or restores only those labels in the next render, updates its check and keeps the menu open like the existing entries

#### Scenario: Hidden labels retain workspace behavior
- **WHEN** Crew labels are hidden on attached or independent local or remote space rows
- **THEN** numbered badges, child connectors, counts, parent chevrons, selection, worktree metadata and unrelated plugin tags retain their existing behavior
- **AND** terminal-pane Crew badges and all verification, grouping and task behavior remain unchanged

#### Scenario: Disable and restore
- **WHEN** Crew is disabled and later enabled again
- **THEN** its Show icons entry is absent while disabled and returns with the prior saved visibility choice when enabled
- **AND** disabling does not erase that choice or alter Machine status and Worktree icon choices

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

### Requirement: Shared header trailing column
Customization-owned sidebar and pane header-type rows SHALL derive trailing slot width, panel-inner-edge inset, icon centre line and adjacent trailing-tool spacing from one shared definition. Present trailing icons SHALL share that panel-relative centre line across surfaces, with existing glyph sizes and hit targets preserved. This SHALL apply at 100% and 130% zoom in compact and expanded layouts without creating absent controls.

#### Scenario: Sidebar and pane headers
- **WHEN** Spaces and Agents headings show options controls, machine rows show plus/disclosure, connected-space rows show count/disclosure, agent-group rows show count/disclosure, or Custom terminal/agent/Start/file pane headers show their tools
- **THEN** their rightmost glyph centres have the same inset from their respective panel inner edges
- **AND** Files and Git header Close, Git's Open/Closed three-dots options control and repository disclosures use that same inset
- **AND** the customization-owned workspace brand header and shared modal title rows derive their trailing icon placement from that definition too, while modal body margins and heights remain unchanged
- **AND** Git stages use a local derived exception that halves the stage-to-row-right-edge gap rather than ending on the icon axis, without moving any header control
- **AND** adjacent tools and numeric controls derive their placement from the same shared spacing, without changing counts, ordering, actions, hover/focus/busy treatments or hit-target sizes

#### Scenario: Compact and expanded layouts
- **WHEN** a panel becomes compact, a machine/repository/group folds or a pane splits or maximises
- **THEN** every still-present trailing header control follows the same panel-inner-edge-relative contract at both zoom levels
- **AND** compact presentations that intentionally omit a heading, count or disclosure do not gain an empty placeholder or new action
- **AND** connected-child ordering, native selection, reveal/pagination and drag behavior remain unchanged

#### Scenario: One adjustment reaches every consumer
- **WHEN** only the shared trailing inset or spacing is changed
- **THEN** complete-renderer geometry for each sidebar heading, machine, connected-space, agent group, Git header/tab/repository, pane header, workspace brand header and shared modal header changes by the derived common amount
- **AND** the Git stage trailing inset derives its reduced-gap exception locally without replacing or changing that shared definition
- **AND** nested gutters and differently sized 24px/28px targets cannot retain independent hardcoded centre lines
- **AND** borders and outer highlight gutters do not change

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

### Requirement: Compact sidebar item highlight parity
Compact agent and space rows SHALL share the same highlight size, corner radius, panel-relative horizontal position and inset in both selected and hovered states. Number, badge and status content SHALL retain existing behavior. Geometry SHALL remain aligned at supported zoom levels without altering expanded rows or native selection targets.

#### Scenario: Selected and hovered rail items
- **WHEN** a compact agent or space is selected or hovered at 100% or 130% zoom
- **THEN** their highlight bounds, radius and panel-relative horizontal inset match
- **AND** single- and double-digit agent labels retain their existing number/status content and captured focus target

### Requirement: Compact machine folding includes new-space action
Folding a machine in the compact sidebar SHALL hide its new-space plus together with its spaces, leaving the machine icon available as the fold toggle. Expanding SHALL restore eligible space rows and the plus under existing connection guards. This presentation change SHALL NOT alter expanded-sidebar behavior or create a space.

#### Scenario: Machine with spaces
- **WHEN** a local or connected remote machine with spaces is folded in the compact rail
- **THEN** neither its space rows nor its new-space plus is rendered or interactive
- **AND** activating its still-visible machine icon expands the group and restores both

#### Scenario: Machine without spaces
- **WHEN** a local or connected remote machine without spaces is folded in the compact rail
- **THEN** its plus disappears while its machine toggle remains visible
- **AND** expansion restores the eligible plus without fabricating a space row

### Requirement: Coherent connected-child arrival
With fleet attachment enabled, newly recognized Crew spaces SHALL wait for verified attachment before expanded-row publication, including first workers without saved pairs, for at most three seconds. Verified membership changes SHALL preserve disclosure for the same machine, owner and home. Pending presentation SHALL grant no attachment or action authority. Replacing the coordinator SHALL NOT inherit its predecessor's fold.

#### Scenario: Child added to a collapsed local or remote coordinator
- **WHEN** a collapsed coordinator on this computer or a ready remote machine gains another verified child while selection remains unchanged
- **THEN** the coordinator remains collapsed, only its connected-space count changes, and neither existing nor new children are drawn as siblings
- **AND** expanding afterwards shows each child once with its native number, inherited colour and existing tree connector

#### Scenario: Child membership changes without changing the owner
- **WHEN** an established folded block gains, loses or reorders children for the same machine, coordinator, owner and home
- **THEN** the parent's disclosure choice survives membership changes and reload
- **AND** captured reorder operations still reject changed membership rather than treating fold continuity as move authority

#### Scenario: Recognized worker precedes its verified relation
- **WHEN** an exact machine-qualified worker's native membership and placement identify it as a pending member of an established coordinator home before the current relationship read finishes
- **THEN** its expanded-sidebar row is deferred rather than published as an ordinary sibling during the bounded arrival window
- **AND** successful verification within that window publishes it only in its parent's connected block, subject to that parent's disclosure
- **AND** pending presentation does not count an unverified child or grant nesting, colour writes, worker actions or move authority

#### Scenario: Canonical automatic slot precedes its terminal
- **WHEN** a new exact-machine native space has the established home's canonical adoption-derived automatic ID but its pane or terminal labels are not yet published
- **THEN** expanded Spaces defers that provisional slot within the arrival window without inventing a verified relationship or increasing the child count
- **AND** a status result before terminal publication does not authoritatively classify the slot as unrelated, while explicit incompatible placement prevents provisional deferral
- **AND** matching display names without the canonical native identity do not cause deferral

#### Scenario: First worker without a remembered pair
- **WHEN** a unique live coordinator on this computer or a ready remote machine gains its first canonical Crew automatic space before any child relationship has been saved
- **THEN** the expanded row waits within the same three-second arrival window through separate space, pane, terminal-label and recorded-task publications
- **AND** this applies independently to combined and per-project placement, including the internal self slot, without linking across machines or using display names as identity
- **AND** successful verification within the window makes its first visible expanded row an attached child, never a detached top-level row

#### Scenario: Task address publication follows native creation
- **WHEN** a recognized first or subsequent worker's terminal metadata is visible but the recorded task is still preparing without its terminal address
- **THEN** an incomplete or pre-arrival status result does not prematurely release the provisional expanded row during its arrival window
- **AND** bounded reconciliation can observe the later address without waiting for the normal healthy polling interval or another user action
- **AND** a late obsolete reply cannot release or attach a different candidate

#### Scenario: Bounded unresolved arrival fallback
- **WHEN** a provisional space remains unresolved three seconds after first recognition because metadata is incomplete or verification is unavailable, failed or still busy
- **THEN** its expanded row becomes independently visible on the next runnable lifecycle or render turn, without requiring another click
- **AND** partial labels, retries, repeated renders and refreshes do not renew that budget or repeatedly hide the same released identity
- **AND** later successful verification may attach the visible row, while existing verified children retain their established presentation through uncertainty

#### Scenario: Unknown or refused attachment
- **WHEN** a new space lacks safe pending-member evidence, attachment is disabled, or authoritative verification disproves its proposed relationship
- **THEN** it retains ordinary independent-space behavior under its own machine rather than being hidden or attached based only on a name
- **AND** ambiguous coordinators, conflicting placement and cross-machine identities do not gain a fabricated relationship
- **AND** failed or timed-out verification does not erase existing verified children or fabricate a successful relationship

#### Scenario: Disabled feature and compact navigation
- **WHEN** attachment or Crew is disabled during provisional arrival, or Spaces is shown in its compact rail
- **THEN** disablement immediately bypasses arrival deferral and retains ordinary independent behavior
- **AND** compact presentation always retains every native selection badge and its truthful shortcut number regardless of an expanded-row hold
- **AND** no provisional row hold changes native selection, terminal placement or saved space colours

#### Scenario: Explicit selection of a hidden child
- **WHEN** native navigation selects a connected child hidden by the parent's fold
- **THEN** the child remains the native target and the coordinator remains collapsed, even if selection precedes verified attachment
- **AND** child arrival alone does not unfold the coordinator either

### Requirement: Safe sidebar topology transitions
Spaces and Agents SHALL render intermediate space, pane, terminal and relationship snapshots without exceptions or duplicate row identities. Native numbers and captured targets SHALL remain truthful. Agents SHALL retain its independent grouping and folds, ordered by the full connected-space projection rather than Spaces' currently visible rows.

#### Scenario: Split enrollment publications
- **WHEN** a worker's space, pane, terminal labels and verified relationship arrive in separate updates on a local or remote machine
- **THEN** every intermediate Spaces and Agents render completes with unique row identities and no view rendering error
- **AND** settled Agents groups follow the connected space order even while that coordinator is folded in Spaces

#### Scenario: Parent absent or stale relation
- **WHEN** a parent or child disappears, or an older relationship snapshot settles after a newer topology update
- **THEN** neither sidebar dereferences an absent row or emits the same native space at two depths
- **AND** absent, ambiguous and cross-machine identities grant no attachment or stale actions

#### Scenario: Existing Agents semantics
- **WHEN** Spaces folds or expands a coordinator during worker arrival
- **THEN** Agents keeps its configured folder/name grouping, group folds and counts independently of Spaces disclosure
- **AND** Priority ordering, pinned agents, native selection and running sessions remain unchanged

### Requirement: Agents Space groups combine machines
With **Group agents by: Space**, Agents SHALL show one group per displayed name, exact in case and spelling, combining every machine's agents. Count and folded status SHALL cover all members; rows SHALL keep machine labels and order. The group SHALL sit at its earliest member's existing position and have one fold state. Priority ordering, pins, selection and Spaces SHALL be unchanged.

#### Scenario: Same name on two machines
- **WHEN** the local machine and `pc2` both have agents grouped under `coordinator`
- **THEN** Agents shows one `coordinator` header whose count is the total of both machines' agents
- **AND** the `pc2` row still shows its `pc2` label while the local row shows none

#### Scenario: Folded merged group status
- **WHEN** a merged group is folded and one machine's member is working while another machine's member is idle
- **THEN** the header shows one Working dot and no Idle indicator, matching a single-machine group with those members

#### Scenario: Position and fold state
- **WHEN** a name exists locally and on a remote machine
- **THEN** the merged group sits in the local block at its local Spaces position
- **AND** folding it hides the agents of every machine and keeps that state when another machine's agent arrives or leaves

#### Scenario: Different case or Priority mode
- **WHEN** group names differ only in case, or Agents is grouped by Priority
- **THEN** differently cased names stay separate groups and Priority sections and order are unchanged

### Requirement: Distinct checked and transient menu states
Customization-owned menu choices SHALL show a trailing checkmark for a known selected value, not a persistent row fill. Every menu SHALL use the same clearly visible fill for pointer hover and deliberate keyboard navigation. Pointer movement SHALL release obsolete keyboard highlighting. Unaffected baseline geometry and width SHALL remain, but faint old hover fills SHALL NOT be restored.

#### Scenario: Selected row with pointer elsewhere
- **WHEN** a panel, shell, account, machine, plugin or other choice menu is opened by pointer with a known selected item and the pointer is outside its rows
- **THEN** only the selected item's trailing checkmark identifies the saved choice, with no row background
- **AND** opening an action-only menu invents no checked item

#### Scenario: Pointer and keyboard highlights
- **WHEN** the person hovers a row or navigates rows with the keyboard
- **THEN** that transient target receives the same clearly visible highlight used by all menus and all other rows remain unfilled unless independently hovered
- **AND** moving the pointer to another row retires the obsolete keyboard highlight rather than leaving a second latched row
- **AND** the checked item remains checked without changing any saved value until activation

#### Scenario: Shell identity is ambiguous
- **WHEN** an Open tab shell menu cannot uniquely establish which offered terminal corresponds to the captured shell
- **THEN** it shows no fabricated chosen checkmark or default first-row background
- **AND** existing captured-machine new-tab actions remain available under their existing guards

#### Scenario: Trigger focus after dismissal
- **WHEN** a menu trigger keeps keyboard focus after its menu closes and the pointer is elsewhere
- **THEN** its background returns to rest rather than remaining filled because it is focused
- **AND** pointer hover or an open menu may fill the trigger without removing accessible keyboard focus

### Requirement: Reachable toggling menu triggers
Every customization-owned click-triggered menu SHALL open beside its trigger without covering it, below by default or above when space requires. Clicking the same trigger again SHALL close the menu once without reopening. Outside click and Escape SHALL close without activating an item. Title, plus, pill and field triggers SHALL share this behavior while retaining their existing actions and captured scope.

#### Scenario: Title and plus triggers remain clickable
- **WHEN** the person clicks a Files or Git panel title, a terminal title or the new-tab plus button
- **THEN** its menu opens outside the trigger bounds with that trigger still visible and clickable
- **AND** clicking the same trigger again closes it and it stays closed through subsequent repaint

#### Scenario: Collapsed rail three-dots
- **WHEN** the person clicks the collapsed sidebar's bottom three-dots
- **THEN** its shortcuts menu opens beside the rail, bottom-aligned and flipped at window edges, leaving the three-dots and the icon above visible and clickable
- **AND** clicking the same three-dots again closes it, and outside click or Escape closes it

#### Scenario: Account and field triggers near an edge
- **WHEN** an account, machine, plugin or other choice trigger opens near a window edge
- **THEN** its popup stays inside the viewport above or below without covering the trigger
- **AND** same-trigger click, outside click and Escape all close it without selecting a value or performing a feature action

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

### Requirement: Balanced bounded menu geometry
Plain action and choice menus SHALL have equal top and bottom padding and content-sized widths bounded to the available viewport. Popup sizing SHALL include borders, insets, section labels, separators and visible rows so the last item is not clipped. Searchable, checkbox and colour pickers SHALL retain their functional content geometry and balanced list insets rather than becoming plain action menus.

#### Scenario: Panel Show menu bottom edge
- **WHEN** the Files and Git choices appear in the panel Show menu at 100% or 130% zoom
- **THEN** the final row has the same standard outer padding below it as the first content has above it, without touching or crossing the rounded surface edge
- **AND** the menu remains content-sized and all visible choices fit within its declared popup height

#### Scenario: Long menu and functional picker
- **WHEN** a menu has long labels, many choices, search chrome or a footer
- **THEN** it remains viewport-bounded with readable or scrollable content, balanced list padding and reachable final items
- **AND** unchanged headings, separators, icons and search/selection controls preserve their baseline geometry except for documented corrections

### Requirement: One trigger gap and shared menu width range
Every click-opened menu SHALL sit the same shared distance from its trigger, defined once in the shared popover code. Menus SHALL be content-sized between one shared minimum and maximum width, with no menu carrying a larger fixed width of its own. Functional pickers with search, colour or folder chrome and pointer menus whose content needs more room MAY keep their documented widths.

#### Scenario: Icon menus share their gap
- **WHEN** the Spaces, Agents or Git three-dots, the collapsed rail three-dots, the + button, a panel title chevron or the account picker opens its menu
- **THEN** each menu starts the same shared distance from its trigger edge
- **AND** may overlap neighbouring icons but never its own trigger

#### Scenario: Short menu width
- **WHEN** a menu has only short rows, such as the collapsed rail's shortcuts
- **THEN** it is exactly the shared minimum width, and longer content grows it up to the shared maximum

### Requirement: Collapsed rail centre axis
In the collapsed sidebar every item SHALL centre on the rail's vertical axis, together with its hover and selected fill: sidebar toggle, machine icons, new-space +, space and agent badges, the Agents three-dots, the usage icon and the bottom three-dots.

#### Scenario: Collapsed rail at supported zoom
- **WHEN** the sidebar is collapsed to its rail at 100% or 130% zoom
- **THEN** every rail item's centre lies on the same vertical axis as the footer three-dots
- **AND** collapsing or expanding changes no grouping, order or actions

### Requirement: Matched sidebar heading top spacing
The Agents header SHALL add only enough top spacing for its three-dots hover box's clear gap below the divider to equal that box's right inset from the sidebar edge. This SHALL apply expanded and compact at supported zooms. Spaces SHALL remain unchanged. Heading and button sizes, title/button centring, row geometry, trailing columns, grouping, folding and native selection SHALL remain unchanged.

#### Scenario: Whole sidebar at supported zoom
- **WHEN** Spaces and Agents are both shown at 100% or 130% zoom
- **THEN** Agents' three-dots hover box has equal clear top and right gaps, measured outside the divider stroke
- **AND** only Agents header spacing changes; Spaces stays unchanged, the title and three-dots remain vertically centred together, and agent membership, row heights and disclosure behavior are preserved

#### Scenario: Compact sidebar
- **WHEN** the sidebar is collapsed or narrowed into its compact presentation
- **THEN** its centred Agents three-dots hover box has the same clear gap above it as on its right, without shrinking or moving the button horizontally
- **AND** no compact title or placeholder is introduced and existing rail alignment, row sizes and actions remain unchanged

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

### Requirement: Collapsed Agents group status precedence
Collapsed Space/Pinned Agents groups SHALL show at most one indicator from members and normalized live descendants, with Needs you above Working above Done above Idle. Idle SHALL use the same grey dot as agent rows; unknown-only or empty groups SHALL show nothing. Priority headers SHALL remain indicator-free. Needs you SHALL retain its compact exclamation tile; Working SHALL retain its shared blue bulb and pulse. Expanded headers and compact-rail rows SHALL remain unchanged.

#### Scenario: Working and Done together
- **WHEN** a collapsed group contains Working and Done agents without Needs you
- **THEN** the header shows exactly one blue pulsing Working bulb and no green Done bulb
- **AND** Working wins regardless of member order or the number of Done members

#### Scenario: All Done or mixed Done and Idle
- **WHEN** a collapsed Space/Pinned group has at least one Done agent and no Working or Needs you agent
- **THEN** it shows one green Done bulb, including all-Done and Done+Idle groups
- **AND** Idle adds no second indicator and unrecognized states do not invent indicators

#### Scenario: Idle-only and unknown membership
- **WHEN** a collapsed Space/Pinned group contains at least one Idle agent but no Needs you, Working or Done agent
- **THEN** it shows exactly one grey Idle dot using the same size, colour, alignment and styling as the row Idle dot in the existing single status slot
- **AND** unknown members do not suppress that Idle fallback, while empty or unknown-only groups show no indicator

#### Scenario: Needs you takes precedence
- **WHEN** a collapsed group contains Needs you with any combination of Working, Done or Idle
- **THEN** it shows only the existing Needs you exclamation tile, with unchanged size, colour and styling
- **AND** neither Working nor Done nor Idle adds a second indicator

#### Scenario: Pinned and Priority membership
- **WHEN** a Pinned or Priority group is collapsed
- **THEN** Pinned uses the same single-indicator precedence as a Space group while Priority keeps no summary indicators
- **AND** group membership, priority ordering, held-Done behavior, counts and saved disclosure remain unchanged

#### Scenario: Nested and remote agents
- **WHEN** a collapsed group contains local or remote members with live nested sub-agents
- **THEN** its single indicator accounts for normalized nested states using the same precedence, regardless of individual parent folds
- **AND** existing child normalization still treats child Error as Needs you and child Done as Idle, while remote machine labels and group counts retain their current meaning

#### Scenario: Expanded group and reduced motion
- **WHEN** the group is expanded or the host applies reduced-motion behavior
- **THEN** expanded headers remain dot-free and agents retain their existing individual status presentation
- **AND** collapsed Working dots use the same animation and motion policy as existing agent Working dots, without extra per-dot scheduling

### Requirement: Stable single-status group trailing columns
Collapsed group headers SHALL retain the original one 16px status slot before the fixed count and chevron slots, with the existing trailing-element gap. State mixtures SHALL NOT add slots or reduce the name width. Count and chevron axes SHALL remain aligned with neighboring Agents and Spaces rows. Truncation, row height and whole-row disclosure semantics SHALL remain unchanged.

#### Scenario: Mixed states retain original geometry at both zooms
- **WHEN** neighboring collapsed groups contain single or mixed states with one-, two- or three-digit counts at 100% or 130% zoom
- **THEN** at most one 16px status slot appears with the original 4px gap before the count, and count/chevron columns stay aligned with Spaces
- **AND** the group name retains the same width as the original single-indicator layout

#### Scenario: Long label and no header status
- **WHEN** a narrow expanded sidebar shows a long group name or an expanded group without summary dots
- **THEN** the label uses only the remaining space and never wraps or overlaps metadata
- **AND** the same trailing columns, row height and single whole-header toggle remain intact

#### Scenario: Separate Spaces connection status
- **WHEN** Spaces renders local or remote machine headers and connected-space groups beside Agents
- **THEN** its machine-connection status, child counts and disclosure controls retain their existing behavior
- **AND** agent-state aggregation does not replace or multiply machine-connection dots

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

### Requirement: Agents panel shows linked pull request hover
The Agents panel SHALL give agents tied to the hovered Git pull request the existing row hover background, or the selected-hover blend when focused, and SHALL publish the hovered agent for Git. It SHALL NOT expand groups, scroll, or change selection on hover. Without a valid Git hover record it SHALL render exactly as before.

#### Scenario: Linked agent in a collapsed group or on the rail
- **WHEN** a pull request is hovered whose linked agent sits in a collapsed Agents group, or the sidebar is collapsed to the rail
- **THEN** the collapsed group header, or the agent's compact rail item, shows the hover background
- **AND** the group stays collapsed and the list does not scroll

#### Scenario: Git disabled or hidden
- **WHEN** the Git plugin is disabled or its panel is closed
- **THEN** Agents rows look and behave exactly as without this feature, and hovering an agent writes nothing Git consumes

### Requirement: Settings reorder grips show the drag hand
In Settings › Profiles and Terminals, each draggable row and its six-dot Drag to reorder grip SHALL show the shared drag hand cursor: the pointing hand on Windows, where GPUI has no grab hand, and the grab hand elsewhere, closed while dragging. A row that cannot be dragged, such as one confirming its removal, SHALL show no drag hand.

#### Scenario: Pointing at a grip
- **WHEN** the pointer is over a Profiles or Terminals grip or its row
- **THEN** the cursor is a hand, and over empty space beside the list it is the arrow

#### Scenario: Dragging a row
- **WHEN** the person drags a terminal or profile row from its grip over other rows
- **THEN** the hand stays until the drop or cancel

#### Scenario: Removal confirmation
- **WHEN** a profile row is asking to confirm its removal
- **THEN** neither the row nor its grip shows a drag hand

### Requirement: A reorder needs a held press
A shared reorder SHALL start only when the pointer moves past the drag threshold while the left button pressed on its drag source is still held. A click SHALL never leave a row, card, tab or icon dimmed or show a drop line, including when the clicked control takes the release.

#### Scenario: Click then move
- **WHEN** a person clicks a draggable item or a control and then moves the pointer without a button held
- **THEN** no drag state, floating label or drop line appears and nothing is reordered

#### Scenario: Press without movement
- **WHEN** a person presses a grip and releases it without moving past the threshold
- **THEN** no drag state appears and no order changes

#### Scenario: Release lost during a drag
- **WHEN** a drag is shown and a later pointer move reports no held left button
- **THEN** the drag is canceled without a reorder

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

### Requirement: Coordinator with no open space
With Crew enabled and no space open, the + menu SHALL keep Coordinator and its C shortcut enabled. Either one SHALL open one space as New space does, then start Coordinator in that space through the same managed request.

#### Scenario: Row or shortcut with no space
- **WHEN** no space is open and the person chooses Coordinator or presses unmodified C in the + menu
- **THEN** one space opens on the menu's machine, following the Start page preference as New space does
- **AND** Coordinator starts in that space, and in no other, with the usual guards, choice and repair behavior

#### Scenario: Repeated request
- **WHEN** Coordinator is requested again while that request is still opening its space or starting
- **THEN** no second space or Coordinator is requested

#### Scenario: Space does not open
- **WHEN** the space request is refused, or the new space does not become ready and active in time
- **THEN** Coordinator is not started, a notice reports the failure and nothing is retried
