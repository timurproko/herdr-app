# Git presentation and shared publications

## ADDED Requirements

### Requirement: Git frame reuse preserves live authority
Git SHALL reuse unchanged display inputs within a frame without granting read or action authority from those inputs. The panel SHALL preserve its native activity line, visible behavior and refresh cadence.

#### Scenario: An unrelated window invalidation rebuilds Git
- **WHEN** a frame renders unchanged Git facts after an unrelated window invalidation
- **THEN** its consumers reuse the frame's display facts and mounted list geometry instead of each repeating the same host projections
- **AND** changed selection, scope or layout still takes effect without reusing a stale rendered tree

#### Scenario: Coordinator membership changes after frame capture
- **WHEN** a captured frame still refers to a former coordinator owner or task membership
- **THEN** the captured inputs supply display facts only, and Git resolves current native membership before granting read or action authority

### Requirement: Receiver and Git diagnostic publications avoid redundant updates
The Tabs space-creation receiver SHALL avoid republishing an unchanged lease before it needs renewal. Git SHALL coalesce routine shared read diagnostics without delaying newly observed rate refusals or changing read admission and scheduling.

#### Scenario: Idle receiver tick
- **WHEN** the current receiver lease remains fresh and its request state has not changed
- **THEN** the tick does not publish a new lease timestamp
- **AND** expiry, renewal and actual request changes remain observable

#### Scenario: Composed read or equivalent settled diagnostic
- **WHEN** a Git check read advances through queued or reading stages, completes a successful prefix, or repeats equivalent settled evidence
- **THEN** those stages do not create redundant shared writes; the bounded runtime ledger retains active progress and the composed read can publish meaningful settled evidence

#### Scenario: Rate refusal while another read is still in progress
- **WHEN** a genuine rate refusal is observed, even if a newer phase is still reading or a diagnostic batch is still open
- **THEN** its refusal timestamp and retry deadline are published on the next yielded turn without replacing newer phase facts or waiting for the batch to finish
