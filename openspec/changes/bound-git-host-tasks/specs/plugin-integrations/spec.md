## ADDED Requirements

### Requirement: Bounded Git host task lifetime
Git SHALL keep host tasks bounded independently of accumulated refreshes and view lifetimes. Git SHALL register no host tasks during render. Obsolete work SHALL lose authority and release owned handles without waiting for transport settlement; native calls without completion acknowledgement SHALL remain bounded separately.

#### Scenario: Discovery during repeated navigation
- **WHEN** many agents become due and the selected repository, space, or coordinator scope changes repeatedly
- **THEN** discovery has at most two host workers, obsolete queued demand is discarded, and the selected-agent read retains priority
- **AND** healthy repository and check work retains existing batching and refresh cadence

#### Scenario: Stalled reads and superseded wakes
- **WHEN** a read never settles, a retry deadline is replaced, or the Git panel is hidden or closed
- **THEN** retired jobs and timers do not accumulate host tasks or publish late data
- **AND** healthy siblings continue, last confirmed facts are preserved, and a timed-out script task is not reported as native process completion

#### Scenario: Script scheduler pressure clears
- **WHEN** unrelated host tasks fill the runtime and later release capacity while Git remains shown
- **THEN** its existing lifecycle resumes current refresh demand and redraws from current data without requiring the panel to reopen

### Requirement: Bounded Crew fleet verification tasks
The Spaces-owned Crew verifier SHALL retire an expired or revoked task before replacing it and bound separately the number of unacknowledged transport calls. The recurring Spaces lifecycle SHALL retry after capacity returns, without replaying explicit actions.

#### Scenario: Repeated fleet lease expiry
- **WHEN** a status read hangs past successive verification leases while Spaces and Git keep requesting fleet context
- **THEN** expired tasks release host handles, while unacknowledged calls cannot grow with repeated polls
- **AND** a later valid read can verify the fleet without reopening either panel
