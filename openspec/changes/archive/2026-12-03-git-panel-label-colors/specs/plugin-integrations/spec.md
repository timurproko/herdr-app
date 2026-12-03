# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Three managed pull request stages`
- TO: `### Requirement: Four managed pull request stages`

## MODIFIED Requirements

### Requirement: GitHub label presentation
Unmanaged labels SHALL retain exact names/emoji and rounded 18px GitHub-colour pills: dark palettes use 18% tint, readable text and a 30% border; light palettes use solid fill and contrast text. Managed aliases SHALL use one bottom-right plain chip with assigned-colour-derived text, unchanged raised fill, 6px side padding and no emoji/outline or tooltip. The group SHALL remain ordered, bounded and right-aligned without extra row height.

#### Scenario: Under review label
- **WHEN** a PR has the label named `🤖 Under review` with GitHub colour `840479`
- **THEN** the row displays one plain `Review` chip at the bottom-right content edge, without an emoji, outline or separator dot before the group
- **AND** no duplicate title-line stage or stage tooltip appears
- **AND** its readable purple text derives from that assigned hex while the existing subtle raised fill and 6px side padding remain unchanged, rather than becoming an ordinary GitHub-colour pill

#### Scenario: Several labels in a narrow panel
- **WHEN** assigned labels do not all fit beside the preceding metadata
- **THEN** they remain one right-aligned group in their existing relative order, except duplicate managed aliases collapse to one stage, within a bounded single-height strip rather than expanding the panel or row height
- **AND** pill words remain whole while task compaction and secondary review-text reduction can make room; only remaining overflow clips the label group without overlap or a lone ellipsis
- **AND** tooltips expose complete clipped or omitted unmanaged names without reintroducing managed-stage aliases, findings or agent-action tooltips

#### Scenario: Different hues and extreme colours on dark palettes
- **WHEN** green, amber, purple, red, blue, near-black or near-white labels appear on a dark panel palette
- **THEN** unmanaged pills use GitHub's perceived-lightness and HSL adjustment formula, an 18% original-colour background and a 30% adjusted-text-colour border
- **AND** very dark labels acquire readable lighter text while already light labels are not unnecessarily lightened
- **AND** managed stages derive their text from the same assigned hex with an enabled-text contrast safeguard, while retaining their unchanged raised fill and no outline

#### Scenario: Light palette and palette changes
- **WHEN** the effective panel palette is light or changes between light and dark
- **THEN** unmanaged pills follow that palette without a restart, using solid original colours and GitHub's contrast-selected black/white foreground on light palettes
- **AND** near-white light-mode pills receive GitHub's darkened translucent border so they remain distinguishable from their surroundings
- **AND** managed-stage text remains readable against its existing raised chip fill without changing that fill

#### Scenario: Shared rendering and invalid colour
- **WHEN** labels appear in ordinary or coordinator views, in either tab, or in pinned and motion-preview rows
- **THEN** all use the same palette-dependent right-aligned presentation without changing left-run spacing or row geometry
- **AND** an invalid or missing colour uses a neutral theme fallback rather than producing invalid colours or hiding its label
- **AND** native measurement probes and motion-preview controls remain noninteractive

#### Scenario: Stable right content anchor
- **WHEN** rows with different task progress, check widths, absent checks or absent tasks display assigned labels at the same panel width and zoom
- **THEN** each label group's rightmost visible control ends at its established right content edge whether or not a title-line fallback robot is present
- **AND** unmanaged pills retain their existing content edge and stages retain their existing reduced trailing gap, not the panel border
- **AND** adding or removing the final label adds no separator and does not alter line geometry or row height

### Requirement: Four managed pull request stages
Git SHALL derive Build, Review, Approved or Ready from assigned managed labels and documented aliases using existing reads. Without a managed label, an Open/Draft PR with a verified live ship/fix target SHALL retain Build fallback. One plain bottom-right chip SHALL use assigned-colour-derived text and unchanged raised fill, without title reservation or tooltip. CI and review decisions SHALL NOT determine stage or promote Approved to Ready.

#### Scenario: Current and historical label names
- **WHEN** an ordinary or coordinator PR has a managed Build, Review, Approved or Ready label, with or without the managed robot prefix and with any letter case
- **THEN** its single bottom-right plain chip shows canonical Build, Review, Approved or Ready, retaining the published current round for Build
- **AND** Rework and Changes needed map to Build, and Under review maps to Review, including previous robot-prefixed names
- **AND** unrelated labels remain unchanged and managed aliases collapse without duplicate stage pills or tooltips

