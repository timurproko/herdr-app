# Proposal

## Why

With the Git panel open, even an idle, loaded coordinator list adds substantial work to the window's UI thread. The slowdown affects typing, scrolling, navigation and sidebar interactions; bounding the Git task registry alone does not remove it.

## What Changes

- Avoid rebuilding unchanged Git views and repeating identical synchronous host projections when unrelated activity invalidates the window.
- Avoid redundant UI work during Git reads while preserving authority checks, diagnostics, the native activity line, and the existing refresh cadence.
- Require disposable whole-window comparisons against the panel-closed control, plus deterministic coverage of the repeated work.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Showing or refreshing Git must not materially degrade the rest of the window's responsiveness.

## Impact

Git's render and controller boundary and its runtime publication paths. No changes to native App/Core binaries, approved UI, request cadence, task limit, or deployed user state. The task-ownership fix in #214 and the refresh-icon change in #215 are independent.
