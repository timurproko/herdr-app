# Spec Delta

## MODIFIED Requirements

### Requirement: Four managed pull request stages
Git SHALL derive Build, Review, Approved or Ready only from assigned managed labels and documented aliases using existing reads. Without a managed label, Git SHALL show no stage chip. One plain bottom-right chip SHALL use assigned-colour-derived text and unchanged raised fill, without title reservation or tooltip. CI, review decisions and agent metadata SHALL NOT invent stage or promote Approved to Ready.

#### Scenario: Current and historical label names
- **WHEN** an ordinary or coordinator PR has a managed Build, Review, Approved or Ready label, with or without the managed robot prefix and with any letter case
- **THEN** its single bottom-right plain chip shows canonical Build, Review, Approved or Ready, retaining the published current round for Build
- **AND** Rework and Changes needed map to Build, and Under review maps to Review, including previous robot-prefixed names
- **AND** unrelated labels remain unchanged and managed aliases collapse without duplicate stage pills or tooltips

#### Scenario: Existing label reads and refresh
- **WHEN** a list, targeted older-active or coordinator PR read returns label arrays or a connection, including null or empty labels
- **THEN** stage uses only the same normalized assigned labels without another request or inference from a live build target
- **AND** existing refresh, source-machine routing and stale-reply guards apply to stage updates and removal
- **AND** narrow check/state safety reads preserve the last authoritative labels and stage colour

#### Scenario: Approved while checks are pending or failed
- **WHEN** the assigned managed label is Approved and checks are pending, failed or successful
- **THEN** Approved retains its label-derived caption colour and uses the same guarded build-owner navigation as Build, dim and inert if unavailable
- **AND** CI remains exclusively in the checks item, with no approved-CI-running or Review check CI chip
- **AND** required GitHub checks remain the merge gate; the app does not promote or merge the PR

#### Scenario: No managed label
- **WHEN** a PR in any state has no assigned managed stage label, including null or empty labels, only ordinary labels or a repository without the delivery workflow
- **THEN** no stage chip, stage tooltip, stage accessibility text or empty stage slot is shown, even if a verified live ship/fix owner or current round exists
- **AND** eligible Open/Draft rows retain existing guarded related-agent robot navigation; absent eligible agents reserve no robot target
- **AND** the 74px row and metadata lines remain unchanged, ordinary-only label groups retain their shared trailing icon-axis edge, and label-free metadata reserves no right-hand placeholder

#### Scenario: Planning-only build owner
- **WHEN** a live ship/fix task has only planned its linked PR, including an unapproved draft plan
- **THEN** an assigned managed Build label shows first-round Build and its guarded build-owner action, while an unlabelled plan shows no stage chip
- **AND** Build asserts neither implementation approval nor completion, and a task without a PR contributes no row or chip

#### Scenario: Multiple labels and unavailable agents
- **WHEN** several managed aliases coexist or the selected stage has no live connected role target
- **THEN** deterministic precedence Build before Review before Approved before Ready produces one bottom-right plain chip with no separate robot or top chip
- **AND** within the winning role the current-name assignment wins over aliases, followed by normalized-name and exact-name ordering, so colour selection is independent of API order
- **AND** stage remains in the bounded coordinator group even when unrelated labels precede it
- **AND** unavailable Build, Review, Approved and Ready remain dim and inert without a tooltip or fallback PR action

#### Scenario: Assigned Ready is not computed readiness
- **WHEN** the PR carries Ready, including when its displayed checks or separate review decision disagree
- **THEN** its managed chip reads Ready with that label's derived text colour and guarded build-owner navigation
- **AND** green checks or an approved review without that assignment never synthesize Ready
- **AND** the app does not claim to have evaluated required checks, complete delivery or permission to merge

#### Scenario: Renamed managed label
- **WHEN** a label is renamed to a documented current name or historical alias
- **THEN** its managed role still matches case-insensitively and its current assigned colour is used
- **AND** an arbitrary unrecognised rename remains an unmanaged label until the compatibility mapping is updated, without inference from source-repository ids, colour, substrings or CI

#### Scenario: Missing or invalid managed label colour
- **WHEN** an assigned managed stage label has a missing or invalid colour
- **THEN** its stage chip remains visible using neutral theme text with the existing contrast safeguard and unchanged raised fill
- **AND** the colour fallback does not authorize a chip when the managed label itself is absent

#### Scenario: Cached and held rows lose a managed label
- **WHEN** an authoritative eligible label-bearing read removes the final managed label from a cached, pinned, held or coordinator row
- **THEN** the next row projection removes its stage chip without stale stage text, accessibility, tooltip or empty metadata reservation
- **AND** unrelated labels, row height, source identity, guarded actions and existing refresh eligibility remain intact
- **AND** motion previews use the same label-only projection and remain noninteractive

### Requirement: Optional build review history
Git SHALL interpret published crew.round as the current build/review round, not a completed-review count. For an assigned Build stage, missing, invalid or first-round metadata SHALL show Build; current round 2 and later SHALL show Build n. Plan reporting and approval SHALL NOT advance the caption. crew.round, crew.finding and crew.approved SHALL NOT determine stage, invent history or create tooltips.

#### Scenario: First return from review
- **WHEN** the Build terminal reports current round 2 after its first actual requested-changes review and the PR carries a managed Build label
- **THEN** its plain chip reads Build 2 without a finding tooltip
- **AND** later current rounds advance the same chip's build number without adding another visible stage

#### Scenario: Older Crew has no review metadata
- **WHEN** terminal labels omit round, finding and approval metadata and the PR carries a managed Build label
- **THEN** the stage remains usable with canonical Build and no round or finding tooltip text
- **AND** absent findings are not replaced with invented text

#### Scenario: Approval metadata is not a fourth stage
- **WHEN** a terminal publishes crew.approved while GitHub labels still show Review or Build
- **THEN** the assigned managed label continues to determine the chip
- **AND** no CI-dependent chip or extra agent action is inferred from that SHA

#### Scenario: Spawn plan approval and implementation
- **WHEN** a ship task is spawned with current round 1, reports its plan, receives approval and begins implementation without any requested-changes review
- **THEN** each lifecycle step shows Build with no number only if a managed Build label is assigned, and otherwise shows no stage chip
- **AND** only a real requested-changes review advancing the published current round to 2 produces Build 2 on an assigned Build stage

### Requirement: Tight bottom-right plain stage projection
The one assigned managed-stage control SHALL use plain Build, Review, Approved or Ready text on the bottom-right checks line, assigned-colour-derived text, unchanged raised fill and 6px side padding, without emoji, outline or tooltip. Current round 1 SHALL show Build; n >= 2 SHALL retain Build n. Titles SHALL occupy their existing content width except a live fallback robot. Probes SHALL measure the same caption/style without navigation handlers.

#### Scenario: Full-width title and supplied round
- **WHEN** normal or narrow rows show any assigned managed stage, including supplied current Build rounds
- **THEN** the title truncates only at the right content edge with no stage reservation
- **AND** exactly one bottom-right chip is visible, and changing the round invalidates its measured caption
- **AND** side padding is 6px, row height remains 74px and the metadata-line height and trailing anchor are unchanged

#### Scenario: Preserved role actions
- **WHEN** the visible stage is activated
- **THEN** fresh guarded Build, Approved and Ready targets focus their build owner and Review focuses its reviewer
- **AND** unavailable targets remain dimmed/inert with accessible semantics, while probes and ghosts cannot navigate
