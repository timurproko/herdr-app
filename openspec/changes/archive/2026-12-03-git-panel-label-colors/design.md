# Design

## Context

See proposal.md for motivation. The person's reference screenshot (Clipboard-2.png supplied by the coordinator) identifies the existing bottom-right Build/Approved buttons, not ordinary GitHub label pills. Preserve their quiet dark raised fill and all geometry; change only stage selection and derived text colour.

Observed current implementation:

- `pulls.js::PR_FIELDS` includes `labels` for gh JSON reads. `pullListArgs` and `targetPullArgs` already select `labels(first:100){nodes{name color}}` in their existing GraphQL operation. `pullLabels` normalizes both array and connection results, retaining exact names and validating six-digit hex into `#rrggbb` (invalid colours become null).
- `pullRow` calls `pullStage` on assigned labels. It does NOT calculate a stage from checks or `reviewDecision`. The latter drives the separate left-run GitHub verdict. `refreshPullFacts` deliberately preserves labels/stage during narrow check/state safety reads.
- `MANAGED_STAGES` matches three roles, with Build before Review before Approved. `stageLabels` collapses managed aliases to one canonical caption, already carrying the chosen assigned label's colour. `main.js::stageChip` ignores that colour in favour of amber/purple/green palette constants and uses `t.raised` fill.
- `stageDescriptor` has a row-only no-label Build fallback for an open/draft PR with a verified live ship/fix target. Optional current rounds retain Build n; no target or an unlabelled closed/merged PR does not invent a stage. This is the existing derivation to retain for non-workflow repositories, not a CI/review calculation to restore.
- Ordinary page, older selected-PR and coordinator task/All reads share bounded Git read caching, rate/cooldown policy and machine-qualified transport. Coordinator actions additionally need fresh same-home membership. Folded groups are quiet after bootstrap, except the selected ordinary pin's independent targeted read.

Read-only upstream references: MyWorkflows main `docs/ready-label-rollout.md`, `docs/plans/ready-label.md` and `labels/base.json` on `fix/ready-label-semantics`. At planning time both main documentation and that branch's manifest still say blue Approved (`0969da`); the brief explicitly describes the in-progress correction to lime Approved and green Ready (`1a7f37`). This consumer must follow the actual repository assignment colour in either case, never enforce either palette or compute readiness itself.

## Goals / Non-Goals

**Goals:** Four label-authoritative stages; a deterministic readable colour transform; no new GitHub requests; unchanged style, geometry, interactions and warm retention. A successful next eligible PR refresh changes the colour in place.

**Non-Goals:** A readiness evaluator, label writer, live manifest synchronizer, cross-repository label-id mapping, workflow/caller changes, periodic label polling, production app deployment or native patch. No recolouring of separate GitHub review-decision verdict controls or unrelated label pills.

## Decisions

### 1. Retain the existing routed PR reads

Keep/add assertions for the current labels name/colour selections in the paginated, targeted and gh-array paths rather than introduce a per-PR label endpoint. Reuse normalization and keep the selected assigned colour through shared fact, page and presentation snapshots. Colour-only changes must invalidate the existing immutable label presentation signature; safety reads must not null it out.

