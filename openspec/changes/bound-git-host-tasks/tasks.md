## 1. Bounded post-render Git discovery

- [x] 1.1 Replace per-agent spawns with at most two owned discovery workers and latest-only demand, preserving shared admission, one lookup per folder and selection-first ordering.
- [x] 1.2 Move Git spawn registration out of rendering while preserving entry, layout and genuine diagnostic recovery.

## 2. Owned Git read and timer lifetimes

- [x] 2.1 Retire obsolete or expired root, list, target, coordinator and check work and cancel superseded retry/deadline handles without needing their continuations to run.
- [x] 2.2 Bound unresolved native dispatches without treating expiry or task cancellation as process completion; retain valid siblings, retry deadlines, and last-good presentation.

## 3. Counted lifecycle regression

- [x] 3.1 Reproduce growth on the baseline and assert sustained bounds for adopted tasks, timers and unresolved transport in a long synthetic replay.
- [x] 3.2 Preserve the existing Git behavior and request/refresh budgets with targeted regressions; record any remaining native limits without private evidence.
