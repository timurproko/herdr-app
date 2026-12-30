# Proposal

## Why

The sidebar Settings gear shows when an update is available, but not when Herdr is working on it. A pulse lets people see progress without keeping Settings open.

## What Changes

- Pulse the gear’s existing six-pixel accent dot in place during update checks, downloads and installation reported by Settings → Updates. Only opacity changes, never color.
- Hide the dot once updated. If an update is merely available, keep the same steady dot. Failure stops the pulse without adding an error marker or changing the availability rules.
- Leave the compact More trigger, menu entries, Settings navigation and update actions unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: distinguish activity from availability on the expanded sidebar Settings gear.

## Impact

Workspace chrome reads the same native, Custom and plugin update state as Settings. Reuse the shared sidebar status bulb and extend the windowless update-marker fixtures. No new updater, dependency or native change.
