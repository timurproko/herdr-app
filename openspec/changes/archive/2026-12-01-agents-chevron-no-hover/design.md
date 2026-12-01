# Design

## Context

See `proposal.md` for motivation. `src/features/agents/main.js` currently puts `on_click(toggle)` on the group row and another toggle, Tab stop, focus fill and keyboard handler on its nested `sidebarDisclosure`. The main workspace spec explicitly requires that nested square hover; the delta deliberately replaces that prior decision.

## Goals / Non-Goals

**Goals:** Move the existing keyboard interaction to the row and make the chevron passive without changing trailing geometry or whole-row hover.

**Non-Goals:** No changes to shared disclosure behavior, Spaces, Git, Files, agent-child folding, stored folds, sorting or native code. Findings outside Agents are not implementation tasks.

## Decisions

- Replace only the Agents group's nested interactive disclosure with a passive centred chevron slot of the same 24 logical-pixel width and height. Preserve its ID where useful for geometry tests, the glyph, trailing inset and numeric/status rail. Merely removing its hover is rejected: that would retain two controls and a misleading keyboard target.
- Put the button role, Tab stop and state-aware accessible name on the existing group row. Reuse its toggle for pointer and native Enter/Space activation. Disposable native validation found that GPUI dispatches a button-role activation click even after a custom key handler stops propagation; omit that handler to avoid toggling twice. Use supported host accessibility methods, not invented DOM attributes. Preserve the existing whole-row hover; any focus treatment belongs to the row, not the glyph.
- Do not modify `sidebarDisclosure` or `iconButton`: Spaces requires those independent controls and their square hover. Use the existing passive slot/chevron primitives instead of adding a new shared mode for one caller.
- Extend the existing grouping, dot-column and shared trailing-header tests. Assert only the row has an action and focus target, children have no hover/focus/pressed handlers, keyboard and pointer toggles update the accessible state, and Spaces disclosures retain their handlers and square hover. Retain open/folded, count/status, compact, width and zoom coverage.

## Sidebar disclosure findings (read-only)

| Header/control | Observed action | Treatment / disposition |
| --- | --- | --- |
| Agents space/status group headers | Whole row folds; nested chevron duplicates the action and keyboard target | Target of this change: row-only hover/action; passive indicator |
| Spaces connected coordinator rows | Row selects the native space; chevron separately folds connected children | Square chevron hover is appropriate; leave unchanged |
| Spaces machine group headers | Whole header folds; nested chevron also folds, plus/connect are independent actions | Same-action chevron ideally follows row-only indicator semantics; record as follow-up only, preserve in this task |
| Git repository headers, ordinary and coordinator | Whole header folds; shared shell supplies a passive chevron slot | Already matches whole-row indicator semantics; leave unchanged |
| Agents parent-agent child-fold controls | Agent row focuses the agent; child disclosure folds its descendants | Separate action, own hover is appropriate; leave unchanged |
| Files directory rows (tree disclosure, not section headings) | Whole row expands/collapses the directory; chevron is a passive SVG | Already matches whole-row indicator semantics; leave unchanged |

Sidebar title dropdowns, options menus and workspace sidebar-open buttons are not collapsible group headers. Usage summaries have no collapsible sidebar groups; Settings/Usage dialog disclosures are outside the sidebar audit.

## Risks / Trade-offs

- [Removing the button wrapper shifts count or glyph alignment] → Keep a 24px passive slot and use existing 100%/130% complete-renderer geometry tests.
- [Keyboard and click both fire for one activation] → Assert exactly one toggle/notification per supported key and pointer event, and no descendant action handlers.
- [Old tests intentionally require the superseded hover] → Replace those expectations with row-only semantics while retaining independent Spaces assertions.
- [Mock UI tests cannot prove native focus and hover rendering] → Report this limitation; after approval inspect the changed UI if an authorized disposable native fixture is available, without touching live sessions.

## Migration Plan

No data migration or host installation is needed for planning. After approval, normal customization packaging carries the Agents source change; reverting that source restores the old rendering without changing saved folds. Do not deploy or start app instances during this plan-only handoff.
