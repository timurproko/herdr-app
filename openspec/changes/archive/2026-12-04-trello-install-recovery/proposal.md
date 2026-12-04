# Proposal

## Why

Trello runtime Install on a selected remote machine can return to Missing with an unexplained ownership conflict, leaving account setup blocked. Installation activity also changes the button text instead of retaining Install and showing the shared blue Installing status.

## What Changes

- Reproduce the selected-machine install path in disposable local and simulated remote homes, including existing owned runtimes, modified files and launchers belonging to another home/manager.
- Fix reproducible false ownership refusals without adopting, deleting or overwriting unknown/modified outputs; distinguish genuine blockers with fixed plain-language next steps.
- Give only explicit runtime.install a measured, longer bounded execution window with cleanup headroom, plain timeout feedback and safe explicit retry/recovery of its own interrupted transaction; credential actions keep their existing limits.
- Keep Install disabled with its original label while showing Installing through the same shared working-status component as Checking, for every plugin using the shared requirement path.
- Extend targeted installer, transport and shared-renderer regressions and capture native before/during/after proof outside the checkout after implementation approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: actionable installation ownership diagnostics and successful verified-owned runtime installation on the captured machine without weakening conflict protections.
- `plugin-integrations`: shared requirement Install busy feedback with stable button wording and the standard working-status rail.

## Impact

Primary areas are `src/services/private-actions/trello-install.cjs`, Trello Core/SSH transport and error projection, `tools/trello-launchers.mjs`, `src/features/settings/plugins-ui.js` and shared Settings status helpers. Existing installer, manifest, ACL, transport and requirement tests plus the disposable native Settings fixture provide focused validation. No real home or pc2 access, credentials, native binary changes, automatic takeover, persistent PATH changes or full local suite are in scope. Root cause remains to be demonstrated in disposable reproduction; the screenshot alone does not identify which guard refused.
