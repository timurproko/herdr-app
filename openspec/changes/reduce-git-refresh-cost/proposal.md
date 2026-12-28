# Proposal

## Why

Prior native measurements put loaded idle at 9.1 ms and repeated Refresh at 26.4 ms per CPU frame against 4.1 ms with Git closed; Refresh callback gaps reached 280 ms. Reduce the work Custom performs and the redraws it triggers, without a native change or a change to the approved panel.

## What Changes

- Eliminate redundant shared writes and publish one coherent update for facts ready together.
- Remove repeated render work for unchanged rows, the pin and open Details; yield bounded preparation outside render only where profiling justifies it.
- Avoid duplicate automatic refresh work while keeping real changes, explicit Refresh, existing safety checks and cooldowns live. Compare the real plugins before and after in a windowless Node replay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Coherent, changed-only Git refresh publication with unchanged presentation and freshness.

## Impact

Git panel and Details, shared exec admission, Crew verification/fleet demand and Tabs lease producers as indicated by the replay. No native code, API, relay or deployment changes.
