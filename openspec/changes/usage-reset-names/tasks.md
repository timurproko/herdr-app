# Tasks

## 1. Shared readable reset names without authorization or layout changes

- [x] 1.1 Map verified overage-included name aliases to Fable reset in the existing shared presentation helper; extend `tests/usage-reset-model.test.mjs` to cover Full reset, unfamiliar fields, immutable reports, literal unchanged type IDs and selection keys, saved selections and unchanged applicability; verify with `node tests/usage-reset-model.test.mjs`.
- [x] 1.2 Use that helper for Usage dialog row names and button accessibility labels without changing layout or action payloads; extend the existing `tests/regression/usage-summary.test.mjs` fixture to compare dialog labels against Settings choices for known, unknown and counted types; rebuild customization packages and run that focused regression.
- [x] 1.3 Correct naming-only README and testing guidance, preserving PR 132's grouping/layout changes; inspect the diff for no collector or consent changes and run the focused Settings fixture with `node --experimental-vm-modules tests/usage-settings-layout.test.mjs`.
