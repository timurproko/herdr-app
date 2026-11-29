# Proposal

## Why

The owner reports a long-lived Git panel stuck on “GitHub is not responding. Retrying.” despite a healthy GitHub CLI, plus three screenshot-backed UI defects and requested refinements to manual Refresh feedback and pinned notices. Restore reliable recovery first, then make reset account relationships, closed-PR controls and compact sidebar geometry match the intended presentation in this same pull request.

## What Changes

- First reproduce a shown warm Git read timeout or abandoned task followed by healthy responses, identify the actual failure path, and restore scheduled retry, fresh publication and a visible usable header Refresh control. Push this outcome as soon as its targeted regressions pass, before the UI outcomes.
- Treat Automatic reset and its Claude/Codex groups as one setting between dividers, placing the lower divider after Codex; lay out each email above its left-aligned indented reset checkboxes.
- Suppress fallback agent robots on closed and merged PRs while preserving open/draft behavior.
- Share compact space/agent highlight geometry and hide a folded machine's compact new-space button together with its spaces.
- Refine Git header Refresh: background updates leave it enabled at normal contrast; manual activation reuses Usage's shared rotating Refresh component and 600 ms feedback timer to briefly disable repeated activation, without letting abandoned reads latch it disabled.
- Pin plain Git read/status notices in a bottom footer outside the independently scrolling list, reusing Git's existing enrollment/setup footer layout; no notice means no footer space.
- Add focused controller, event and geometry regressions; preserve spending, consent, reset names, execution admission, read authority and unrelated UI behavior.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: clarify warm retry liveness, manual recovery/feedback and bottom-pinned notices, replace the automatic-reset account layout, and disallow fallback robots for completed PRs.
- `workspace-experience`: require identical compact space/agent highlight geometry and machine folding of its new-space button.

Item 5 deliberately refines the previous always-interruptible Git Refresh contract: only background activity remains unconditionally interruptible; a manual click has a brief shared feedback lock. Item 6 moves read-status/actionable notices out of the body into a pinned footer, superseding their previous header-position rule while leaving empty text and Loading unchanged.

## Impact

Git changes are localized to the existing reader/lifecycle/header paths in `src/plugins/git/mod/`, without the architectural extraction underway in PR 126. Reset layout belongs to `src/features/settings/plugins-ui.js` and existing shared Settings presentation. Compact geometry belongs in `src/ui/ui.js`, consumed by Spaces and Agents; folding remains in Spaces. Extend existing targeted fixtures, README/testing guidance as applicable, and OpenSpec deltas. No new dependency, native patch, deployment, desktop restart, live-session mutation or reset spend is included. The owner's desktop cannot be observed here; report synthetic reproductions and their limits explicitly.
