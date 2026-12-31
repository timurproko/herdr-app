# Herdr release migrations delta

## MODIFIED Requirements

### Requirement: Freeze and closed-proposal controls
`HERDR_UPGRADE_FREEZE_UNTIL` SHALL suppress scheduled writes until its UTC deadline; manual dispatch SHALL remain available. A migration proposal closed without a merge SHALL NOT suppress its release identity: the next scheduled run SHALL reopen that same proposal on its existing branch unless a newer App or Core release already has its own proposal. A newer release SHALL get its own draft proposal, and the closed proposal SHALL stay closed. Reopening SHALL NOT create a duplicate proposal, and a missing branch SHALL fail visibly rather than create one.

#### Scenario: Closed unmerged proposal
- **WHEN** a proposal for the newest release identity was closed without a merge
- **THEN** the next scheduled run reopens that proposal once on its existing branch, preserving its commits and checklist
- **AND** no duplicate proposal is created

#### Scenario: Newer release replaces a closed proposal
- **WHEN** a closed unmerged proposal exists and a different newer release appears
- **THEN** the newer identity gets its own draft proposal
- **AND** the closed proposal stays closed

#### Scenario: Missing branch for a closed proposal
- **WHEN** a closed unmerged proposal's branch no longer exists
- **THEN** the scheduled run fails with a request to restore the branch
- **AND** it creates neither a branch nor a duplicate proposal

#### Scenario: Active or malformed freeze
- **WHEN** a scheduled run sees an unexpired or malformed nonempty freeze variable
- **THEN** it proposes nothing and explains the freeze or configuration error
- **AND** a manual read-only run remains possible without changing the variable
