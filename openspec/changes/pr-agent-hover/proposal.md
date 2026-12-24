# Proposal

## Why

The Git panel's pull request rows show workflow stage chips (Build, Review, Approved, Ready) taken from GitHub labels, plus a review-verdict chip (Approved, Changes requested). The label automation that sets those labels is being removed from the repositories, so the chips would go stale or disappear unevenly. The person wants the rows without them, and wants a different way to see which agents work on which pull request: hovering a pull request row highlights its live builder and reviewer agents in the Agents panel, and hovering an agent highlights its pull request row in Git.

## What Changes

- Git pull request rows no longer show stage chips or the review-verdict chip. The bottom line keeps tasks and checks; no empty reservation stays on the right. Ordinary GitHub labels are already not shown in rows (spec: GitHub label presentation) and stay hidden.
- Code, reads, tests and docs that served only these chips go away: stage/verdict controls, the stage width probe, stage colours, managed-stage parsing, label fields in the pull request reads, label-fact ordering, and the webhook re-read on `labeled`/`unlabeled` pull request events.
- What the chips did beyond showing text stays reachable elsewhere: the build owner through the existing right-click **Open related agent** item, the reviewer through a new right-click **Open reviewer** item, and both by clicking the highlighted agent in the Agents panel.
- Hovering a pull request row highlights every live agent tied to it (builder and reviewers) in the Agents panel. Hovering an agent highlights its pull request row in Git when that row is shown. The tie comes only from the existing `agent-links.js` rules; no network request happens on hover.
- The highlight uses each panel's existing row hover colour, combined with the selected colour when a row is both selected and related, and clears when the pointer leaves, the panel hides, or the agent or pull request goes away.
- Clicking a pull request row keeps its current behaviour (another task is changing it separately).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: stage, verdict and label requirements for Git rows are removed or replaced; new requirements for linked pull request and agent hover, and for the reviewer menu item.
- `workspace-experience`: the Agents panel shows the linked hover highlight.

## Impact

`src/plugins/git/mod/` (stage-controls.js, label-colors.js, pull-row-view.js, row-presentation.js, pulls.js, agent-links.js, panel-view.js, panel-input.js, main.js, aggregate.js, view-shared.js, list views), `src/plugins/git/relay-notice.js`, `src/features/agents/main.js`, one new shared hover module under `src/shared/`. One new runtime shared key, `custom.link.hover`. Stage and label tests are removed or rewritten; README and Git docs updated. No Crew, CI, GitHub label or other repository changes.
