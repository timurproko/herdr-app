## 1. Bounded post-render Git discovery

- [ ] Replace per-agent spawns with at most two owned discovery workers and latest-only demand, preserving shared admission, one lookup per folder and selection-first ordering.
- [ ] Move Git spawn registration out of rendering while preserving entry, layout and genuine diagnostic recovery.

## 2. Owned Git read and timer lifetimes

- [ ] Retire obsolete or expired root, list, target, coordinator and check work and cancel superseded retry/deadline handles without needing their continuations to run.
- [ ] Bound unresolved native dispatches without treating expiry or task cancellation as process completion; retain valid siblings, retry deadlines, and last-good presentation.

## 3. Counted lifecycle regression

- [ ] Reproduce growth on the baseline and assert sustained bounds for adopted tasks, timers and unresolved transport in a long synthetic replay.
- [ ] Preserve the existing Git behavior and request/refresh budgets with targeted regressions; record any remaining native limits without private evidence.
