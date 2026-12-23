# Design

## Context

Trello is the only plugin that uses three shared mechanisms: the private-action bridge (`privateAction` → `lib/private-actions/bridge.cjs`, allowlist `{trello}`), plugin profile preparation (`prepareProfile` → `preparations` → `BASH_ENV` and a `. <bash-env>` argv prefix in `profile-launch.cjs`), and deploy/rollback launcher handling (`trello-launchers.mjs`). The Git relay still uses `connectWebSocket`, so that export stays.

## Decisions

- **Remove the Trello-only shared mechanisms, not just their caller.** Keeping an unused private bridge or a generic `BASH_ENV` path would leave dead, security-sensitive code. `profileShellArgv` and `preparedEnvironment` return to plain launches: no preparation argument, no `BASH_ENV` or `HERDR_AGENT_*` keys. Because the launcher never names `bash-env.txt` any more, a leftover file on disk cannot affect terminal launch.
- **Upgrade cleanup uses existing obsolete-file removal.** Deploy already deletes owned files listed in the previous manifest that the new build no longer produces (as with Browser/Lavish). Trello runtime files therefore disappear from `.customizations/runtime/` on the next ordinary deploy, with the usual concurrent-edit guard. Nothing outside the owned manifest is touched.
- **Tolerate old state.** Saved preferences for a plugin id that no longer exists are ignored by the registry (verified with a targeted test). A rollback record carrying `trelloLaunchers` from an older deploy is accepted with that field ignored: launchers are not rewritten or removed, since they are out of scope.
- **External leftovers stay.** The installed `herdr-trello` launcher, agent skills/notes written by discovery and the private credential store remain on disk; the report lists their paths for manual removal.

## Risks

- A person mid-deploy with an interrupted Trello transaction journal: rollback ignores the Trello-specific fields and restores ordinary files; the Trello launcher state stays as it was.
- Herdr shells inherited from an older session may still carry `BASH_ENV` in an already-open terminal; new terminals do not.
