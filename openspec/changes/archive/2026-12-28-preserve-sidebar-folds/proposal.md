# Proposal

## Why

Switching from a collapsed coordinator to an agent in a child space opens the coordinator and erases its saved fold. Switching between agents in that same child does not. Navigation should leave the sidebar as the person arranged it.

## What Changes

- Keep parent spaces, project groups, computers and Agents groups collapsed until explicitly expanded, including after a restart or delayed child attachment.
- Keep native focus on the destination. A hidden active child leaves its parent unselected, with no new indicator.
- Preserve the existing disclosure controls, compact badges, shortcut numbers and reorder behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Replace the automatic reveal required for keyboard navigation, multiple projects and late attachment with explicit expansion only.

## Impact

Spaces selection handling, machine fold writers, sidebar regression fixtures and current documentation. Agents already keeps its group choices independently. No host changes, new settings, storage migration or new dependencies.
