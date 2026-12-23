# Proposal

## Why

The Git panel's options menu offers **Show pull requests for: Current scope / All scopes** only while a coordinator is selected. When the person selects a specific agent in the Agents sidebar, Git shows that agent's whole repository with no way to narrow it to the agent's own work, and the choice made on the coordinator has no effect there. The person wants one choice that means the same thing in both places. The owner's screenshot also shows coordinator Git stuck on Loading with the menu open, which must not happen on this path.

## What Changes

- A selected agent's Git options menu shows the same Current scope and All scopes rows, built by the existing `disclosureButton` menu and its `PullScope` setting; no second menu.
- For a selected agent, Current scope shows only that agent's own pull request (its working copy and branch, from the existing agent PR association). All scopes shows today's repository-wide list with that PR pinned.
- The choice is one stored setting (`custom.git.coordinator.scope`, unchanged key and format), so a choice on the coordinator applies to agents and the reverse. It is re-read on every render so another view's choice is picked up.
- Switching scope or moving between coordinator and agent views cannot leave Git on a permanent Loading line.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Git options menu offers scope rows for selected agents; the scope choice is shared between coordinator and agent views; new agent-scope requirement.

## Impact

`src/plugins/git/mod/disclosure-controller.js`, `pull-scope.js`, `main.js`, the ordinary pull selection/list path (`pull-selection.js`, `ordinary-list-view.js`) and the coordinator sync/loading path. Targeted Git tests and docs. No new host APIs, storage keys, Crew contracts or native patches. Default behaviour changes for agents: with the default Current scope, an agent's Git shows only its own PR until the person picks All scopes.
