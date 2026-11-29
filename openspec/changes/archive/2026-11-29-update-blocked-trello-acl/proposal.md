# Proposal

## Why

The strict Windows ACL policy introduced by the Trello hardening change can abort an otherwise valid customization update on older user-owned installations. Optional Trello setup must not strand the application's update path or require manual permission repair.

## What Changes

- Automatically tighten current-user-owned legacy Trello private storage and owned installation outputs before use, only after verifying the whole relevant path chain and rejecting foreign ownership, deny ACEs, reparse points and hard links.
- Isolate Trello storage refusals from full customization deployment: preserve the refused Trello portion unchanged, finish unrelated updates and report one short actionable skip line.
- Reuse the safe migration on the selected execution machine, including Trello-only installation and setup; preserve all identity, elevated-SSH, hash and later-edit refusals.
- Remove rollback/log-path paragraphs from Settings update errors while retaining private logging.
- Add real Windows ACL fixture coverage for safe migration and refused, unchanged Trello portions during successful application updates.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: Replace unconditional legacy-ACL refusal with guarded user-owned migration, isolate optional Trello failures from full updates and keep Settings feedback short.

## Impact

`src/plugins/trello/credentials.cjs`, `tools/trello-launchers.mjs`, `tools/deploy.mjs`, `src/services/private-actions/trello-install.cjs`, the customization update presentation model and their targeted tests; `docs/TRELLO.md` and relevant update guidance. No native host changes, credentials, live remote actions, new dependencies or privilege changes.
