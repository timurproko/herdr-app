# Proposal

## Why

New spaces always open on Start even when empty-space retention is disabled. One positively worded switch should govern both creation and last-tab close without changing anyone's existing last-tab behavior.

## What Changes

- Replace the visible close-on-last-tab switch with **Show Start page in empty spaces**, using the requested description verbatim; ON opens Start and retains the space, OFF opens a native terminal and closes the space with its final work tab.
- Preserve the current default: old `closeOnLastTab: true` maps to the new switch OFF; old false maps to ON. Keep confirmation independent.
- Preserve the customization-owned version-1 stored format through inverse read/write mapping, including portable snapshots and older customization readers; do not rename or invert the existing wire field.
- Apply the choice consistently to local/remote ordinary creation routes, including worktrees, while preserving explicit agent launches, automatic-space exceptions and move-specific retention.
- Update focused regression coverage, Settings accessibility text and user/developer documentation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Make ordinary new-space landing conditional on the empty-space switch and specify compatible preference inversion and unchanged close/confirmation safety.

## Impact

- `src/shared/space-preferences.js`, `src/features/settings/spaces-ui.js`, `src/shared/space-actions.js`, and Tabs' isolated creation bridge; creation packaging dependencies if needed.
- Audit lifecycle, close helper, confirmation dialog, Agents menu, picker, palette and shortcut consumers; retain one authoritative policy.
- `tools/runtime/preferences.mjs` and snapshot fixtures must retain version-1 compatibility.
- `README.md`, `docs/ARCHITECTURE.md`, `docs/TESTING.md`, and targeted creation/close/preferences fixtures.
- No native patch, Core document change, deployment, app restart or live terminal smoke test.
