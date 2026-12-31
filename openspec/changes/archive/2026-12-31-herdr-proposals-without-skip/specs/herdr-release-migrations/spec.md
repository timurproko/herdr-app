# Herdr release migrations delta

## REMOVED Requirements

### Requirement: Skip and freeze controls
**Reason**: The repository-local skip label suppressed a release identity and was the only way a closed proposal stayed closed. Every new Herdr release should reach a proposal, so the label and its code are removed.
**Migration**: Freeze behavior moves unchanged to the new requirement below. Closed proposals are reopened by the next scheduled run.

## ADDED Requirements

### Requirement: Freeze and closed-proposal controls
`HERDR_UPGRADE_FREEZE_UNTIL` SHALL suppress scheduled writes until its UTC deadline; manual dispatch SHALL remain available. A migration proposal closed without a merge SHALL NOT suppress its release identity.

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
