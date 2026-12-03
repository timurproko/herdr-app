# Design

## Context

See `proposal.md` for motivation and the spec delta for the behavior contract. The current `main.js` projection explicitly turns an absent `pr.stage` into Build for Open/Draft rows after finding a live ship/fix owner. It then injects that stage into the label presentation without mutating GitHub facts. `renderPullRow` suppresses `agentButton` whenever a stage descriptor exists, so removing that descriptor naturally restores the existing robot path.

`verdictChip` deliberately resolves a synthetic Approved descriptor to reuse guarded build-owner navigation; that is separate left-run review text, not an assigned-stage chip. `RowPresentations` caches immutable row facts plus a dynamic stage caption, while aggregate presentation memory retains target explanations. These consumers must remain coherent after a label-bearing refresh removes a stage. Existing lower-line layout already distinguishes managed-stage padding, ordinary-only label padding and no labels.

## Goals / Non-Goals

**Goals:** Make the stage-presence boundary explicit while retaining existing navigation authority, fixed row structure, label colour fallback and refresh eligibility. Reuse shared row rendering across ordinary, pinned/held, coordinator and ghost presentations.

**Non-Goals:** Change role matching, stage aliases or precedence; compute delivery readiness; change stage width, glyph size, header alignment or global trailing constants; add GitHub reads, polling, settings, credentials or runtime migrations. No host binary or live desktop modifications.

## Decisions

### Gate displayed stage resolution on the assigned stage

Remove the `pr.stage ?? 'build'` and no-label live-owner branches from displayed stage resolution. Keep authoritative label facts unchanged. Preserve `verdictChip`'s existing guarded build-owner resolution, even when the actual PR has no stage, because review-verdict navigation does not imply a stage chip.

Rejected: hiding neutral-colour chips or filtering labels only at paint time. That would hide real managed labels with invalid colours, retain phantom interaction/accessibility or layout state, or let metadata recreate a stage elsewhere.

### Restore the existing guarded robot path, not a second Build action

When no stage descriptor exists, use the existing `agentButton` path. Audit its current-source, live-agent, membership and ghost guards for the newly reachable ship/fix rows. Preserve immediate navigation and existing pin-motion/held-sidebar rules. A stale captured chip or robot must not acquire authority from replacement facts. No new stage-only tooltip, accessibility label or Build round may leak into no-label rows.

Rejected: retaining an invisible Build control or discarding agent navigation entirely. Neither matches the existing no-stage behavior requested in the brief.

### Leave row geometry and label-strip policies shared

Keep the 74px three-line row. Absent stages do not reserve metadata width; only a genuinely available title robot reserves its existing 24px target. Ordinary-only pills end at the established icon-centre edge, managed strips retain the reduced 6.5px row-edge gap, and label-free metadata has no trailing placeholder. Do not copy stage padding onto ordinary-only strips or shift header/robot axes to compensate for the removed chip.

Cover real managed labels with missing/invalid colours separately: their chip stays present with the existing neutral contrast-safe colour.

### Audit fixtures before relying on targeted green tests

Search source, tests, native fixture inputs and README/testing/architecture guidance for no-label Build, planning-only Build and round-fallback expectations. Replace fallback assertions with label-only assertions; keep positive Build-round assertions on actual managed Build labels. Retain the native fixture contract checks when adding a dedicated no-label matrix, rather than weakening them to accept a changed fixture accidentally.

Minimum automated scope: stage mapping/chips/colours/box/trailing geometry; row labels/tooltips/right-edge/geometry; agent links and stale actions; entry motion/pin retention and held/coordinator/cache transitions; native fixture contract. Use `node scripts/test-ci.mjs --list --windows` and `--list --linux` to identify affected CI entries, then run only those entries with CI's `--experimental-vm-modules` flag (and packaged build where required). Do not run `npm test` or the whole CI suite locally.

### Use identical disposable visual inputs before and after

Extend `tests/features/pr-stage-native.mjs` as needed so one fixture includes Build, Review, Approved, Ready, no labels with a live ship/fix owner, no labels without an agent, and ordinary-only labels. Include an invalid/missing-colour managed case. Capture baseline and changed output at zoom 1 and 1.3, using the same fixture inputs, ordinary/coordinator columns and pinned phases. Baseline source comes from the untouched task-start commit, not an edited installed mod. Inspect before/after screenshots for chip removal, unchanged managed chips, robot geometry, ordinary-pill alignment and no blank trailing stage slot.

Keep screenshots, logs and disposable homes under `C:/Users/tprokopiev/.crew/tasks/git-panel-no-label`, outside the checkout. Use the existing checksum-verified Herdr host fixture isolation. Stop every owned app/Core/server in cleanup before reporting. These screenshots are synthetic native UI evidence, not live GitHub or live-agent interaction proof.

## Risks / Trade-offs

- Restored robot path has different title occupancy than the removed stage → retain only its existing 24px target and test normal/narrow widths at 100% and 130% without changing row height.
- Synthetic verdict resolution could be mistaken for stage inference → test unlabelled PRs with review verdicts: left-run verdict navigation survives but no trailing stage appears.
- Cached presentation can retain an old label strip after final managed-label removal → test authoritative label removal/re-addition, ordinary-only labels and unchanged narrow check reads across ordinary, held and coordinator contexts.
- Fixture drift can leave CI red despite a focused test passing → search all fallback assertions, inspect both CI plans and run the affected scope, including native fixture contract tests.
- Host proof may be unavailable → report the exact binary/archive blocker and do not claim screenshots or relax checksum/isolation guards.

## Migration Plan

No durable data migration is needed: the fallback is display-only, and cached GitHub facts remain authoritative. After plan approval, implement and validate in this worktree, then publish through the normal guarded Git push path to the existing draft PR. Rollback is a source revert; do not modify GitHub labels or portable preferences. Do not merge or manually mark ready.
