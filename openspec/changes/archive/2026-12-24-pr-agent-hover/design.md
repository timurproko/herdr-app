# Design

## Context

- `pull-row-view.js#renderPullRow` builds the row's bottom line from tasks, checks, a `review` item (verdict chip from GitHub `reviewDecision`) and a trailing `labels` item. Through `stageLabels`, that `labels` item shows only the managed stage chip; ordinary GitHub labels are already left out of rows and tooltips.
- `stage-controls.js` holds the stage and verdict chips, their shared width probe (`stageBoxProbe`, mounted from `main.js`), and two actions that remain useful: `beginAgentMotion` (pin motion toward an agent) and `relatedAgentAction` (right-click **Open related agent**).
- `label-colors.js` (Primer-derived) is used only by the stage chip (`stageColor`) and by `labelPill`, which only stage-free label lists would reach. Rows never have those.
- `agent-links.js` ties agents to pull requests: `related()` (live agent entries: crew.pr, tab name, footer badge, or branch) and `roleMatches()` (crew.kind build/review terminals by crew.pr, build also by branch). The coordinator view goes through `aggregate.target/stageTarget`, which use the same `AgentLinks`.
- `setShared(key, value)` makes every mod re-render and is persisted (herdr.d.ts). The Agents panel (`src/features/agents/main.js`) is a separate mod copy from the Git panel.

## What the stage controls do today, and where each function goes

| Function | Today | After |
| --- | --- | --- |
| Build / Approved / Ready chip click | Focus the build owner (ship/fix terminal) with pin motion | Right-click **Open related agent** (existing, same `relatedAgentAction` and pin motion); click the highlighted agent in Agents |
| Review chip click | Focus the reviewer terminal | New right-click **Open reviewer** item, live reviewers only (`roleMatches(..,'review')`), same guarded re-check and pin motion; click the highlighted agent in Agents |
| Verdict chip click (Approved / Changes requested) | Focus the build owner | Same as Build above |
| Dim chip and its accessibility reason (ended, disconnected, unavailable) | Explains a missing target | Goes away: an ended or offline agent is simply not highlighted |
| `Build n` round caption from `crew.round` | Shows the current round | Goes away; `crewMetadata` still parses round/finding/approved for other users, unused fields are dropped if nothing else reads them |
| Stage colour from label hex, width probe, trailing padding | Presentation only | Goes away |

Row click keeps its current behaviour; a separate task changes it.

## Decisions

1. **Remove the verdict chip too.** It renders the same "Approved" text the person asked to remove, and its only action is the build-owner focus, which stays reachable. GitHub's `reviewDecision` keeps being read only if something else needs it (row accessibility text and tooltip use it today; those mentions go as well). If the maintainer wants the verdict kept, outcome 1 keeps it and only stage chips go.
2. **No label reads.** The GraphQL list/targeted reads and `PR_FIELDS` drop `labels`; `pullStage`, `stageLabels`, `MANAGED_STAGES`, `labelRead`/`labelRevision`/`labelEpoch` ordering, `pullLabelSnapshot`, `projectPullLabels` and `frame.labelFacts` go. Labels never cost a separate request, but `labeled`/`unlabeled` webhook events cause repository re-reads; `relay-notice.js` drops those two actions so they stop costing reads. Before deleting each piece, check CI-fix, notices, monitor and fleet code does not read it (current search: only the row, aggregate stage focus and reads use them).
3. **One matching rule.** `AgentLinks` gets one method, `linkedAgents(pr, repo, snapshot, admit)`, returning the live, connected addresses tied to a row: the `related()` best match plus live `roleMatches()` build and review matches (all reviewers). It adds no new rule, IO or guess: an agent that `related()`/`roleMatches()` would not return is never highlighted. Coordinator rows pass the aggregate's existing membership `admit`.
4. **Hover crosses mods through one shared key.** `custom.link.hover` holds `{version:1, source:'git'|'agents', token, at, addresses?:string[], address?:string}`. It is written only on pointer enter and leave (`on_hover`), never on pointer move, and only when the value changes, so each mod re-renders once per enter/leave. A small shared module (`src/shared/link-hover.js`, packaged into both mods) owns read/validate/write/clear.
   - PR hover: Git writes `source:'git'` with `addresses` from `linkedAgents` for the hovered row. While still hovered, Git's own renders recompute and rewrite only if the set changed (an agent appears or ends).
   - Agent hover: Agents writes `source:'agents', address`. Git computes, for rows it is already rendering, whether `linkedAgents(row)` contains that address, once per frame per row.
   - Clearing: the writer clears its own record on leave, on panel hide (Git `shown()` false, Agents sidebar closed), on disable, and on its mod's start (a fresh copy cannot be hovering). Readers ignore a record from a disabled Git plugin, a record whose source is the reader itself, and any record older than two minutes; the writer refreshes `at` on its ordinary renders while the pointer stays, so a long still hover keeps working and a crash cannot leave a stuck highlight.
5. **Look.** Related rows use the panel's existing hover background: Git `t.hover`, Agents `itemHover(t, focused)`. A row that is both selected and related uses `itemHover(t, true)`, the existing selected-hover blend, so it stays visibly selected and is distinct from plain selection. No new colours, borders, lines or popups.
6. **Quiet when hidden.** No auto-expand and no auto-scroll on hover. An agent in a collapsed Agents group tints that group header instead. The rail (collapsed sidebar) tints the compact agent item. Agents scrolled out of view show nothing. Remote agents highlight like local ones when their machine is connected (`linkedAgents` already requires that). In Git, a PR scrolled away shows nothing; a collapsed repository tints its header; the Closed tab highlights a shown row only when a live agent is still tied to it.
7. **Git disabled or panel closed.** No record is written and any Git-sourced record is ignored, so Agents renders exactly as today.

## Risks

- Every enter/leave re-renders all mods once. Rows are virtualised and the write is skipped when unchanged; no per-move writes.
- `custom.link.hover` is persisted by the host. Clearing on start, hide and leave plus the two-minute reader bound keep it from sticking.
- Removing label reads also removes the coordinator's label-fact coherence machinery; tests covering it are removed with the feature.
