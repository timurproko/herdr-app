# Design

## Context

Spaces overrides `sidebarChildBranch` with a 16px arm that reaches the badge. Agents starts at 40px padding and adds 9px plus a 4px margin per level.

## Goals / Non-Goals

Share connector geometry without changing tree membership, row heights, icons, folds, counters, trailing columns or compact mode.

## Decisions

Extend `sidebarChildBranch` in `src/ui/ui.js` instead of maintaining per-list overrides. Each level reserves `U.icon + U.gap` (24px). Start at half the parent icon (8px) and end 4px before the child, giving a 12px arm. Keep the 1.5px `t.input` stroke and 6px final corner. Use Spaces sibling positions and Agents’ existing depth-first lines to continue stems through intervening rows.

## Risks / Trade-offs

Different row heights and fractional zoom can leave seams. Derive joins from row metrics and check both renderers at 100% and 130% in isolated previews.