#### Scenario: Existing label reads and refresh
- **WHEN** a list, targeted older-active or coordinator PR read returns label arrays or a connection, including null or empty labels
- **THEN** stage uses the same normalized labels plus existing verified live build-target evidence without another request
- **AND** existing refresh, source-machine routing and stale-reply guards apply to stage updates and removal
- **AND** narrow check/state safety reads preserve the last authoritative labels and stage colour

#### Scenario: Approved while checks are pending or failed
- **WHEN** the assigned managed label is Approved and checks are pending, failed or successful
- **THEN** Approved retains its label-derived caption colour and uses the same guarded build-owner navigation as Build, dim and inert if unavailable
- **AND** CI remains exclusively in the checks item, with no approved-CI-running or Review check CI chip
- **AND** required GitHub checks remain the merge gate; the app does not promote or merge the PR

#### Scenario: No managed label
- **WHEN** an Open/Draft PR has no managed stage label and a verified live ship/fix target exists
- **THEN** one bottom-right Build chip replaces its title-line robot and retains guarded build-agent focus, using neutral fallback colour in the absence of an assigned managed colour
- **AND** missing, invalid or first-round metadata produces Build, not Build 1 or Build 2
- **AND** a row without a managed stage or verified live build target invents no stage; other fallback navigation remains unchanged

#### Scenario: Planning-only build owner
- **WHEN** a live ship/fix task has only planned its linked PR, including an unapproved draft plan
- **THEN** it uses the same first-round Build caption and build-owner action as initial implementation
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

### Requirement: Role-aware stage navigation
Build, Approved and Ready SHALL target ship or fix terminals by validated full crew.pr identity or matching repository/head branch. Review SHALL target only crew.kind=review terminals whose crew.pr matches the PR, never by branch. Live connected targets SHALL focus their existing machine-qualified terminal without opening GitHub. Separate review-verdict text SHALL use the same guarded build-owner action.

#### Scenario: Worker and reviewer share a PR
- **WHEN** ship and review terminals share the same full crew.pr URL while the reviewer sits on the base branch
- **THEN** Build, Approved, Ready and review-verdict text focus the ship terminal and Review focuses the reviewer
- **AND** an identically numbered PR in another repository never matches

#### Scenario: Branch fallback is build-only
- **WHEN** a ship or fix terminal lacks crew.pr but has the verified repository and PR head branch
- **THEN** it can be the build-owner target for Build, Approved, Ready or a verdict
- **AND** a review terminal without matching crew.pr cannot become a target through branch, footer or tab-name inference

#### Scenario: Exact identity outranks branch
- **WHEN** a ship terminal explicitly links another PR but its branch matches this PR, or a review terminal links another repository's same PR number
- **THEN** that terminal is not a stage target for this PR
- **AND** multiple eligible matches prefer exact PR identity, then the selected terminal, then stable model order

#### Scenario: Captured action becomes stale
- **WHEN** a target ends, moves, changes role or PR, disconnects, or the panel's captured context, stage or verdict becomes invalid before a click
- **THEN** the click does not focus a replacement terminal or open GitHub accidentally
- **AND** coordinator navigation still requires fresh verified same-home membership and exact captured task identity

#### Scenario: Preview and row actions
- **WHEN** a stage or verdict is rendered in a motion preview or activated in an ordinary row
- **THEN** previews remain noninteractive and live labels use their guarded agent action without also activating the row
- **AND** unavailable stage and verdict targets remain dim and inert without tooltips

### Requirement: Tight bottom-right plain stage projection
The one stage control SHALL use plain Build, Review, Approved or Ready text on the bottom-right checks line, assigned-colour-derived text, unchanged raised fill and 6px side padding, without emoji, outline or tooltip. Current round 1 SHALL show Build; n >= 2 SHALL retain Build n. Titles SHALL occupy their existing content width except a live fallback robot. Probes SHALL measure the same caption/style without navigation handlers.

#### Scenario: Full-width title and supplied round
- **WHEN** normal or narrow rows show any managed or initial-build stage, including supplied current Build rounds
- **THEN** the title truncates only at the right content edge with no stage reservation
- **AND** exactly one bottom-right chip is visible, and changing the round invalidates its measured caption
- **AND** side padding is 6px, row height remains 74px and the metadata-line height and trailing anchor are unchanged

