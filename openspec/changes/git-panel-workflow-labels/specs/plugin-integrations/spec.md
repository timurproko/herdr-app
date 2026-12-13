# Spec Delta

## MODIFIED Requirements

### Requirement: GitHub label presentation
Git PR cards SHALL display only assigned managed delivery-workflow stage labels, collapsed into the existing single bottom-right chip. All other GitHub labels SHALL be absent from card content and tooltips, with no empty label reservation. Managed captions, aliases, precedence, assigned-colour text, raised fill, 6px side padding, availability and guarded actions SHALL remain unchanged. The strip SHALL stay bounded and right-aligned without extra row height.

#### Scenario: Under review label
- **WHEN** a PR has the label named `🤖 Under review` with GitHub colour `840479`
- **THEN** the row displays one plain `Review` chip at the bottom-right content edge, without an emoji, outline or separator dot before the group
- **AND** no duplicate title-line stage or stage tooltip appears
- **AND** its readable purple text derives from that assigned hex while the existing subtle raised fill and 6px side padding remain unchanged, rather than becoming an ordinary GitHub-colour pill

#### Scenario: Several labels in a narrow panel
- **WHEN** assigned labels include several managed aliases and unrelated labels beside the preceding metadata
- **THEN** only the winning managed stage appears in the bounded single-height strip, with existing alias collapse and deterministic precedence
- **AND** unrelated labels do not consume visible or measurement width, cause task compaction or enter clipping-summary tooltips
- **AND** existing stage overflow and whole-task compaction rules remain unchanged without overlap or a lone ellipsis

#### Scenario: Different hues and extreme colours on dark palettes
- **WHEN** managed labels with green, amber, purple, red, blue, near-black or near-white colours appear on a dark panel palette
- **THEN** managed stages derive their text from the assigned hex with the existing enabled-text contrast safeguard, while retaining unchanged raised fill and no outline
- **AND** colours of unrelated labels neither create a pill nor affect stage colour selection

#### Scenario: Light palette and palette changes
- **WHEN** the effective panel palette is light or changes between light and dark
- **THEN** managed-stage text remains readable against its existing raised chip fill without changing that fill
- **AND** unrelated labels remain hidden without requiring a restart

#### Scenario: Shared rendering and invalid colour
- **WHEN** labels appear in ordinary or coordinator views, in either tab, or in pinned, held and motion-preview rows
- **THEN** all use the same workflow-only presentation without changing left-run spacing or row geometry
- **AND** an invalid or missing managed colour uses the existing neutral theme fallback rather than hiding its stage
- **AND** native measurement probes and motion-preview controls remain noninteractive

#### Scenario: Stable right content anchor
- **WHEN** rows with different task progress, check widths, absent checks or absent tasks display assigned labels at the same panel width and zoom
- **THEN** the managed chip retains its established reduced trailing gap, not the panel border
- **AND** adding or removing unrelated labels adds no separator, placeholder or width reservation and does not alter line geometry or row height
- **AND** removing the final managed label removes the entire right-hand label reservation even if unrelated labels remain assigned

#### Scenario: Dependency and repository-specific labels
- **WHEN** a PR has only labels such as `dependencies`, `github_actions` or arbitrary repository-specific names
- **THEN** its card shows none of those labels as pills, buttons, hover text, accessibility text or hidden measurement text
- **AND** tasks, checks, separate review-decision content and ordinary PR actions remain unchanged

### Requirement: Bounded coordinator render work
Coordinator Open and Closed SHALL reveal ten presentation items initially and append ten near the bottom while keeping every revealed unfolded row of the selected mounted batch present. There SHALL be no viewport spacers or replacement-page footer. Pure row/measurement caches SHALL keep native render work within measured budgets; if 200 mounted rows exceed about 35ms, a measured safe cap SHALL use only one quiet end Show more row. Revealing SHALL start no GitHub inventory read.

#### Scenario: Native scrolling without a JavaScript event
- **WHEN** a native scrollbar drag, track click or keyboard action moves through the revealed content without a JavaScript callback
- **THEN** the viewport shows real mounted rows, never an empty virtual spacer
- **AND** totals still cover the complete inventory and enrollment stays outside the scroller

#### Scenario: Incremental reveal and fitting content
- **WHEN** the list nears its bottom on a received wheel, pointer-over-list or size event, or a post-batch layout check finds that it does not yet overflow
- **THEN** another ten known presentation items are revealed until content overflows, the inventory ends or the measured safe cap is reached
- **AND** dragging to the bottom without an observable event reveals the next batch on the next received event, not through a claimed scrollbar observer

#### Scenario: Atomic section reveal
- **WHEN** a reveal or safe-cap boundary would end with an unfolded repository header
- **THEN** the header is held for the next batch with at least its first row or visible notice, never rendered alone or together with body Loading
- **AND** after every reveal and state transition each rendered unfolded header has a row or visible notice beneath it
- **AND** settled sections with no eligible row or notice disappear after rows move tabs, expire or are authoritatively absent, while intentionally folded eligible sections keep their headers

#### Scenario: Long Closed inventory
- **WHEN** complete coordinator render builds are measured for 30, 60, 100 and 200 mounted PRs
- **THEN** measurements report actual built counts, cold/warm scope and any chosen cap, targeting below 20ms at 100 rows
- **AND** deterministic regressions bound per-row and mounted-tree operations/elements instead of asserting the obsolete viewport-window ceiling

#### Scenario: Measured safe mounted batch
- **WHEN** 200 mounted PR rows exceed the measured safe native build budget
- **THEN** each mounted batch is capped at 60 PRs and 100 presentation items, with one quiet end Show more control and no page counter or Previous control
- **AND** the control advances the batch, cycling the final batch back to the first so earlier rows remain reachable
- **AND** excess arrivals at a full row cap wait for a free slot or explicit batch cycle instead of evicting already revealed PRs

