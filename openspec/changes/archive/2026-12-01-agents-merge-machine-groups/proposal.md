# Proposal

## Why

With **Group agents by: Space**, a space name that exists on more than one machine (for example `coordinator` locally and on `pc2`) shows one header per machine with identical text. The person reads a section by its name and wants one group holding the agents of every machine.

## What Changes

- In the Agents pane's Space grouping, groups whose displayed name is identical (exact case and spelling as rendered today) combine into one header regardless of machine. Its count is the total, its folded status dot aggregates every member as today, and members keep the existing within-group order.
- Rows keep their existing machine label (`pc2` on remote rows, none on local rows).
- A merged group sits where its earliest-ordered member's group would sit today (machine block, then Spaces position), so a name present locally stays in the local block.
- One fold state per merged name; the group identity no longer contains a machine.
- Priority mode, pinned agents, selection/focus, attention badges, header toggle behaviour and the Spaces pane are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Agents Space groups combine same-named groups across machines.

## Impact

Code: the grouping block of `src/features/agents/main.js` only (group id and group ordering key). Tests: `tests/agents-grouping.test.mjs` assertions that currently require separate machine groups are replaced by merged-group assertions. Docs: the "Agents grouped by space" section of `README.md`. No new options, buttons, messages, storage or native changes.
