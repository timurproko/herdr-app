# Proposal

## Why

Prior native measurements put loaded idle at 9.1 ms and repeated Refresh at 26.4 ms per CPU frame against 4.1 ms with Git closed; Refresh callback gaps reached 280 ms. Reduce the work Custom performs and the redraws it triggers, without a native change or a change to the approved panel.

## What Changes

- Remove redundant exec and Crew lease writes, move Crew verification hints out of unchanged paints, and publish one changed routine diagnostic for a completed list/target and checks chain.
- Remove repeated host calls from row/selection path resolution and repeated authority checks within the same synchronous prune. Keep native layout, mounted rows and the Details renderer unchanged.
- Stop coordinator Refresh from restarting unrelated agent discovery. Keep real changes, explicit Refresh, existing safety checks and cooldowns live. Compare the real plugins before and after in a windowless Node replay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Changed-only Git refresh diagnostics with unchanged presentation and freshness.

## Impact

Git refresh, shared exec admission and Crew verification. Tabs, offscreen mounting and the Details renderer were measured and left unchanged. No native code, API, relay or deployment changes.
