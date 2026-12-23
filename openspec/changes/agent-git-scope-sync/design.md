# Design

## Context

- The options menu is built in `disclosure-controller.js#disclosureButton`. Scope rows are added only when `self.context` starts with `tasks:` (coordinator), and `choose` applies a scope only in that context.
- `PullScope` (`pull-scope.js`) stores `{version:1,revision,scope}` under `custom.git.coordinator.scope` in localStorage. `main.js#scopeChoice()` syncs it; `coordinator-sync.js#syncAggregate` swaps `AggregatePulls` (Current) and `CoordinatorPages` (All).
- A selected agent (worker) lives in an ordinary space, so Git uses the ordinary single-repository path: the repository of the agent's live cwd, its full PR list, and the agent's own PR pinned above it via the selection controller (`pull-selection.js`, `ordinary-list-view.js`).

## Decisions

1. **One menu, one setting.** `disclosureButton` adds the scope rows when the source is a coordinator *or* an ordinary source with a selected agent terminal (`location(f).terminal` non-null and an agent app). `choose` writes the same `PullScope` in both. The key name stays `custom.git.coordinator.scope` so existing saved choices keep working with no migration.
2. **Agent Current scope = the pinned PR only.** The existing selection controller already resolves the agent's PR for its working copy/branch (tab-named PR, branch, cached association). In Current scope the ordinary list shows only that pinned PR (no repository sections). All scopes is the existing list. No new GitHub query: the pinned PR comes from the same read and targeted read as today. With no associated PR, the existing per-tab empty text appears. While the association is pending, the existing `git-agent-loading` mask stays.
3. **Shared, live choice.** Both paths call `scopeChoice()` (which runs `PullScope.sync()`), so a choice made in the coordinator view is in effect the next time an agent view renders, and the reverse. `optionsKey` already includes the scope value, so an open menu re-keys when it changes.
4. **Repository reads stay the same in Current scope.** The agent view keeps its existing repository reads (needed for the pin and for an instant switch back to All scopes). Folded and quiet rules are unchanged. This keeps the change small; narrowing reads is a possible follow-up, not part of this change.
5. **Loading.** First reproduce the screenshot's case in a regression around `panelLoading` and `aggregateCold`. The first suspect is a scope switch or agent round trip that recreates the aggregate controller (`syncAggregate` replaces it when `mode` differs) while a seed or remembered-wait scope leaves `busy`/`loading` set without a pending read. Then fix the controller so Loading always ends in rows, an empty notice or a read notice. If the Loading turns out to be unrelated to this path (for example the open cross-host report in `docs/GIT-SCOPE-FOLLOWUP.md`), the outcome is reworded with the maintainer's approval and the finding is reported as a follow-up instead.

## Loading diagnosis (implemented)

Round trips between coordinator and agent views with both choices settled normally in the panel fixture. The stuck Loading reproduced instead when a waiting (stale) coordinator's provisional scope id or provider generation changed more often than once a minute: `AggregatePulls.syncLoading` keyed its one-minute episode on scope and generation, so each change restarted the bound. The `remembered-wait` and `fleet-waiting` scope ids include the owner/pane candidate and fleet generation, and flapping verification alternates ids. The episode for a waiting context is now keyed on machine and parent, and its expiry check accepts the same waiting identity. A verified scope still starts a fresh episode. The owner's live evidence was not captured, so this is the demonstrated mechanism on this path, not proof that it was the only cause of the screenshot.

During implementation two more defects on this path were found and fixed: choosing a scope outside a coordinator crashed `syncAggregate` when no All-scope totals existed, and an agent's first menu open was refused because the menu key was computed before the stored choice was read.

## Risks

- Default change for agents (Current scope shows only the agent's PR). This matches the brief's single shared setting. People who want the full list choose All scopes once.
- A plain shell (no agent) keeps disclosure only, so the rows don't appear where "the agent's scope" has no meaning.
