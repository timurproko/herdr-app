# Spec Delta

## ADDED Requirements

### Requirement: Current coordinator pull request scope is host-bound
Current scope SHALL contain only eligible task PR links from the effective source coordinator's verified machine and Crew owner/home identity. Without an explicit header hold, the selected native space SHALL determine that source. A verified empty inventory SHALL remain empty, not fall back to another coordinator or repository-wide list. Pending verification SHALL NOT grant inventory or actions from another host.

#### Scenario: Two coordinators with different PR inventories
- **WHEN** this computer and pc2 each have a live coordinator and Current scope follows the selected coordinator
- **THEN** only that coordinator's own verified task PRs appear
- **AND** matching terminal basenames, home path strings or GitHub authors on the two machines do not combine their inventories

#### Scenario: Local scout without a PR
- **WHEN** the local coordinator has only a scout task without a PR and pc2 has task PRs
- **THEN** the local coordinator's Current scope shows exactly `No open pull requests` in Open
- **AND** pc2's task PRs do not create local repository headers or GitHub reads
- **AND** the scout's worker space keeps its ordinary repository view

#### Scenario: Verified coordinator without a remaining worker
- **WHEN** a freshly verified selected coordinator has no eligible task PR links and its last worker has disappeared
- **THEN** its settled Open view shows exactly `No open pull requests`
- **AND** it does not fall back to the coordinator folder's repository PRs or another machine's task list

#### Scenario: Host switch while verification is pending
- **WHEN** the unheld panel switches from a populated pc2 coordinator to an unverified local coordinator
- **THEN** the existing cold verification feedback appears without pc2's PRs, repository headers or worker actions
- **AND** a later verified empty local inventory replaces Loading with `No open pull requests`

#### Scenario: Obsolete remote completion after a host switch
- **WHEN** a pc2 PR or verification read completes after the unheld panel switches to the local coordinator
- **THEN** that completion cannot populate the local Current scope or start local follow-up reads for pc2's inventory

#### Scenario: Explicit coordinator hold remains the source
- **WHEN** a verified coordinator is explicitly held through the Git header pin and native selection changes machines
- **THEN** Current scope remains bound to the held machine and exact owner/home identity
- **AND** unpinning follows the currently selected space without borrowing the held inventory
