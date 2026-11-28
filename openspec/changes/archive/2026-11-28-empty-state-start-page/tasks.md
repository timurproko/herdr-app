# Tasks

Coordinator approved implementation, including the isolated interim plain-shell swap and explicit-agent worktree exception. No native patches or Core-document changes.

## 1. Right sidebar is suspended without an open space and restores the user's prior choice

- [x] 1.1 Add no-shown-space to effective sidebar availability without overwriting durable/default or held intent; extend `tests/panel-state.test.mjs` for open/closed restoration, absent initial store, held view/source and delayed native acknowledgements.
- [x] 1.2 Dim and disable the existing title-bar toggle and guard stale/direct panel-change events while no space is shown; add handler-level render tests for inert click and keyboard activation, re-enable and plugin-off hiding.
- [x] 1.3 Route the sidebar shortcut through the same no-space policy within Custom using ownership-aware bindings; add targeted conflict, no-op, restoration and other-layout tests.
- [x] 1.4 Document temporary suspension and preserved choices in README and applicable architecture/testing sections; run only the affected panel/toggle/shortcut tests and record their results.

## 2. Ordinary local and remote new-space actions finish on Start through a guarded plain-shell swap

- [x] 2.1 Record the approved interim swap and future native capability request in design and PR; validate revised artifacts with OpenSpec.
- [x] 2.2 Add one isolated plain-shell creation/swap adapter with authoritative Start binding; test fixed shell argv, delayed acknowledgements, exact machine/folder, bounded failures, changed identities and safe shell fallback.
- [x] 2.3 Route machine plus and New space rows, tab-bar plus menu, workspace menu, picker, private palette and new-space shortcut through the adapter; execute handler-level tests for local/remote, expanded/compact and no-current-space cases.
- [x] 2.4 Route ordinary worktree create/open through Start while preserving explicit agent argv creation and existing-space selection; add targeted folder/machine and explicit-agent exception tests.
- [x] 2.5 Register shared packaging mappings, preserve idle Start and explicit Terminal/Profile launch behavior, and update README and architecture/testing guidance with actual capability requirements; run only affected creation-route, shortcut, packaging and `tests/space-start.test.mjs` regressions.
- [x] 2.6 Correct the startup-profile limitation in code, docs, specs and PR; model pinned native argv wrapping with a profile sentinel and prove blocked/takeover preparation timeouts retain the terminal/program/output and never replay, including after lease expiry.

## 3. Closing a Start-only pane closes its space silently while real work stays protected

- [x] 3.1 Extend the existing Start-only close fast path to pane-header X using freshly resolved captured identities before retention policy; extend `tests/close-space.test.mjs` across all confirmation/retention combinations on local and remote spaces with no overlay, toast or replacement Start.
- [x] 3.2 Preserve mixed-split, other-mod, work-beside-Start and stale-pane behavior; add targeted close-policy and pane-header integration assertions showing no accidental work or replacement-space close.
- [x] 3.3 Update README and close-policy/testing guidance for silent Start-header close; run only affected close-policy, pane-header and Start regressions and record results.
- [x] 3.4 Allow freshly rendered local/remote split Start headers to close only their captured pane under every preference combination; retain stale/replacement identity and sibling-disappearance guards in the actual header regression.
