# Design

## Context

Settings' navigation draws a seven-pixel accent dot on the Updates row when an update is available. The footer gear already replaces its steady dot with the shared `activity()` bulb from `src/ui/ui.js` during checks and runs.

## Decisions

- Reuse `activity(t.accent, 7)` for the row's dot during a run; the steady marker is unchanged. No new animation or component.
- Only a reported run pulses the row: Core updating when Herdr, not a package manager, manages it; a Custom launch or running job that has not expired; a running plugin batch. Checks never pulse the row, which keeps the existing rule that navigation ignores check activity.
- `customizationUpdateRunning` and `pluginUpdateRunning` are exported from the shared controllers and used by both the footer's activity predicate and the row, so the two cannot drift.
- The dot is shown while a run is active even with nothing marked available, as the footer does.
- The shared bulb is a native opacity loop with no reduced-motion branch, so none is added here.

## Risks

- The row redraws through the existing shared-state and native refreshes; no timer is added, so a run's end is seen when those publish.
