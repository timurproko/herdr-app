# Proposal

## Why

A collapsed Agents group currently reduces its members to one highest-ranked state, so Done can hide Working. The person's paired xrbuild screenshots show a running agent disappearing behind a green group dot.

## What Changes

- Show one indicator per distinct non-idle state in each collapsed Space/Pinned group, ordered Needs you (`blocked`) tile, Working dot, Done dot from left to right; never one indicator per agent.
- Apply the same rule to Space and Pinned groups, local/remote merged membership and live nested sub-agents using their existing display normalization; Priority headers remain indicator-free. Keep grouping, order, count semantics and sub-agent folds unchanged.
- Reuse the existing 4px trailing-slot gap and fixed count/chevron columns; additional status slots grow left and the single-line group name truncates earlier.
- Reuse shared working animation and host reduced-motion handling without new timers. Expanded headers and ordinary agent rows stay unchanged.
- Preserve Idle-only and Priority headers without indicators. Needs you keeps the existing compact exclamation tile exactly; a single non-idle state retains today's single indicator. This incorporates the coordinator's approved corrections.
- Keep Spaces unchanged: its separate machine-header connection bulb is not an aggregation of agent states and it does not share the Agents header renderer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: distinct collapsed Agents group status summaries with stable trailing geometry, including cross-machine groups.

## Impact

- Primary runtime target: `src/features/agents/main.js`; reuse `src/ui/ui.js`'s `statusBulb`, `U.icon`, `TRAILING.gap`, numeric slot and trailing inset without changing shared tokens or primitives.
- Extend production-renderer fixtures in `tests/agents-grouping.test.mjs` and `tests/agents-dot-column.test.mjs`, checking other fixtures that load or mock Agents. Adapt terminal-free disposable native proof in `tests/features/agents-dot-native.mjs` for baseline/current, both zooms and outside-checkout output.
- Update the relevant README/testing guidance during implementation. No new dependency, native patch, service, network read, preference migration or real terminal/session operation.
