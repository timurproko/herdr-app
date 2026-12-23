# Tasks

## 1. The Trello plugin, its private-action transport and CLI launchers are removed from source and packaging

- [x] 1.1 Delete `src/plugins/trello/` (its deploy-only `credentials.cjs`/`errors.cjs` go with `tools/trello-launchers.mjs` in 3.1), `src/services/private-actions/` and `docs/TRELLO.md`; remove their `customization.json` entries and `privateAction` from `src/plugins/api.js`.
- [x] 1.2 Delete Trello-only tests, native proofs and support fixtures; build and run targeted registry and packaging tests.

## 2. Agent terminals launch without plugin shell preparation or bash-env sourcing

- [x] 2.1 Remove the `prepareProfile` hook from the registry, `preparations` from profile launches, and `BASH_ENV`/`HERDR_AGENT_*` plus the bash-env prefix from `profile-launch.cjs`.
- [x] 2.2 Update launch tests so argv and environment contain no bash-env source, including when a leftover `lib/trello/bash-env.txt` exists.

## 3. Deploy, rollback and update feedback no longer special-case Trello and tolerate old Trello state

- [x] 3.1 Remove Trello handling from `tools/deploy.mjs`, `tools/deploy-all-worker.cjs`, `tools/build.mjs`, `tools/rollback.mjs` and `src/shared/customization-update-model.js`; old rollback records with Trello fields are ignored.
- [x] 3.2 Add tests that a deploy over a Trello-era manifest removes the obsolete runtime files and that saved Trello plugin settings load without error.

## 4. Docs, specs and shared tests no longer refer to Trello

- [x] 4.1 Update README, docs and shared tests that use Trello as an example; apply the spec deltas.
- [x] 4.2 Confirm with a repository search that Trello remains only in archived changes, this change, old-record tolerance, the retirement tests and dated review notes; run the build and targeted tests.
