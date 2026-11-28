# Proposal

## Why

The main window can show a right sidebar with no open space, and new-space actions currently enter the native terminal-spawning path instead of letting the person choose from Start. A terminal-free Start pane's close button can also be blocked or ask for confirmation despite nothing running.

## What Changes

- Hide the right sidebar whenever no space is shown; keep its title-bar toggle visible but dimmed and inert, including its shortcut, and restore the prior sidebar choice when a space opens.
- Make every ordinary user new-space entry point, local and remote, create a terminal-free Start page listing Terminal and Profiles without automatically launching either.
- Make the pane-header X close a Start-only space immediately and silently, independently of last-tab preferences; preserve protection for real work and mixed splits.
- Add focused behavioral regressions and update the relevant user/architecture documentation.
- Explicit prerequisite: obtain a supported host operation for creating a space with a mod-only first tab. Reviewed Herdr 0.1.18 and current upstream cannot do this; this repository will not spawn-and-kill a placeholder process, write Core documents or patch/rebuild native binaries as a workaround.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Define no-space sidebar suspension, user-created spaces entering Start without processes, and silent close of a Start-only space.

## Impact

- `src/shared/panel-state.js`, Tabs toggle/command routing, and scoped shortcut ownership.
- Spaces machine plus/empty rows, New menu, picker, menu, palette, and worktree space creation/opening; shared creation helper and packaging mappings as needed.
- `src/ui/close-space.js`, pane-header close integration, and the existing Start/lifecycle helpers.
- Focused panel-state, creation-route, Start, close-policy and shortcut tests; README and applicable architecture/testing documentation.
- Host API dependency blocks the terminal-free creation outcome until a supported operation is available. Separate explicit authorization is required for any upstream native work; approval of this Custom plan alone does not grant it.
