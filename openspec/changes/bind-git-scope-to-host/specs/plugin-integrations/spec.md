# Spec Delta

## ADDED Requirements

### Requirement: Verified empty coordinator pull request scope
A freshly verified coordinator's empty task PR inventory SHALL remain a coordinator scope even without a child, remembered display or canonical task PR link. Git SHALL show its standard selected-tab empty text without falling back to ordinary folder Git or another coordinator's list. Existing machine, owner/home, native-membership and task-verification checks SHALL remain required.

#### Scenario: Empty coordinator alongside a populated remote host
- **WHEN** this computer has a freshly verified coordinator without task PRs and pc2 has a populated coordinator
- **THEN** the local coordinator shows exactly `No open pull requests` in Open and `No closed pull requests` in Closed
- **AND** matching terminal basenames, home path strings or GitHub authors do not populate the empty local scope
- **AND** the empty scope creates no repository headers or repository/GitHub reads

#### Scenario: Local scout without a PR
- **WHEN** the local coordinator has only a scout task without a PR and pc2 has task PRs
- **THEN** the local coordinator's Current scope shows exactly `No open pull requests` in Open
- **AND** selecting the scout's worker space keeps its ordinary repository view

#### Scenario: Verified coordinator without a remaining worker
- **WHEN** a freshly verified selected coordinator has no eligible task PR links, no remaining worker and no remembered child display
- **THEN** its settled Open view shows exactly `No open pull requests`
- **AND** it does not fall back to the coordinator folder's repository PRs or another machine's task list

#### Scenario: Host switch while verification is pending
- **WHEN** the unheld panel switches from a populated pc2 coordinator to an unverified local coordinator
- **THEN** the existing cold verification feedback appears without pc2's PRs, repository headers or worker actions
- **AND** a later verified empty local inventory replaces Loading with `No open pull requests`

#### Scenario: Obsolete remote completion after an empty-source switch
- **WHEN** a pc2 PR read completes after the unheld panel switches to the verified empty local coordinator
- **THEN** that completion cannot populate the local empty scope or authorize a stale pc2 worker-focus callback

#### Scenario: Existing scope choices and explicit holds remain compatible
- **WHEN** a verified pc2 coordinator is explicitly held and native selection changes to the empty local coordinator
- **THEN** the hold remains bound to pc2 until unpinned, after which the local coordinator shows its empty task scope
- **AND** Current/All transitions retain their existing represented-repository policy and cannot seed remote rows into the local empty scope
