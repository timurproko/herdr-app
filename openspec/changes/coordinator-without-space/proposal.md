## Why

The + menu's Coordinator row is disabled when no space is open, so a person must first open a space by hand and then open the menu again.

## What Changes

- The + menu keeps Coordinator and its C shortcut enabled when no space is open.
- Choosing either one opens a space through the New space request and then starts Coordinator in that space.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Coordinator can be started from the + menu with no open space.

## Impact

`src/features/new-menu/main.js`, `src/shared/profile-actions.js`, `src/features/tabs/profile-launches.js`, `src/features/tabs/space-creation.js`, `src/shared/space-actions.js` and their windowless tests. The Start page, the Crew gate and the managed launcher are unchanged.