#### Scenario: Preserved role actions
- **WHEN** the visible stage is activated
- **THEN** fresh guarded Build, Approved and Ready targets focus their build owner and Review focuses its reviewer
- **AND** unavailable targets remain dimmed/inert with accessible semantics, while probes and ghosts cannot navigate

### Requirement: Consistent Git stage and verdict boxes
Git stage controls SHALL share one fixed width from the widest natural caption in Build, Review, Approved, Ready and Build 2–99 plus 6px padding per side. Verdicts and larger rounds SHALL NOT widen that set. Width SHALL follow the interface font/style and zoom, never available space or historical labels. Stage and verdict controls SHALL retain 18px height, centred text and guarded interactions.

#### Scenario: Common geometry across captions
- **WHEN** ordinary or coordinator rows show Build, Build 2 through Build 99, Review, Approved or Ready at 100% or 130% zoom
- **THEN** all stage controls use the same width, with the widest finite-set caption retaining exactly 6 logical pixels on either side and shorter captions centred
- **AND** the size accounts for the entire finite set even when captions are absent, without extra allowance or fill-width growth
- **AND** hover, focus and click share that box without a repeat-only tooltip or a changed title reservation or block height
- **AND** changing interface font/style at unchanged zoom remeasures the box and rejects callbacks from the retired font/style

#### Scenario: Rare longer round
- **WHEN** an accepted Build caption contains more than two round digits and exceeds the fixed box's content width
- **THEN** it clips or ellipsises inside the same width and an overflow tooltip exposes its complete original caption
- **AND** switching between statuses, missing round data and accepted rounds never enlarges the shared width or changes accepted round metadata

#### Scenario: Independent verdict presentation
- **WHEN** a PR has an Approved or Changes requested GitHub review decision
- **THEN** at most one corresponding verdict control occupies its existing position in the left metadata run using only its own natural caption width and normal padding
- **AND** Changes requested is displayed as Changes, with Changes requested in its tooltip and accessible name; Approved remains unchanged
- **AND** it neither replaces the stage nor adds a second chip at the right
- **AND** it never contributes to the shared stage width or creates a second metadata line
- **AND** existing overflow priority yields the whole verdict before clipping checks or compact task fractions, preserving its action and unavailable-state handling

#### Scenario: Long title and retained presentations
- **WHEN** long-title rows appear in ordinary, coordinator, pinned, scrolling, probe or ghost presentations at either zoom
- **THEN** existing title truncation and full-title hover remain intact and the stage/verdict does not gain a title-line reservation
- **AND** visible, probe and ghost stages use identical sizing, while probes and ghosts retain their noninteractive behavior
- **AND** released stage space remains available to checks, tasks and review metadata without earlier truncation than the baseline

## ADDED Requirements

### Requirement: Managed stage text follows assigned label colour
Managed stage text SHALL derive deterministically from the winning assigned label's valid six-digit GitHub colour, not a per-stage palette. Dark-theme text SHALL be lightness-adjusted and contrast-corrected to at least 4.5:1 against the unchanged raised chip fill before existing unavailable-target dimming. Extreme colours SHALL remain bounded. Missing or invalid colour SHALL use one neutral theme fallback without changing caption, fill or geometry.

#### Scenario: Four workflow colours and arbitrary recolour
- **WHEN** Build, Review, Approved and Ready have ochre, purple, lime and green GitHub colours, or any of those assignments is recoloured to another valid hex
- **THEN** each chip's enabled text is a deterministic readable tint of its own assigned colour, without a hard-coded stage colour table
- **AND** the same transform applies to an arbitrary recolour while the quiet dark fill, outline-free style and existing geometry remain unchanged

#### Scenario: Black white malformed and missing colours
- **WHEN** an assigned managed colour is near-black, near-white, missing or malformed
- **THEN** valid colours are clamped and contrast-corrected while invalid or missing colours use neutral theme text with the same readability safeguard
- **AND** no invalid native colour, raw-dark illegible text, new border or stage-specific fallback is produced

#### Scenario: Recolour refresh retains last-good presentation
- **WHEN** the next eligible existing label-bearing PR read succeeds after a repository label recolour
- **THEN** its caption and derived text colour update together without a release, restart or extra per-PR label request
- **AND** failed, deferred or superseded reads retain the last-good caption and colour under the existing cooldown, cache, source-machine and warm-retention rules
- **AND** collapsed or session-final cached groups retain their existing read eligibility; no new colour polling is introduced and check-only reads do not refresh labels