Reads still execute on the source machine (local gh or that remote space's existing routed gh), with captured machine/repository/enable generations, admission, single-flight, cooldown, retry and stale-publication guards. No local credential or repository substitution for a remote space. A failed, deferred or superseded refresh preserves the last-good caption and colour together.

Alternative rejected: fetching label definitions or the workflow manifest on every render/PR. It adds requests, latency and independent stale data when the existing PR payload already has the authoritative colour.

### 2. Four stable roles, documented names and conservative conflict resolution

Extend the compatibility snapshot to `merge-ready` / Ready. Match exact documented current names case-insensitively after existing whitespace/optional robot-prefix normalization: build, review, approved, ready. Preserve historical Build/Rework/Changes needed, Review/Under review, Approved and robot-prefixed variants. Unknown substrings and colours confer no role. Display canonical title-case Build, Review, Approved or Ready; retain the existing optional Build n current-round presentation, not a new stage.

Stable role keys describe the mapping; MyWorkflows reference GitHub ids are NOT ids in consumer repositories. The panel only receives assignment names/colours and cannot identify an arbitrary rename by a source-repository id. A rename to another documented spelling/alias still matches; an unrecognised rename remains an ordinary label until the shipped compatibility names are updated. It must not be guessed from colour, CI, reviewDecision or a substring. This explicit limit avoids falsely claiming automatic arbitrary-rename support.

When several managed roles coexist, preserve conservative precedence **Build > Review > Approved > Ready**. It is deterministic display only, not a recreation of the workflow's timeline-based assignment reconciliation. Collapse all competing aliases into one control. Within the winning role prefer an assigned exact current name (case-insensitive) over a historical alias; break remaining ties by normalized name then exact name, independent of API order, and take that exact assignment's colour. Invalid colour on the selected assignment uses neutral fallback, never a different stage's colour.

Alternative rejected: Ready always wins, or sorting by colour/API order, which could overstate readiness or change after pagination. The app does not fetch assignment history or mutate conflicting labels.

### 3. Derive text colour, never change the chip's fill

Use the existing attributed Primer HSL/lightness transform in `label-colors.js` as the starting foreground for a stage-only helper. For example, on a dark palette the existing formula maps `9a6700` to approximately `f6a400` and `1a7f37` to approximately `2ed45d`, comparable in brightness to the screenshot's ochre/green rather than unreadably dark raw text. Do NOT use the helper's pill background/border: `stageChip` keeps `t.raised`, the existing radius, zero outline and existing hover/focus treatment.

Validate six-digit GitHub hex with the existing normalizer. Compute the candidate using the existing perceived-lightness/HSL conversion, clamp channel/lightness values, then check WCAG relative luminance contrast against the effective raised chip fill. If below 4.5:1 for normal enabled small text, deterministically mix toward the higher-contrast black/white endpoint using a bounded search until the quantized result meets 4.5:1; this also caps extreme dark/light inputs. Use the same contrast safeguard on light themes without altering other label-pill rendering. Do not preserve hue at the expense of illegible text. No per-stage colour switch exists. Missing/invalid label colour and synthetic no-label Build use one neutral theme foreground fallback, contrast-corrected if needed, on the same raised fill.

Existing unavailable-agent opacity remains intentionally dim and inert; contrast assertions concern the normal enabled colour before this availability treatment. Ghost/probe controls remain noninteractive and use the same presentation colours. Keep separate review-verdict styling unchanged.

Alternative rejected: raw hex text (too dark), hard-coded colours per role (cannot follow recolours), and tinted/outlined backgrounds (would change the person's requested chip style).

### 4. Preserve sizing and navigation

Add Ready to the finite stage-caption probe set; it is shorter than Approved, so the common measured width remains unchanged for the existing interface font and normal rounds. Retain 18px stage height, 6px side padding, 74px PR rows, title widths, reduced 6.5px stage trailing gap and shared header/robot axes at 100% and 130%. Do not add a title-stage, tooltip, measurement scheduler or row-level probe.

Ready uses Approved/Build's existing guarded ship/fix owner navigation; Review alone selects the reviewer. Fresh captured target/membership checks, stopped propagation, unavailable-target dimming, keyboard behavior and pin-swap animation stay unchanged. Displaying Ready asserts only that GitHub assigned it, not that Herdr verified checks or grants merge permission.

### 5. Refresh contract

A recolour appears after the next successful existing label-bearing read of that PR: manual Refresh for an expanded/admitted group, next normal applicable refresh or existing relevant invalidation. It needs no release/restart. A GitHub label-definition recolour alone is not promised to produce an assigned-label webhook; no extra polling or relay subscription is added. Narrow check safety reads do not refresh labels. Collapsed groups, session-final cached PRs and offline/cooldown contexts retain their existing quiet/read eligibility; expanding or a precise eligible invalidation/refresh supplies fresh labels rather than bypassing those protections.

## Targeted Validation Plan

Planning runs only pinned OpenSpec and PR-body validation, not code tests or native instances. After approval, use the affected entries from `scripts/test-ci.mjs::ciTestPlan`, invoked individually with its VM flag and a disposable home; never run the full `npm run test:ci` locally.

- Facts/reads: `tests/git-stages.test.mjs`, `tests/regression/pulls.test.mjs` (packaged as `dist/scripts/pulls.test.mjs`), `tests/pulls-pagination.test.mjs`, `tests/git-target-reads.test.mjs`, `tests/fleet-git.test.mjs` as affected. Fixtures cover arrays/connections, four roles/aliases/case, null/malformed colour, order-independent conflicts, Ready versus contradictory CI/reviewDecision, label removal, no-label fallback, narrow-read preservation, colour-only refreshed facts, warm retention and remote routing without extra requests.
- Presentation/actions: `tests/git-row-labels.test.mjs`, `tests/git-stage-chips.test.mjs`, `tests/pr-agent-links.test.mjs`, `tests/git-stage-box-geometry.test.mjs`, `tests/git-stage-trailing-gap.test.mjs`, `tests/git-row-geometry.test.mjs`, `tests/pr-stage-native-contract.test.mjs`. Add independent expected tint/contrast checks for requested ochre/purple/lime/green, recolour, black/white extremes and invalid input; test ordinary/coordinator/pinned/ghost/probe and both zooms. Ready has the guarded build-owner action, never reviewer/merge; old tooltip and unavailable-target rules remain.
- Build customization output with `npm run build` if required by the affected packaged tests/native proof. List only actually executed focused CI entries in the implementation report.
- Extend `tests/features/pr-stage-native.mjs` with a synthetic label-colour mode using the real production renderer. Capture before/after against this plan's pre-implementation baseline, showing Build, Review, Approved, Ready plus one same-name recolour at 100% and 130%, ordinary and coordinator rows and selected-pin/preview coverage. The old baseline may show Ready as an ordinary pill: record that honest before behavior. Use requested ochre `9a6700`, purple `840479`, green `1a7f37`, and a documented synthetic lime Approved colour if upstream's correction is not yet available; include raw hex inputs and derived text outputs in receipts rather than claiming fixture colours are a live upstream deployment.
- Keep screenshots, logs and disposable homes only in `C:/Users/tprokopiev/.crew/tasks/git-panel-label-colors`. Use the fixture's checksum-verified released host, no real credentials/agents/transports. Assert unchanged fill, measured dimensions and right-edge anchors; inspect paired screenshots. Stop every started disposable App/Core/server in finally and record shutdown before reporting. No before/after proof is claimed during planning.

## Risks / Trade-offs

- Unrecognised future rename → Explicit compatibility-snapshot limit; retain the label as unmanaged, never infer a role from colour.
- Simultaneous conflicting assignments → Conservative fixed precedence is display-only, not workflow reconciliation or merge authority.
- Colour-transform drift or low contrast at extremes → Reuse attributed Primer math, add independent luminance fixtures, stage-only bounded contrast correction; leave the chip fill unchanged.
- Cached/folded/offline recolour latency → State eligible-next-refresh semantics; preserve read budgets and last-good content rather than adding polling.
- Lime correction still in progress upstream → Consume actual assignment colour, not a bundled palette; synthetic colour fixtures cover both the requested palette and arbitrary recolours.

## Migration Plan

After plan approval implement the three outcomes in order, updating README/testing guidance and the existing capability deltas in this PR. No saved-state migration or new runtime dependency is needed. Normal customization build/deploy is sufficient after delivery; no production deployment is authorized by this task. Rollback reverts the source change and uses the existing guarded deployment path, without changing any GitHub label definition/assignment. This task publishes a draft PR only and never marks it ready or merges it.
