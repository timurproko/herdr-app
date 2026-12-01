# Proposal

## Why

Agents group headers already toggle across the whole row, but their nested chevron also looks and behaves like a separate control. This request supersedes the earlier square-hover requirement so the presentation and keyboard target match the single row action.

## What Changes

- Make each Agents group header the single pointer and keyboard toggle, with its expanded/collapsed accessibility state on the header.
- Keep the chevron as a passive rotating indicator: no separate hover, pressed styling, pointer handler or focus stop.
- Preserve the existing whole-row hover, chevron position, count/status rails, row height, compact layout and child-agent controls.
- Extend existing sidebar header regressions to cover one target and unchanged Spaces square-hover controls.
- Record other sidebar disclosure semantics as findings only; do not modify those panes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Replace the Agents square-chevron requirement with a single accessible whole-header toggle while preserving geometry and Spaces behavior.

## Impact

Implementation is limited to `src/features/agents/main.js` and focused existing tests, principally `tests/agents-grouping.test.mjs`, `tests/agents-dot-column.test.mjs` and `tests/header-trailing-column.test.mjs`. The shared disclosure primitive and Spaces/Git/Files runtime source remain unchanged. No host API, deployment, dependency, persistent-state or native changes are needed.