#### Scenario: Repeated row text and labels
- **WHEN** coordinator rows share natural-width metadata strings
- **THEN** native intrinsic widths are measured once per distinct zoom, style and string in a bounded cache, with at most one pending probe per snapshot
- **AND** current available line width still selects semantic shortening without guessed character budgets
- **AND** stale-context or prior-zoom callbacks cannot poison current measurements
- **AND** each row builds at most one managed stage chip, while unrelated assigned labels create no pills, measurement text or tooltip inventory

#### Scenario: Snapshot-safe row caching
- **WHEN** unchanged PR facts are rendered again
- **THEN** pure facts, strings, styles and text measurements may be reused while native elements and callbacks register in the current snapshot
- **AND** native build timings are not claimed as live desktop paint or input latency

#### Scenario: Refresh or appended facts while scrolled
- **WHEN** known rows arrive or same-context facts refresh
- **THEN** the surviving row anchor, folded sections, full internal counts and fixed row geometry are retained
- **AND** accepted native anchor requests unconditionally request a subsequent layout, even when both fade flags are unchanged
- **AND** a genuine context change cannot inherit incompatible facts or scroll requests

#### Scenario: Ordinary pins and older rows
- **WHEN** ordinary Git loads another cursor page, refreshes an expanded list or resolves an older active PR
- **THEN** its existing pagination, pinned row, no-jump row geometry and pin-motion behavior remain intact
- **AND** the shared scroll hints do not replace its existing explicit load or retry control

#### Scenario: Unresolved section within the existing watchdog budget
- **WHEN** unresolved repositories render or recover alongside collected facts
- **THEN** cold Loading and immediately visible actionable notices introduce no render-time measurement, notification or diagnostic IO, and repository headers wait until Loading disappears
- **AND** the 50 ms render watchdog and existing PR-row cap remain unchanged

### Requirement: Four managed pull request stages
Git SHALL derive Build, Review, Approved or Ready only from assigned managed labels and documented aliases using existing reads. Without a managed label, Git SHALL show no stage chip or fallback robot. One bottom-right chip SHALL use assigned-colour-derived text and unchanged raised fill, without title reservation or tooltip. CI, review decisions and agent metadata SHALL NOT invent stage or promote Approved to Ready.

#### Scenario: Current and historical label names
- **WHEN** an ordinary or coordinator PR has a managed Build, Review, Approved or Ready label, with or without the managed robot prefix and with any letter case
- **THEN** its single bottom-right plain chip shows canonical Build, Review, Approved or Ready, retaining the published current round for Build
- **AND** Rework and Changes needed map to Build, and Under review maps to Review, including previous robot-prefixed names
- **AND** unrelated labels remain unchanged in underlying PR facts but hidden on the card, and managed aliases collapse without duplicate stage pills or tooltips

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
- **THEN** no stage chip, stage tooltip, stage accessibility text, fallback robot or empty stage/robot slot is shown, even if a verified live ship/fix owner or current round exists
- **AND** eligible Open/Draft rows retain guarded related-agent navigation through the existing PR menu, not an icon or hidden title-line target
- **AND** the 74px row and metadata lines remain unchanged, unrelated labels are hidden, and metadata reserves no right-hand label placeholder

#### Scenario: Planning-only build owner
- **WHEN** a live ship/fix task has only planned its linked PR, including an unapproved draft plan
- **THEN** an assigned managed Build label shows first-round Build and its guarded build-owner action, while an unlabelled plan shows no stage chip or robot
- **AND** Build asserts neither implementation approval nor completion, and a task without a PR contributes no row or chip

#### Scenario: Multiple labels and unavailable agents
- **WHEN** several managed aliases coexist or the selected stage has no live connected role target
- **THEN** deterministic precedence Build before Review before Approved before Ready produces one bottom-right plain chip with no separate robot or top chip
- **AND** within the winning role the current-name assignment wins over aliases, followed by normalized-name and exact-name ordering, so colour selection is independent of API order
- **AND** stage remains in the bounded coordinator group even when unrelated labels precede it in underlying PR facts; unrelated labels are not rendered
- **AND** unavailable Build, Review, Approved and Ready remain dim and inert without a tooltip or fallback PR action

#### Scenario: Assigned Ready is not computed readiness
- **WHEN** the PR carries Ready, including when its displayed checks or separate review decision disagree
- **THEN** its managed chip reads Ready with that label's derived text colour and guarded build-owner navigation
- **AND** green checks or an approved review without that assignment never synthesize Ready
- **AND** the app does not claim to have evaluated required checks, complete delivery or permission to merge

#### Scenario: Renamed managed label
- **WHEN** a label is renamed to a documented current name or historical alias
- **THEN** its managed role still matches case-insensitively and its current assigned colour is used
- **AND** an arbitrary unrecognised rename remains an unmanaged label hidden from cards until the compatibility mapping is updated, without inference from source-repository ids, colour, substrings or CI

#### Scenario: Missing or invalid managed label colour
- **WHEN** an assigned managed stage label has a missing or invalid colour
- **THEN** its stage chip remains visible using neutral theme text with the existing contrast safeguard and unchanged raised fill
- **AND** the colour fallback does not authorize a chip when the managed label itself is absent

#### Scenario: Cached and held rows lose a managed label
- **WHEN** an authoritative eligible label-bearing read removes the final managed label from a cached, pinned, held or coordinator row
- **THEN** the next row projection removes its stage chip without stale stage text, accessibility, tooltip, fallback robot or empty metadata reservation
- **AND** unrelated labels remain preserved in underlying facts and hidden from cards; row height, source identity, guarded actions and existing refresh eligibility remain intact
