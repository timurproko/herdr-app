# Proposal

## Why

The Trello plugin is no longer wanted in Herdr. It carries a private credential bridge, a CLI installer that deploy and rollback special-case, a shell preparation hook that makes every agent terminal source `lib/trello/bash-env.txt`, about sixty test files and a whole specification that every change has to carry.

## What Changes

- Remove the Trello plugin: `src/plugins/trello/`, its Settings > Plugins > Trello page, actions, discovery and owner guidance, its CLI launchers (`tools/trello-launchers.mjs`) and its packaging entries in `customization.json`.
- Remove the private-action transport that exists only for Trello: `src/services/private-actions/` (bridge, Trello workers, vendored `ws`) and `privateAction` in `src/plugins/api.js`.
- Remove plugin profile preparation that only Trello used: the `prepareProfile` plugin hook, launch `preparations`, the `BASH_ENV`/`HERDR_AGENT_PATH`/`HERDR_AGENT_PREVIOUS_BASH_ENV` environment and the `. bash-env.txt` prefix in bash launch argv. New terminals no longer source the file; a leftover file on disk is never read.
- Remove Trello special cases from deploy, rollback and update feedback (`trelloPayload`, Trello skip, launcher locks, `Trello skipped` wording). Previously deployed `lib/trello/*`, `lib/private-actions/*` and `scripts/trello-launchers.mjs` runtime files are removed as obsolete owned output on the next deploy; older rollback records and saved Trello settings are tolerated and ignored.
- Remove Trello-only tests, native proofs, support fixtures and `docs/TRELLO.md`; drop Trello from README, docs and shared tests.
- Out of scope: the separately installed `herdr-trello` CLI launcher, its agent skills/notes and its private credential store on this machine. They are listed in the report for the person to remove by hand; this change never deletes them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: every requirement is removed with the plugin.
- `plugin-integrations`: the Trello-only private action transport is removed; requirements that used Trello as an example name the remaining plugins.
- `customization-lifecycle`: the quiet update failure requirement no longer has Trello runtime scenarios.

## Impact

- `customization.json`, `src/plugins/api.js`, `src/plugins/registry.js`, `src/features/tabs/profile-launches.js`, `src/services/terminals/profile-launch.cjs`, `src/shared/customization-update-model.js`, `tools/build.mjs`, `tools/deploy.mjs`, `tools/deploy-all-worker.cjs`, `tools/rollback.mjs`.
- No dependency changes in `package.json` beyond removing Trello-only scripts, if any; the vendored `ws` copy lives only under `src/services/private-actions/vendor/`.
