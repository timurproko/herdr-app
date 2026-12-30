# Proposal

## Why

The sidebar Settings gear shows when an update is available, but not when Herdr is working on it. A pulse lets people see progress without keeping Settings open.

## What Changes

- Pulse the existing six-pixel accent dot on the gear and collapsed More trigger for explicit checks and reported update runs. Only opacity changes, never color. Scheduled checks stay quiet.
- Hide the dot once updated. If an update is merely available, keep the same steady dot. Failure stops the pulse without adding an error marker or changing the availability rules.
- Leave menu entries, Settings navigation and update actions unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: distinguish activity from availability on the Settings gear and collapsed More trigger.

## Impact

Workspace chrome reads the same native, Custom and plugin update state as Settings. Reuse the shared sidebar status bulb and extend the windowless update-marker fixtures. No new updater, dependency or native change.
