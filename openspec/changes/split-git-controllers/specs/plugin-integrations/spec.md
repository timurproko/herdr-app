# Spec Delta

## ADDED Requirements

### Requirement: Git read admission and feedback are coherent
Git SHALL expose a context-qualified presentation in which pending read admission and its existing busy feedback agree before content is shown. Deferring transport SHALL NOT introduce an enabled Refresh frame, discard compatible last-good content, or change cold versus warm loading policy.

#### Scenario: Folder changes before deferred work starts
- **WHEN** the selected folder changes while Git is shown and its new root or page request has not reached transport
- **THEN** the first applicable frame already has the existing disabled Refresh and correct context-specific loading presentation
- **AND** no old request authorizes new-context content or actions, and an authoritative non-repository result retains the existing hidden Refresh policy

#### Scenario: Association changes in an already painted folder
- **WHEN** the destination footer and then an older linked PR remain unresolved during same-folder navigation
- **THEN** the exact previously painted list and pin, including an unpinned source, remain coherent until final association, actionable failure or authoritative absence
- **AND** no intermediate destination tab or branch fallback changes the pin and no extra group read bypasses saved disclosure

#### Scenario: Read sources overlap
- **WHEN** manual, page, targeted, webhook, disclosure or safety demand overlaps an admitted request
- **THEN** existing single-flight, quiet-refusal, retry, cadence and pagination behavior remains intact
- **AND** busy feedback and retained content reflect the admitted work without a one-frame idle gap

### Requirement: Consuming Git presentation has no controller effects
Consuming an already prepared Git presentation SHALL NOT start or schedule repository, selection, notice, discovery or provider reads, mutate controller state, persist settings, or notify. Ordinary and coordinator frames SHALL use prepared facts without per-row live identity or authority lookups. Existing post-layout geometry and activated-action callbacks remain separate effects.

#### Scenario: Repeated ordinary and coordinator consumption
- **WHEN** the same prepared ordinary or coordinator presentation is drawn repeatedly with unchanged theme and geometry
- **THEN** controller revisions, immutable facts, read demand, storage and notification counts remain unchanged
- **AND** elements and inert action bindings are constructed afresh without caching native trees

#### Scenario: Selected remote repository
- **WHEN** an ordinary frame selects a ready remote machine and evaluates synchronous webhook eligibility
- **THEN** it uses the same captured machine availability as the rest of that frame, without a second live machine enumeration
- **AND** later dispatch, publication and activated actions revalidate live availability rather than borrowing frame facts

### Requirement: Published Git values remain stable and non-authoritative
A published Git repository or selection value SHALL remain unchanged when later reads, selection changes or retiming occur. Compatible replacement values SHALL publish atomically. Published presentation SHALL contain no credentials, native handles or authority-bearing callbacks and SHALL NOT authorize reads, focus or writes after identity or generation revocation.

#### Scenario: An old publication is still retained
- **WHEN** a consumer retains a publication while new PR facts, counts, paging, association or relative-time facts arrive
- **THEN** the retained value and its nested values remain unchanged and the replacement contains a coherent revision
- **AND** bounded session-only retention and existing geometry lifetimes are preserved without introducing persistent PR inventory

#### Scenario: Frame construction aborts
- **WHEN** frame construction is interrupted without JavaScript cleanup and the selected folder, machine, terminal or enable generation changes
- **THEN** subsequent callbacks and asynchronous guards use current identity, not the interrupted frame
- **AND** existing native failure diagnostics and the bounded recovery policy remain intact
