# Proposal

## Why

The Git sidebar can expose Core's `16 execs are running already` refusal during busy coordinator sessions. Independent feature budgets do not compose into an app-wide bound, and retiring obsolete JavaScript requests does not establish that their native execs stopped.

## What Changes

- Route every app `herdr.exec` call through one shared, bounded admission and retry boundary, including separate sandboxed mods and duplicate mounts.
- Keep at most eight app-owned native execs admitted at once, below Core's limit of sixteen, with fair queued admission and captured machine routing.
- Cancel obsolete queued refreshes, coalesce equivalent read demand, and retain accounting for already-started work through native completion or its bounded timeout, including owner aborts.
- Retry positively identified pre-start capacity refusals silently with capped exponential backoff. Retain last-good UI content while waiting; keep real errors actionable and never replay uncertain mutations.
- Add targeted regression coverage for cross-mod contention, cancellation, timeout/abort recovery, capacity refusal presentation and mutation safety; preserve PR #119's quiet collapsed repository behavior.

## Capabilities

### New Capabilities

- `host-execution`: App-wide admission, lifecycle accounting and safe quiet recovery for native exec use.

### Modified Capabilities

None. Existing Settings-specific capacity and Git quiet-read requirements remain effective; the new capability extends protection to the common host boundary.

## Impact

- `src/integration/herdr/host.js` and a shared execution scheduler; packaging in `tools/build.mjs` and temporary-mod tooling as required.
- App exec producers and lifecycle adapters across Git, Files, Settings, Crew/fleet, Usage, profiles, updates and explicit actions.
- Existing Settings request admission and Git read coalescing/quiet retry paths, without changing visibility, folds, routing or authorization.
- Focused fixture tests, host facade/build integration tests and architecture/testing documentation.
- No Core cap change, native rebuild, persistent job queue, automatic write replay, process restart or live deployment.
