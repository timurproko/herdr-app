# Tasks

## 1. Repository absence uses the standard muted body empty state

- [x] 1.1 Add shared exact repository-absence classification at the notice projection boundary, route both existing absence wordings to the standard `git-empty` element without error styling or footer, and verify ordinary root/pull and immutable entry render paths.
- [x] 1.2 Extend `tests/git-empty-state.test.mjs` to compare actual absence rendering with No open/closed pull requests at 100%/130%, including colour, text size, weight, text anchor, row height, padding and no footer; run `node --experimental-vm-modules tests/git-empty-state.test.mjs`.
- [x] 1.3 Extend `tests/git-panel-errors.test.mjs` with neutral absence and red genuine-failure assertions, preserving coordinator scoped errors and mounted-row budgets; run `node --experimental-vm-modules tests/git-panel-errors.test.mjs`.
- [x] 1.4 Recheck the design's error-colour audit against the final diff, retain all real failures and quiet-retry policy, and include each disposition and targeted test result in the implementation report.
