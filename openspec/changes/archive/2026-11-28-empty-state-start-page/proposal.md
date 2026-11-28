# Proposal

## Why

The main window can show a right sidebar with no open space, and new-space actions currently enter the native terminal-spawning path instead of letting the person choose from Start. A terminal-free Start pane's close button can also be blocked or ask for confirmation despite nothing running.

## What Changes

- Hide the right sidebar whenever no space is shown; keep its title-bar toggle visible but dimmed and inert, including its shortcut, and restore the prior sidebar choice when a space opens.
- Make every ordinary user new-space entry point, local and remote, create a terminal-free Start page listing Terminal and Profiles without automatically launching an agent or profile; an explicitly approved interim plain-shell swap bridges the missing native capability.
- Make the pane-header X close a Start-only space immediately and silently, independently of last-tab preferences; preserve protection for real work and mixed splits.
- Add focused behavioral regressions and update the relevant user/architecture documentation.
- Approved interim exception: one isolated adapter creates a plain shell with startup profiles disabled, adds Start, and closes only that initial terminal after Start is acknowledged. Prefer background preparation; on failure preserve the shell. Replace this adapter with a native mod-only space capability later; no Core-document edits or native patches.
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
