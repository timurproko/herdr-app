# Tasks

## 1. Selected agents get the Current scope and All scopes rows from the existing Git options menu, sharing the coordinator's stored choice

- [x] 1.1 Extend `disclosureButton` in `src/plugins/git/mod/disclosure-controller.js` to add the scope rows for a selected agent source and to write `PullScope` from both coordinator and agent views; read it via `scopeChoice()` on each render, before the menu identity key. Guard `syncAggregate` against missing All-scope totals when the choice changes outside a coordinator.
- [x] 1.2 Add tests (`tests/git-agent-scope.test.mjs`, `tests/git-coordinator-scope.test.mjs`): agent menu rows and check mark, a plain shell still has disclosure only, a choice on the coordinator applies to the agent and the reverse, stale agent menu callbacks, persistence and invalid-record defaults unchanged.

## 2. A selected agent's Current scope shows only its own pull request, and All scopes keeps the repository-wide list with that pull request pinned

- [x] 2.1 Apply the scope in the ordinary list path (`ordinary-list-view.js`) so Current scope renders only the resolved agent PR, the existing empty text when there is none, and the existing agent Loading mask while the association is pending.
- [x] 2.2 Add agent scope resolution tests (`tests/git-agent-scope.test.mjs`): agent with a branch PR, without a PR in both tabs, a replacement agent with a menu open, and a switch to All scopes without a new repository read. Seed All scopes explicitly in existing tests of the repository-wide agent list.

## 3. Switching scope between coordinator and agent views never leaves the Git panel on a permanent Loading line

- [x] 3.1 Reproduce the stuck Loading in a regression (`tests/git-coordinator-loading-bound.test.mjs`: a waiting coordinator whose provisional scope id or generation churns) and key the waiting Loading bound in `aggregate.js` on machine and parent so it always settles.
- [x] 3.2 Update README, `docs/FLEET-STATUS.md` and `docs/TESTING.md` where they describe scope, and capture coordinator and agent screenshots with both choices in a disposable native home.
