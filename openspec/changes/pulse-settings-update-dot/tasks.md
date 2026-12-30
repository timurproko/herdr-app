# Tasks

## 1. Pulse the existing Settings gear dot only during update activity

- [ ] 1.1 Derive activity from existing native, Custom and plugin update state. Cover explicit versus automatic checks, launch, running, expiry, failure and overlapping operations in windowless fixtures, including a stale checking flag and completion with Settings closed.
- [ ] 1.2 Apply the shared opacity pulse to the single six-pixel accent dot on the gear and collapsed More trigger. Assert unchanged position and color, steady availability, disappearance when current and unchanged menu/navigation indicators in `tests/update-markers.test.mjs`.
- [ ] 1.3 Document the three footer dot states in README and run the windowless update-marker, update-row and sidebar-footer fixtures. Cover any reproduced shared pulse or stale-state defect at its source with a focused regression.
