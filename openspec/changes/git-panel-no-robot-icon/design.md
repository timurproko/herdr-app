# Design

## Context

See `proposal.md` for motivation. This is a behavioral/spec change, not the small-fix exception: the current Four managed pull request stages, trailing alignment and pin-motion requirements explicitly permit or require fallback robots.

Read-only findings:

- `main.js:renderPullRow` calls `agentButton` only when `stageDescriptor` returns no stage. `agentButton` renders `icons/agent.svg` for eligible Open/Draft PRs with a related live terminal; coordinator and ordinary rows have separate guarded target resolution. It is an agent-jump indicator, not a label-loading placeholder.
- `stageDescriptor` already returns null without `pr.stage`; owner/round metadata cannot currently synthesize Build there. `pulls.js:pullRow` computes stage from normalized assigned labels for list and targeted reads, and both query shapes request labels.
- Both list and pinned cards call the same `pullRow` renderer. The list inventory, targeted `relatedPull`, coordinator entries, cached repository publications and retained motion snapshots are separate fact holders. `pullSelection` and `projectRepositoryEntry` prefer a matching targeted record; `RepositoryController.reconcilePulls` updates list and related rows only within that owner. This provides a concrete stale/different-publication path, not evidence that the pinned renderer intentionally infers Build.
- The implementation regression reproduces the stale-publication defect: an older retained coordinator/list row keeps no labels after a newer targeted worker read accepts Build. It fails before the repair despite both rows using the same renderer. The original screenshots' exact timing is not claimed as reproduced; the confirmed cache boundary and regression are documented in `docs/TESTING.md`.

## Goals / Non-Goals

**Goals:** Remove the visual fallback and its geometry while retaining safe navigation; reconcile label-bearing publications under existing identity and freshness boundaries; preserve label-derived stage styling and native pin-motion lifecycle.

**Non-Goals:** No new label requests or polling, ownership inference, label writes, host patches, settings, persistent PR cache, live deployment, agent/terminal mutation or unrelated panel redesign.

## Decisions

### Remove the control, not just its SVG

Remove the fallback title-line control, hover square, accessibility text and title reservation in ordinary, coordinator, pinned and ghost variants. Hiding only the SVG would leave a confusing clickable blank and reduce title space. Keep the 74px three-line row, unmanaged labels and stage trailing inset unchanged.

### Preserve agent jumps in the existing PR menu

Use a text-only `Open related agent` item in the existing PR context menu for a currently valid live target. Reuse the current machine-qualified ordinary/coordinator target resolution, capture/currentness checks and immediate agent focus. Keep ordinary row activation opening the PR, existing Open/Copy actions and stage/verdict navigation unchanged. Missing or obsolete targets cannot navigate; ghosts/probes cannot act. No new icon, modifier-click convention or invisible former icon hotspot is introduced.

The menu action uses the same navigation-first pin-motion controller when valid geometry is available; otherwise its existing safe no-motion navigation path applies. Held source pins continue to permit navigation without retargeting the sidebar.

### Fix accepted facts rather than introducing a second stage rule

Use the existing normalized assigned labels and managed-role precedence in `pulls.js` for every placement. Reproduce stale list versus targeted/coordinator facts with controlled reads and identify which publication fails to adopt the newest accepted label-bearing result. Repair that acceptance/reconciliation boundary, keeping machine, repository, PR number, plugin generation and stale-read guards. Do not overwrite fresh assignments with an older retained row or promote narrow state/check reads into authoritative label absence.

Label-bearing reads carry an enable-generation/read revision; a bounded frame snapshot of existing accepted facts projects labels/stage into older qualified rows. Narrow state/check publications preserve label authority independently of their own newer ordering. The visible list and pin consume the same accepted label snapshot for one qualified PR; adding/removing/changing a managed label changes both on the next eligible publication. Existing frozen motion geometry can remain inert until settlement, but settlement uses the latest accepted PR facts. Inconclusive reads preserve last-good facts rather than fabricating label absence.

### Validate the complete affected surface

Add no-label/label-present/agent-linked-without-label cases for list and pinned rows, plus held/coordinator/ghost variants, label removal, assigned colour, reordered page/target replies and narrow check/state refresh. Update old robot-specific geometry and entry-navigation fixtures rather than dropping their navigation assertions.

Before implementation publication, enumerate both platform CI plans through `scripts/test-ci.mjs --list` and select the entire Git and shared-panel affected set, including packaged entries and shared menu/location/pin consumers. Build fresh packaged output, run all selected entries with their CI VM flags and record exact entries/results; do not run the full unrelated suite. The plan-only PR requires spec/body validation, not an implementation test claim.

Any disposable native UI validation must coordinate screen time directly with other workers and store pictures in the Crew task folder. Stop every started disposable instance/server before reporting. No native session is needed to publish this plan.

## Risks / Trade-offs

- Moving the fallback action into a menu reduces discoverability → Preserve descriptive menu text and existing chip/verdict actions without compromising the requested icon-free row.
- Independent fact owners can disagree despite a shared renderer → Cover publication races and coordinator-to-worker transitions, not only direct renderer fixtures.
- Broad robot expectations exist in CI → Enumerate the full affected CI-plan set and migrate assertions while preserving geometry, focus and motion coverage.
- Incorrect cache sharing could cross machines or scopes → Preserve existing qualified identities, bounded session memory and disable-generation guards.

## Migration Plan

No durable data migration is needed. After approval, implement through the existing customization source/build/publication path. No installed files or live app are changed by the plan. A normal source revert restores the former behavior if needed.
