# Tasks

## 1. Ordinary toggle and shared provider disclosures

- [x] 1.1 Keep the checkbox-group field on `owner.row()` in both toggle states and gate the separate details subtree solely on the switch; assert off/on row parity and absence of an Automatic reset chevron or panel in `usage-settings-layout.test.mjs`.
- [x] 1.2 Compose each provider with the exact Plugins `disclosure()` wrapper, adding optional accessible keyboard/label and live toggle guards while preserving defaults; cover Enter/Space, stale headers and existing Plugins behavior with the layout and prerequisite fixtures.
- [x] 1.3 Scope the wrapper's view-local fold/height maps by page, field, machine and provider with initially collapsed groups and no switch-driven fold reset; cover independent providers, machine switching, rerenders, off/on cycles and hidden-control refusal in the layout fixture.
- [x] 1.4 Document ordinary-toggle visibility, exact shared group reuse, scoped fold lifetime and optional disclosure inputs in README, PLUGIN-UI and TESTING alongside the fixtures; check descriptions match the implemented states.

## 2. Standard account rows and selected-type summaries

- [x] 2.1 Render each account through shared `fieldRow()` with an unindented email title and a right-side vertical native-checkbox stack using only existing spacing tokens; assert title/control geometry, multiple accounts and long emails at 100% and 130% zoom.
- [x] 2.2 Supply muted distinct displayed selected-type counts through the component's existing summary slot; cover zero, multiple selections, duplicate grants and obsolete selections in the layout fixture, reusing the available shared trailing definitions without new widths.
- [x] 2.3 Keep Claude and Codex presentation shells for empty inventories without invented rows or explanatory copy; cover one empty provider, both empty and unavailable reports in reset-model and layout fixtures without changing reset keys or eligibility.
- [x] 2.4 Retain readable labels, humanizing fallback, machine-local consent and all current membership/feature guards; add account-qualified accessible checkbox names and targeted assertions for native checkbox events, stale contexts and unchecked new types.
- [x] 2.5 Document account-row placement, summary meaning and empty-provider presentation in README, PLUGIN-UI and TESTING; run the focused model, layout, shared prerequisite/geometry and automatic-reset safety commands listed in design.md, recording actual results and any native-proof limitation.
