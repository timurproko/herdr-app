## Why

Herdr 0.1.21 allows 1,024 outstanding host tasks per scripting runtime, shared by its mounted mods. A synthetic replay of the current Git code hits the limit with two held discovery reads: each due agent gets a host task before the two-read gate, and obsolete scopes leave those tasks pending. Coordinator deadlines and superseded timers also release logical ownership without releasing their host handles.

## What Changes

- Move Git task registration out of render. Coalesce discovery demand and bound actual workers before spawning, not just before transport.
- Give reads and timers explicit owners, finite deadlines, and retirement on supersession, hide, or close. Keep unacknowledged native calls separately accounted for.
- Add a long counted replay and keep the existing PR, check, navigation, and refresh performance guards.

## Capabilities

### Modified Capabilities

- `plugin-integrations`: Bound Git host tasks across refresh, navigation, visibility, and stalled transport without changing Git presentation or raising the host limit.

## Impact

Git panel controllers and fixture tests. No native binary, runtime cap, Core execution protocol, shared exec policy, actions, or UI change.
