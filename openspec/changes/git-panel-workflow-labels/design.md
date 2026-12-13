# Design

## Context

See `proposal.md` for motivation. `pullLabels` retains GitHub names/colours and `pullStage` resolves the four managed roles. `stageLabels` currently returns every unrelated label plus one winning managed stage; with no managed role it returns every label. `Main.renderPullRow` sends that presentation through `RowPresentations`, which also derives label-name tooltip summaries. All ordinary, pinned, held, coordinator and ghost rows share this path.

The existing `GitHub label presentation` spec mandates unrelated pills. The `Four managed pull request stages` no-label scenario and `Bounded coordinator render work` tooltip scenario also encode the old behavior. The delta reconciles those requirements before implementation; this is why the task must pause for plan approval.

## Goals / Non-Goals

**Goals:** Apply a single presentation-only allowlist before labels reach chip rendering, measurement or tooltip summaries. Keep the existing stage-control implementation and raw PR evidence intact.

**Non-Goals:** Changing GitHub assignments, introducing role-name heuristics, adding manifest/network requests, altering review-decision chips, changing agent navigation or motion, deleting unrelated palette helpers, changing preferences or deploying to the live desktop.

## Decisions

### Filter at the existing presentation seam

Change `stageLabels` to return no labels when no managed role exists, or only its existing winning managed descriptor otherwise. Retain the current assignment selection, colour, assigned-name metadata, role precedence and alias matching. Keep `pullLabels`, `pullStage`, fetched/cached raw labels and label publication untouched.

This also prevents unrelated names from entering `RowPresentations.labelNames`, omitted-label tooltips or invisible probes. Filtering only `labelPill` rendering would leave width reservations and hover summaries, and filtering transport data would discard authoritative evidence used during refresh.

### Preserve stage controls rather than rebuild them

Leave `stageDescriptor`, `stageChip` and `stageInteraction` behavior unchanged: canonical captions, Build rounds, assigned colours, keyboard/mouse actions, live-owner guards, unavailable dimming and ghost/probe inertness remain existing responsibilities. Separate GitHub review-decision content remains as-is even when no workflow label exists.

### Regression scope

Add a focused rendered-card regression using the existing `tests/support/git-row.mjs` harness. Cover unmanaged-only and mixed assignments (`dependencies`, `github_actions`, arbitrary repository names), every managed role and historical aliases, Open/Draft/Closed/Merged, ordinary/coordinator and pinned-compatible/held/ghost contexts. Assert that unrelated names are absent from row text, tooltip/accessibility attributes and measurement probes, while raw label facts retain them. Assert no right label slot with unmanaged-only assignments, stable 74px geometry and unchanged checks/tasks.

Reconcile affected expectations in `git-stages`, `git-row-labels`, `git-no-label-stage`, row-presentation/render-budget and geometry fixtures without weakening their remaining invariants. Retain existing navigation/interaction assertions and run the relevant stage, round, menu and motion fixtures where useful. Update the README's current label description and applicable test documentation; historical evidence need not be rewritten as a new claim of native proof.

## Risks / Trade-offs

- Hidden names survive via an ancestor tooltip or cold probe → filter before presentation-cache construction and inspect complete rendered trees, not only visible pills.
- Filtering changes a winning stage's colour or action → reuse the current descriptor construction and stage-control path; retain alias/precedence/round/action tests.
- Old tests explicitly require unrelated pills → update only obsolete label-display expectations while preserving palette utility tests, checks priority and layout assertions.
- Unrecognised future workflow renames remain hidden → preserve today's explicit compatibility mapping rather than infer workflow roles from arbitrary names or colours.

## Migration Plan

After plan approval, implement and publish in this branch with targeted fixture tests only. No state migration or live deployment is needed. Normal project build/deployment will deliver the source change after merge; reverting that change restores prior card presentation without changing GitHub labels or stored PR facts. This planning PR remains draft and has no implementation yet.
