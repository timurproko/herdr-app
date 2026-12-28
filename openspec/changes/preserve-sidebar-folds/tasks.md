# Tasks

## 1. Keep sidebar groups collapsed until explicitly expanded

- [ ] 1.1 Remove selection-driven opening and pending reveal state from Spaces. Replace reveal expectations in the layout and child-arrival tests with lifecycle regressions for collapse → select coordinator → select child agent → return, including late attachment and multiple projects.
- [ ] 1.2 Cover tabs, shortcuts, palette, notification clicks and Core focus. Assert the native destination, unselected folded parent, unchanged storage, restart restoration, compact badges and explicit expansion. Cover independent Agents folds and Expand all in the grouping tests.
- [ ] 1.3 Preserve folded computers on reconnect and hidden-target rename. Exercise local and remote folds, the captured rename prompt fallback and visible inline editing in targeted fixtures.
- [ ] 1.4 Update the native interface fixture and current README, architecture and testing notes. Check that they no longer depend on automatic reveal.
- [ ] 1.5 Run only the affected sidebar and rename regressions. Capture the same coordinator-to-child sequence before and after in a disposable isolated App with synthetic data, then stop only the fixture processes.
