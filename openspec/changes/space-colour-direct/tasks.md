# Tasks

## 1. Direct space colour choices work during Crew churn without weakening child-to-coordinator checks

- [ ] 1.1 Split direct and retargeted readiness in `src/features/menu/main.js`; verify both input routes use the captured source/target and only retargeted palettes request and require Crew proof.
- [ ] 1.2 Extend `tests/fleet-color-menu.test.mjs` with live worker exit while still `working`, a new project child during an open menu, and removed/replaced native sources. Drive pointer and keyboard choices; assert the coordinator-only write, unchanged child preferences, and no writes or target fallback on stale child choices.
- [ ] 1.3 Update the packaged `space-colors` regression for fixed direct targets and unchanged retargeting. Run it and `spaces-branch` against a fresh customization bundle in `.artifacts/` to cover attachment colour inheritance and ordinary menu actions without touching a live Herdr home.
- [ ] 1.4 Align the current fleet-colour descriptions in README and the architecture, fleet status and testing docs with the linked spec deltas: a same-space write uses native identity; attachment cannot authorize a different-space write without fresh proof.
