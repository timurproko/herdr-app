# Proposal

## Why

Spaces and Agents open their options beside the trigger and cannot close them with a second trigger click, unlike Git. Agents also lacks Git's durable bulk disclosure action, and coordinator Git's scope labels are unnecessarily long.

## What Changes

- Add Agents' first-row Collapse all / Expand all action, with Git's icons, availability rules, single-use activation and revisioned client-local persistence; individual group toggles remain independent.
- Move Spaces and Agents onto Git's shared native Popover pattern: below/right anchoring, window-edge accommodation, same-trigger dismissal, outside/Escape/row dismissal and focus return.
- Share the menu surface, row height, icon, heading and check columns across all three menus.
- Rename coordinator Git's section to Show pull requests for and its choices to All scopes and Current scope, retaining stored values, icons, checks and Current scope as default.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Consistent sidebar options lifecycle and appearance, durable Agents group disclosure, and shorter coordinator scope captions without semantic changes.

## Impact

Source touchpoints are `src/features/agents/main.js`, `src/features/spaces/main.js`, `src/ui/panel-kit.js`, `src/ui/ui.js`, Git's menu/disclosure helper, and packaging mappings as needed. Targeted regression and disposable native pointer evidence will cover all three menus after approval; proof and process-shutdown receipts stay outside the checkout in the task folder. No native patch, live deployment, machine-group merge or coordinator-loading change is included.

`agents-merge-machine-groups` may overlap Agents' group/fold integration; consume its existing group identities rather than changing grouping policy. PR 149 shares Git's main file but its loading/controller lines are outside this change; Git edits should stay menu-local.
