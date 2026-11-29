# Plugin integrations delta

## ADDED Requirements

### Requirement: Stable same-repository Git navigation
Agent navigation within an already shown qualified repository SHALL retain the last coherent list while destination association resolves. Retention SHALL NOT depend on click animation admission or grant action authority. Existing pin placement, motion, layout, controls, text and settings SHALL remain unchanged.

#### Scenario: Same-folder unknown footer
- **WHEN** a pointer or keyboard navigation changes the selected agent in the same machine and folder while its footer read, or a targeted read of an older destination pull request, is pending
- **THEN** the previously committed and painted list stays visible with the pin that was last painted, without cold Loading or an error-only replacement
- **AND** the resolved destination is published in one final pin/list layout, a failure keeps the list with existing actionable feedback, and authoritative absence releases to the final unpinned list

#### Scenario: Same-repository worktree and failed refresh
- **WHEN** navigation targets another worktree whose folder is canonically mapped to that qualified repository, or a replacement read fails or is refused
- **THEN** the repository list is restored from bounded presentation memory, or kept, until an authoritative replacement is available
- **AND** while the destination agent's association in a new folder is still unknown, the existing calm Loading hold applies
- **AND** existing actionable feedback and diagnostics remain without granting stale reads or agent actions

#### Scenario: Incompatible or unknown destination
- **WHEN** the destination machine, repository, effective credential route or enable generation is different or cannot be safely established
- **THEN** incompatible rows cannot populate that destination
- **AND** existing cold loading and authority checks apply without guessing identity from names, branches or task labels

### Requirement: One Git discovery lookup per folder
Git SHALL use the shared execution admission unchanged and SHALL NOT add another admission queue. Repository discovery SHALL perform at most one config and canonical lookup per machine, normalized folder, routing fingerprint and generation, for every agent target kind.

#### Scenario: Many due agents in one repository
- **WHEN** twenty or forty agents in the same machine and folder, with or without Crew pull request labels, are due for repository discovery
- **THEN** one config and one canonical lookup are dispatched for that folder
- **AND** each agent's association still requires fresh current authority before it is published

### Requirement: Selection-first Git reads under shared admission
A due discovery sweep SHALL hold at most two discovery reads in the shared execution admission per Git consumer at once. The selected agent's association read SHALL be submitted before any discovery sweep started by the same navigation. Refused, failed, timed-out or obsolete reads SHALL NOT replace the last coherent same-repository list.

#### Scenario: Navigation during a large sweep
- **WHEN** the person clicks a stage control to select another agent of the shown repository while discovery is due for many distinct worktrees
- **THEN** the selected agent's footer read waits behind at most two Git discovery reads in the shared admission, plus demand from other mods
- **AND** the shown list stays visible until that read resolves or fails

#### Scenario: Host execution saturation
- **WHEN** the host refuses a queued Git read before process start because its execution slots are occupied
- **THEN** the shared admission retries it silently and the last coherent same-repository list, paging and scroll remain
- **AND** a timeout, failed transport or unknown submitted action cannot become automatic write or focus replay

#### Scenario: Revoked waiting work
- **WHEN** a discovery target waiting in Git's wave list or a queued read becomes obsolete because selection, provider identity, folding or enable generation changed
- **THEN** it is dropped without dispatch and without taking a shared admission ticket
- **AND** a held read that completes afterwards cannot publish or start follow-ups

### Requirement: Preserved UI during architectural extraction
Internal UI extraction SHALL preserve existing geometry, colours, text, icons, controls, hover, focus, keyboard and pointer interaction, animations, settings and saved values. Visible differences between surfaces SHALL remain explicit variants unless separately approved. Native watchdog and genuine failure diagnostics SHALL remain intact.

#### Scenario: Shared component has different callers
- **WHEN** two panels share an extracted header, row, feedback, tooltip or scrolling primitive but previously use different presentation or interaction policies
- **THEN** each retains its original policy and appearance without silently adopting the other's default
- **AND** no new, removed or renamed control, message or option is introduced by the extraction

#### Scenario: Performance acceptance and failure transparency
- **WHEN** ordinary and coordinator Git are exercised at 100 and 130 percent with rich rows and growing agent populations
- **THEN** complete construction, mounted counts and interruptions are reported separately from paint latency and measured against the unchanged watchdog and explicit render budget
- **AND** passing existing geometry and interaction suites cannot substitute for full-controller native evidence or justify suppressing a genuine failure
