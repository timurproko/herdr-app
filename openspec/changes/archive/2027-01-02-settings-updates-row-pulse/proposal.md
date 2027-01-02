# Proposal

## Why

The Settings gear dot pulses while an update runs, but inside Settings the Updates row's dot stayed still, so an open Settings window gave no sign in its navigation that an update was downloading or installing.

## What Changes

- The Updates row's dot in Settings pulses with the shared working bulb while Herdr reports a Core, Custom or plugin update run, and shows for the length of the run even when no update was marked available.
- The dot stays steady when an update is only available, including during scheduled and explicit checks, and the pulse ends when the run completes, fails or expires.
- Record this in the customization-lifecycle spec and the README.

## Capabilities

### Modified Capabilities

- `customization-lifecycle`: the sidebar update dot requirement gains the Settings Updates row scenario.

## Impact

- `src/features/settings/main.js`, `src/shared/customization-updates.js`, `src/shared/plugins-updates.js`, `tests/update-markers.test.mjs` and `README.md`.
- No new animation, component, timer or shared state; the footer dot keeps its behaviour.

## Approval

The maintainer's request for this change, relayed by the coordinator as task `updates-dot-pulse`, specified the behaviour and approved it; the plan holds no open choice. The coordinator's review asked for this spec record in the same pull request.
