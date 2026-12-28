## MODIFIED Requirements

### Requirement: Diagnosable coordinator render failures
Caught Git row failures SHALL log the actual error and show a fixed-height row-local fallback. Other panel failures SHALL preserve native diagnostics. A native abort's marker SHALL remain distinct from a caught exception. While the view remains eligible and the host services callbacks, an unfinished paint SHALL get up to three coalesced retries independent of other invalidations. Repeated failure SHALL NOT loop or grant read or focus authority.

#### Scenario: Caught failure while rendering mixed history
- **WHEN** Closed contains two repositories with mixed rows and notices and one row renderer throws
- **THEN** the log identifies its actual error and innermost row component and that row has a safe 74px fallback while healthy rows still render
- **AND** a non-row failure retains the host's last-good-frame fallback and actual diagnostic

#### Scenario: Native interruption leaves a surviving marker
- **WHEN** a native abort bypasses JavaScript catch/finally and a later render observes the prior component marker
- **THEN** the log identifies an incomplete render rather than inventing an exception or row-removal cause
- **AND** a bounded deferred retry can replace the stale frame after the interruption settles; view retirement cancels recovery

#### Scenario: No further native invalidation after interruption
- **WHEN** a shown Git frame aborts before completion and no later user input, refresh or layout receipt arrives
- **THEN** the eligible panel requests replacement paint after about one second, then at most twice more after approximately two and four seconds while unfinished, without masking the native message or changing its deadline
- **AND** an intervening successful paint or retirement cancels recovery; exhausting the budget stops retries until success or a new scope

#### Scenario: Synchronous notice transport refusal
- **WHEN** the host begins a notice request inline during render and its transport fails synchronously
- **THEN** request fallback and notification happen only after yielding out of render
- **AND** healthy repository rows and section notices retain their ordinary presentation

#### Scenario: Row removal during render or pin motion
- **WHEN** accepted facts remove a merged PR from Open while a replacement is built or click-origin pin motion is waiting or moving
- **THEN** the next coherent render excludes the removed row and cancels incompatible motion without replaying focus
- **AND** surviving sections, rows, counts and geometry remain usable without an indefinitely stale frame

#### Scenario: Abandoned native read task
- **WHEN** a native read Task is definitively done but its root or page busy latch remains set because cleanup was interrupted
- **THEN** the next existing lifecycle/render releases that obsolete latch and permits one guarded replacement read
- **AND** a repeated interruption shows a truthful retry message with accessible manual Refresh even before root resolution, rather than looping
- **AND** rev-parse alone does not clear the root retry budget: complete branch resolution must succeed, and manual root authorization is consumed once independently of retained or expired GitHub rate credit
- **AND** only all-obsolete shared read leases/tails may be retired; healthy consumers, cached facts, rate cooldowns and stale-reply ordering remain intact

## ADDED Requirements

### Requirement: Git paint work excludes irrelevant Crew history
Git SHALL retain live reconciliation and use only Git-relevant Crew history. Paint SHALL NOT reprocess task history that cannot contribute rows, errors or existing refresh behavior. The first frame SHALL use compatible qualified facts or existing cold feedback without granting authority from display facts.

#### Scenario: Small displayed list with large history
- **WHEN** a Git redraw still displays the same PRs while unrelated tabs, terminals or historical tasks increase
- **THEN** paint retains fresh native checks but does not reduce or serialize the whole Crew inventory again, and an unchanged frame starts no new verification demand

#### Scenario: Cold and warm paths on the first frame after navigation
- **WHEN** a worker or coordinator is entered, returned to or changes tab, scope or disclosure before deferred work runs
- **THEN** compatible current rows, pin, counts, canonical casing and setup status appear together where known; unresolved destinations use the existing Loading presentation without partial or incompatible sections
- **AND** a temporary verification lapse preserves compatible display facts without granting read or action authority to stale targets
