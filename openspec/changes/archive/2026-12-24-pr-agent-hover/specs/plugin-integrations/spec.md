## REMOVED Requirements

### Requirement: GitHub label presentation
**Reason**: Replaced by Label-free Git pull request rows: rows show no labels at all, including stage labels.
**Migration**: Stage chips and their label reservation are removed; ordinary labels stay hidden as before.

### Requirement: Labels share PR data refresh
**Reason**: Rows no longer use labels, so Git stops reading them.
**Migration**: Pull request reads drop the labels field and labeled/unlabeled webhook actions no longer trigger reads.

### Requirement: Four managed pull request stages
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: No stage chip is derived or shown.

### Requirement: Role-aware stage navigation
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: The build owner is reached through Open related agent and the reviewer through Open reviewer in the row menu, or by clicking the highlighted agent.

### Requirement: Optional build review history
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: The Build n caption is removed with the stage chip.

### Requirement: Unavailable stage targets are inert
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: Ended or offline agents are simply not highlighted and not offered in the row menu.

### Requirement: Tight bottom-right plain stage projection
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: The bottom line keeps tasks and checks without a right-hand chip.

### Requirement: Stage hover suppression includes parent label groups
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: No stage chip exists to suppress tooltips for.

### Requirement: Verdict labels navigate to the build owner
**Reason**: The review-verdict chip repeats the removed Approved text and its only action stays reachable from the row menu.
**Migration**: Use Open related agent in the row menu.

### Requirement: Consistent Git stage and verdict boxes
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: The stage width probe is removed.

### Requirement: Managed stage text follows assigned label colour
**Reason**: The GitHub label automation that set workflow stage labels is being removed, and Git rows no longer show stage chips.
**Migration**: The stage colour helper is removed.

### Requirement: Coherent label facts across PR placements
**Reason**: Rows no longer use labels.
**Migration**: Label-fact ordering across placements is removed.

## ADDED Requirements

### Requirement: Label-free Git pull request rows
Git pull request rows SHALL show no GitHub labels, workflow stage chips or review-verdict chips in content, tooltips, accessibility text or hidden measurement. The bottom line SHALL keep tasks and checks with no right-hand reservation. Pull request reads SHALL NOT request labels, and pull_request labeled or unlabeled webhook actions SHALL NOT start reads.

#### Scenario: Pull request with stage and ordinary labels
- **WHEN** a pull request carries `review`, `approved`, `ready`, `build` or older stage aliases plus ordinary labels such as `dependencies`, and GitHub reports an approving review
- **THEN** its row shows title, byline, tasks and checks only, in ordinary and coordinator views, list and pinned placements, Open and Closed tabs
- **AND** row height and line geometry are unchanged, with no gap left where the chip was

#### Scenario: Label change event
- **WHEN** an authenticated pull_request event with action labeled or unlabeled arrives for a shown repository
- **THEN** no repository or targeted pull request read starts because of it
- **AND** other pull_request actions keep their existing refresh behaviour

### Requirement: Row menu reaches the reviewer
A pull request row's right-click menu SHALL offer Open reviewer when a live, connected review agent is tied to it by its exact crew.pr link, next to the existing Open related agent item. Activation SHALL re-check the captured context and reviewer before focusing, with the existing pin motion, and SHALL NOT open GitHub.

#### Scenario: Builder and reviewer on one pull request
- **WHEN** a ship agent and a review agent share the same full crew.pr URL
- **THEN** the row menu offers Open related agent, which focuses the ship agent, and Open reviewer, which focuses the reviewer
- **AND** a review agent linked to the same number in another repository is not offered

#### Scenario: Reviewer gone before activation
- **WHEN** the reviewer ends, moves to another pull request or its machine disconnects after the menu opened
- **THEN** activating Open reviewer focuses nothing and opens nothing

### Requirement: Linked pull request and agent hover
Hovering a Git pull request row SHALL highlight in the Agents panel every live agent the existing agent links tie to that row, builder and reviewers. Hovering an agent SHALL highlight its shown Git row. Matching SHALL use only the existing agent-link rules, without reads on hover. State SHALL cross mods through one shared key written only on pointer enter and leave.

#### Scenario: Pull request with a builder and two reviewers
- **WHEN** the pointer enters a row whose pull request has a live ship agent and two live review agents linked by crew.pr
- **THEN** all three agent rows show the existing row hover background, and a focused one shows the existing selected-hover blend
- **AND** an agent with no verified link, an ended agent or one on a disconnected machine is not highlighted

#### Scenario: Agent hovered
- **WHEN** the pointer enters an agent row whose agent is tied to a pull request shown in Git
- **THEN** that Git row shows the existing row hover background in list, pinned or coordinator placement, including when it is the pinned selected row
- **AND** a row scrolled out of view is neither scrolled to nor expanded, and a collapsed repository header that contains it shows the hover background instead

#### Scenario: Highlight clears
- **WHEN** the pointer leaves the row, the Git panel hides, the Git plugin is disabled, the hovered agent ends or the pull request leaves the list
- **THEN** no highlight remains in either panel
- **AND** a hover record left by a closed or restarted mod copy is cleared on its start and ignored by readers after two minutes

#### Scenario: Pointer movement inside a row
- **WHEN** the pointer moves within one row without leaving it
- **THEN** no shared value is written and no read starts
