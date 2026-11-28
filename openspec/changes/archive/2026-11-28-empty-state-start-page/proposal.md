# Proposal

## Why

The main window can show a right sidebar with no open space, and new-space actions currently enter the native terminal-spawning path instead of letting the person choose from Start. A terminal-free Start pane's close button can also be blocked or ask for confirmation despite nothing running.

## What Changes

- Hide the right sidebar whenever no space is shown; keep its title-bar toggle visible but dimmed and inert, including its shortcut, and restore the prior sidebar choice when a space opens.
- Route ordinary local/remote new-space entry points toward Start listing Terminal and Profiles rather than selecting a configured agent/Profile launch. The approved interim swap uses fixed inner shell arguments, but the host still executes the user's outer startup profiles, which may start agents or other work.
- Make the pane-header X close a Start-only space immediately and silently, independently of last-tab preferences; preserve protection for real work and mixed splits.
- Add focused behavioral regressions and update the relevant user/architecture documentation.
- Approved interim exception: one isolated adapter requests fixed inner shell argv through native interactive/login-shell wrapping, adds Start, and closes only the initial terminal after Start acknowledgement and unchanged shell identity. Startup profiles still run and may block or take over; failed preparation retains the terminal as-is without retry. Replace this with native mod-only creation later; no Core-document edits or native patches.
- Fresh split Start-header X closes only that captured pane through ordinary pane.close, preserving its sibling and the space.
- Preserve worktree creation that explicitly forwards an agent; ordinary worktree opening/creation uses Start.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Define no-space sidebar suspension, user-created spaces entering Start through the approved plain-shell swap, and silent close of a Start-only space.

## Impact

- `src/shared/panel-state.js`, Tabs toggle/command routing, and scoped shortcut ownership.
- Spaces machine plus/empty rows, New menu, picker, menu, palette, and worktree space creation/opening; shared creation helper and packaging mappings as needed.
- `src/ui/close-space.js`, pane-header close integration, and the existing Start/lifecycle helpers.
- Focused panel-state, creation-route, Start, close-policy and shortcut tests; README and applicable architecture/testing documentation.
- Native mod-only space creation remains a future upstream request, recorded in the PR. The coordinator explicitly authorized the interim swap; no native work is included.
