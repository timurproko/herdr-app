## ADDED Requirements

### Requirement: New-space actions are delivered or explained
Every ordinary Custom new-space action SHALL either create a space on its captured machine or show a short plain reason. Cross-mod delivery SHALL remain transient and one-shot, including with no open spaces. Duplicate, unavailable, interrupted and expired requests SHALL NOT disappear silently or replay after restart. Capacity contention SHALL NOT expose raw exec-limit errors or permit replay of a submitted creation.

#### Scenario: Local and remote sidebar entry points
- **WHEN** the person clicks This computer's or a connected remote machine's header plus, empty New space row or compact creation plus
- **THEN** the request reaches the creation owner despite independent mod storage policies, including when the target has zero spaces
- **AND** one space opens at Start on the captured machine with its captured folder, or a short failure reason appears

#### Scenario: Other existing creation routes
- **WHEN** an ordinary menu, palette, picker, shortcut or worktree action requests a new space
- **THEN** it uses the same delivered-or-explained behavior without losing its captured target
- **AND** explicit agent worktree requests and existing-space navigation retain their prior behavior

#### Scenario: Creation cannot be admitted
- **WHEN** the selected machine or creation receiver is unavailable, an equivalent request is in progress, or the bounded request queue is full
- **THEN** the person sees a short reason instead of an unexplained no-op
- **AND** no fallback creates a space on a different machine

#### Scenario: Busy execution during preparation
- **WHEN** platform verification waits behind many running execs or receives a confirmed pre-start capacity refusal
- **THEN** the read waits safely within the request's finite lifetime and creation proceeds once capacity is available, or a short timeout or busy reason appears
- **AND** capacity errors do not masquerade as another operating system or automatically replay a creation command

#### Scenario: Interrupted or unacknowledged delivery
- **WHEN** delivery or preparation fails to acknowledge within its bounded lifetime, or its owning task is replaced
- **THEN** the current running app reports an interrupted or uncertain result without silently treating it as success
- **AND** any existing initial terminal or profile-started work remains untouched and no submitted creation is automatically repeated

#### Scenario: Restart and duplicate delivery
- **WHEN** the app restarts with old progress metadata or a duplicate command reaches another mounted receiver
- **THEN** old persisted metadata cannot authorize creation, and a current request creates at most one space
- **AND** creation payloads are not restored from durable shared values or portable preferences

#### Scenario: Intended Start close behavior remains
- **WHEN** a successfully created Start-only space is closed with its pane-header X
- **THEN** that exact space closes silently under the existing last-tab preferences
- **AND** a failed preparation never uses that silent-close path to remove initial terminal work
