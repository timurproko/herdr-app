## ADDED Requirements

### Requirement: Pull request details dialog
A left click on a Git PR row in ordinary and coordinator views, on Open and Closed tabs, SHALL open one details dialog instead of the browser. Ctrl/Cmd+click and the context menu's Open SHALL still open the browser, and the verdict chip keeps its own action. The dialog SHALL show title, number, repository, state, checks, updated time, tasks, a merge-state block and the PR URL as a browser link with copy.

#### Scenario: Plain click opens details
- **WHEN** the person clicks a PR row's title, number, checks count or task count
- **THEN** the details dialog opens for that PR and no browser starts
- **AND** the browser opens only from the dialog's link, Ctrl/Cmd+click on the row or the context menu's Open

#### Scenario: Facts appear at once and stay honest
- **WHEN** the dialog opens before its GitHub read completes
- **THEN** facts the panel already holds appear immediately and unknown facts read as unknown, never as passed or 0
- **AND** at most one details read starts for that opening, apart from bounded retries while GitHub reports an unknown merge state

#### Scenario: Live update and disappearance
- **WHEN** the panel receives a change to the open PR's head, state or checks, or the PR leaves the list
- **THEN** the dialog updates in place, or keeps its last facts with a no-longer-listed note and a working link

#### Scenario: Closing
- **WHEN** the person presses Esc, clicks outside or clicks close
- **THEN** the dialog closes and focus returns to the Git panel
- **AND** opening another PR afterwards opens a fresh dialog, so only one exists at a time

#### Scenario: Coordinator row without verified identity
- **WHEN** a coordinator row's dialog opens while the coordinator attachment is only remembered, stale or no longer lists that PR from a live task
- **THEN** the dialog shows the panel's facts and the link only, with no GitHub read, merge-state block or merge button

#### Scenario: More than 100 checks
- **WHEN** GitHub reports more check contexts than the read returned
- **THEN** the count line is marked incomplete and the block does not claim Ready or Able from the partial list

### Requirement: GitHub-faithful merge-state block
The dialog's merge-state block SHALL be driven by GitHub's merge state, mergeability, draft flag, review decision and required/optional check flags, and SHALL show GitHub's headline, detail and button state for checking, ready, able, required checks pending, required checks failing, review required, changes requested, blocked, behind, conflicts, draft, merged, closed and unavailable.

#### Scenario: Required check still pending while another failed
- **WHEN** GitHub reports the PR blocked, a required check is queued and other checks were cancelled
- **THEN** the Checks fact says Failed while the block says Some checks haven't completed yet with the count line
- **AND** the merge button is visible but disabled together with its dropdown part

#### Scenario: Optional checks failed
- **WHEN** GitHub reports the merge state UNSTABLE
- **THEN** the block says Able to merge with Some non-required checks were not successful and an active neutral merge button

#### Scenario: Everything passed
- **WHEN** GitHub reports the merge state CLEAN
- **THEN** the block says Ready to merge and the merge button is active and green

#### Scenario: Required checks failing
- **WHEN** GitHub reports the PR blocked and a required check failed with none pending
- **THEN** the block says Required checks failing, names the failing required checks and shows a disabled merge button

#### Scenario: Unavailable details
- **WHEN** the details read fails or GitHub keeps reporting an unknown merge state after the bounded retries
- **THEN** the block says Pull request details are unavailable while the panel's facts and the browser link remain

#### Scenario: Merged, closed or still checking
- **WHEN** the PR is merged or closed, or its merge state is still being read
- **THEN** no merge button is shown

### Requirement: Confirmed pull request merge
A merge from the dialog SHALL require verified identity, write permission, an active button, and a confirmation inside the dialog naming the PR, target branch, merging login and any check that did not pass. It SHALL re-read the PR, refuse if the head or mergeability changed, and merge only the head commit shown, with the repository's allowed method (squash first), never as admin bypass or auto-merge.

#### Scenario: Confirmed merge of the shown head
- **WHEN** the person confirms Squash and merge for a ready PR whose head is unchanged on the re-read
- **THEN** one merge request is sent with that head as the expected head and the block shows progress, then the merged state
- **AND** further clicks during the request send nothing

#### Scenario: Head moved before merging
- **WHEN** the re-read finds a different head or a state that no longer allows merging
- **THEN** no merge request is sent and the block shows the new state

#### Scenario: GitHub refuses
- **WHEN** GitHub rejects the merge
- **THEN** the block shows GitHub's reason and the PR stays unmerged in the dialog

#### Scenario: Merge queue or push restriction
- **WHEN** the base branch uses a merge queue, or branch rules do not let the signed-in login push to it
- **THEN** no active direct-merge button is shown and the block names the reason

#### Scenario: No permission or one method
- **WHEN** the signed-in login lacks write permission, or the repository allows a single merge method
- **THEN** the merge button is hidden, or shown without a method dropdown

#### Scenario: Fake GitHub layer in tests and previews
- **WHEN** tests, the screenshot preview or the isolated live window exercise merging
- **THEN** they use a fake GitHub layer that records the merge and never reaches GitHub

## MODIFIED Requirements

### Requirement: Git and automation authority boundaries
Git SHALL present repository/PR/CI information for the captured repository, or the verified coordinator's task-linked repositories while fleet attachment is enabled. Its only GitHub write SHALL be a merge the person confirms in the details dialog. Webhook notices SHALL be authenticated invalidation hints, not fix authority. Automatic fix behavior SHALL default to off and require explicit user configuration plus independent evidence and policy gates before messaging an agent.

#### Scenario: Unconfigured automatic fix
- **WHEN** a CI failure notice arrives with automatic fix unconfigured
- **THEN** the app does not provision automation or send an agent a fix request

#### Scenario: Webhook authentication rejected
- **WHEN** a webhook request has an invalid signature
- **THEN** it is rejected without delivering an invalidation to authenticated subscribers
- **AND** source publication does not supply a bypass token or webhook secret

#### Scenario: Aggregate presentation grants no automation permission
- **WHEN** the coordinator overview displays task PRs from several repositories
- **THEN** merely displaying those links does not enroll repositories, change auto-fix scope or send any worker a message

#### Scenario: Only a confirmed person-started merge writes to GitHub
- **WHEN** a PR is merged from Git
- **THEN** the person clicked the merge button and confirmed it in the details dialog, and the merge ran on the panel's or verified coordinator's machine under the login the confirmation named
- **AND** no notice, refresh, webhook, agent or automation merges, queues, enables auto-merge or bypasses branch rules
