# Tasks

Implementation requires plan approval. Group 2 is blocked until a supported terminal-free new-space host operation is available; separate upstream/native work is not authorized by this plan.

## 1. Right sidebar is suspended without an open space and restores the user's prior choice

- [ ] 1.1 Add no-shown-space to effective sidebar availability without overwriting durable/default or held intent; extend `tests/panel-state.test.mjs` for open/closed restoration, absent initial store, held view/source and delayed native acknowledgements.
- [ ] 1.2 Dim and disable the existing title-bar toggle and guard stale/direct panel-change events while no space is shown; add handler-level render tests for inert click and keyboard activation, re-enable and plugin-off hiding.
- [ ] 1.3 Route the sidebar shortcut through the same no-space policy within Custom using ownership-aware bindings; add targeted conflict, no-op, restoration and other-layout tests.
- [ ] 1.4 Document temporary suspension and preserved choices in README and applicable architecture/testing sections; run only the affected panel/toggle/shortcut tests and record their results.

## 2. Every local and remote new-space action opens Start without launching a process

- [ ] 2.1 Resolve the blocking host prerequisite with the maintainer before implementation: record the actual supported terminal-free creation contract and a targeted contract test; do not invent an API or introduce native/document-write workarounds.
- [ ] 2.2 Add one shared creation adapter using that supported operation and authoritative Start-space binding; add synthetic contract tests proving no terminal/agent/placeholder commands, exact machine/folder propagation and stale-result rejection.
- [ ] 2.3 Route machine plus and New space rows, tab-bar plus menu, workspace menu, picker, private palette and new-space shortcut through the adapter; execute handler-level tests for local/remote, expanded/compact and no-current-space cases.
- [ ] 2.4 Route worktree create/open-new-space through Start without forwarding startup argv while preserving existing-space selection; add targeted worktree folder/machine and no-implicit-launch tests.
- [ ] 2.5 Register shared packaging mappings, preserve idle Start and explicit Terminal/Profile launch behavior, and update README and architecture/testing guidance with actual capability requirements; run only affected creation-route, shortcut, packaging and `tests/space-start.test.mjs` regressions.

## 3. Closing a Start-only pane closes its space silently while real work stays protected

- [ ] 3.1 Extend the existing Start-only close fast path to pane-header X using freshly resolved captured identities before retention policy; extend `tests/close-space.test.mjs` across all confirmation/retention combinations on local and remote spaces with no overlay, toast or replacement Start.
- [ ] 3.2 Preserve mixed-split, other-mod, work-beside-Start and stale-pane behavior; add targeted close-policy and pane-header integration assertions showing no accidental work or replacement-space close.
- [ ] 3.3 Update README and close-policy/testing guidance for silent Start-header close; run only affected close-policy, pane-header and Start regressions and record results.
