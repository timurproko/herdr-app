# Tasks

## 1. Git pull request rows show no stage or verdict chips, keep tasks and checks, and leave no empty reservation

- [ ] 1.1 Remove the `review` and `labels` items from `renderPullRow`, the stage/verdict chips, width probe and constants (`stage-controls.js`, `main.js`, `view-shared.js`), `label-colors.js` and `labelPill`; keep `beginAgentMotion` and `relatedAgentAction` in a renamed module. Update row presentation signature, tooltip and accessibility text.
- [ ] 1.2 Remove stage/label/verdict tests or rewrite them to assert absence and unchanged row geometry (`git-stage-*`, `git-stages`, `git-row-labels`, `git-workflow-labels`, `git-no-label-stage`, `pr-stage-native-contract` and affected row tests).

## 2. Pull request reads and webhook handling no longer fetch or react to GitHub labels

- [ ] 2.1 Drop `labels` from `PR_FIELDS` and the GraphQL reads; remove `MANAGED_STAGES`, `pullStage`, `stageLabels`, label-fact ordering, `pullLabelSnapshot`, `projectPullLabels`, `frame.labelFacts` and the aggregate stage focus check, after confirming no CI-fix, notice, monitor or fleet code reads them. Drop `labeled`/`unlabeled` pull request actions in `relay-notice.js`.
- [ ] 2.2 Update read, request-budget and webhook tests for the label-free query and the ignored label actions.

## 3. The build owner and the reviewer stay reachable from the pull request row's right-click menu

- [ ] 3.1 Keep **Open related agent** and add **Open reviewer** for a live linked reviewer, with the same guarded re-check and pin motion, in ordinary and coordinator views.
- [ ] 3.2 Extend `git-context-menu` / `git-agent-menu` tests: reviewer present, ended, moved, other repository, stale capture.

## 4. Hovering a pull request row highlights its live builder and reviewer agents in the Agents panel

- [ ] 4.1 Add `AgentLinks.linkedAgents` built only from `related()` and `roleMatches()`; add `src/shared/link-hover.js` (read, validate, write-on-change, clear, two-minute bound) and package it into both mods; Git writes on row enter/leave, rewrites on changed sets, clears on hide/disable/start.
- [ ] 4.2 Agents rows, compact rail items and collapsed group headers use the existing hover background for linked agents, the selected-hover blend when focused, and render exactly as today without a valid Git record.
- [ ] 4.3 Tests (`pr-agent-links`, new `link-hover` and Agents tests): builder plus several reviewers, unlinked and ended agents, remote disconnected machine, collapsed group, rail, Git disabled or hidden, stale record, no write on pointer move.

## 5. Hovering an agent highlights its pull request row in the Git panel when that row is shown

- [ ] 5.1 Agents writes the hovered address on enter/leave and clears on sidebar close and start; Git tints shown rows whose `linkedAgents` include it, in list, pinned and coordinator placements, and a collapsed repository header that contains one.
- [ ] 5.2 Tests: ordinary and coordinator rows, pinned and selected row, Closed tab, scrolled-away and collapsed repository, agent ending while hovered, no network reads on hover.

## 6. README and Git docs describe the label-free rows and the linked hover

- [ ] 6.1 Update README, `docs/GIT-WEBHOOKS.md`, `docs/GIT-REQUEST-BUDGET.md`, `docs/TESTING.md` and other docs that describe stage chips, labels or Primer colours.
- [ ] 6.2 Capture the preview page `.artifacts/pr-agent-hover/preview.html` from an isolated instance with made-up data, and leave one isolated live window for the person.
