# Tasks

## 1. Collapsed Space and Pinned groups show the existing grey Idle dot only below higher-priority states

- [x] 1.1 Add Idle last in the header-only precedence list and comments; extend agents-grouping cases for state permutations, Done+Idle, Idle+unknown, unknown-only, empty membership, Pinned, remote and normalized descendants while asserting Priority and expanded headers stay indicator-free.
- [x] 1.2 Extend agents-dot-column with Idle row/header token and static-dot parity, single 16px slot and unchanged count/chevron axes across existing widths and zooms; retain shared trailing-column assertions.
- [x] 1.3 Update tests/features/agents-dot-native.mjs for current grey Idle and unknown-only silence, preserving parent-baseline expectations and the shared Working pulse; capture 100%/130% disposable proof under the crew task folder after direct worker screen-time coordination, and verify app/Core shutdown receipts.
- [x] 1.4 Update README and docs/TESTING.md to the four-state contract, unchanged Priority rule and current native fixture usage; run the affected ciTestPlan entries agents-grouping, agents-dot-column and header-trailing-column with their VM flags, plus pinned change/body validation, and report exact results without a full suite.
