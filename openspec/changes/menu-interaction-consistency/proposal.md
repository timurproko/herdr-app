# Proposal

## Why

Menu changes in PRs 152 and 153 affected shared renderers beyond the intended sidebar options, and several existing menus conflate a saved choice with a hover highlight or clip their final row. The expanded request calls for an app-wide menu audit, independent inline-action feedback and matching Spaces/Agents heading spacing rather than an isolated Start Crew colour edit.

## What Changes

- Inventory every customization-owned menu, dropdown and picker, recording its shared renderer, baseline tokens and the visual delta against `df87ea9` before PR 152.
- Separate saved checked choices from transient pointer/keyboard highlights throughout the shared menu families; retain captured-target actions, native dismissal and current feature options.
- Restore baseline appearance for menus unintentionally affected by the global row-token change, while retaining the intentional standard sidebar-options treatment and recording any necessary correction explicitly.
- Make every click-triggered menu toggle on its own still-visible trigger, positioned below it or flipped above without overlap; retain outside-click and Escape dismissal, including panel titles, terminal titles, + and account pickers.
- Give the shared inline role action its own pointer and matching keyboard-focus treatment, including reachable focus and focus-safe reveal in the + menu and Start page.
- Use balanced standard menu insets and content-sized, bounded widths; account for borders, section labels and scrolling in popup sizing rather than clipping the last row.
- Remove the surplus Agents heading top inset while preserving title/three-dots alignment and existing grouping.
- Align Usage Automatic reset disclosure rows with the Plugins reference: equal horizontal fill/content insets, chevrons inside the toggle column and no fill under the scrollbar; audit other Settings disclosure consumers without changing text or behavior.
- Add targeted regressions and disposable native before/after coverage for every inventory entry at 100% and 130%, with one indexed contact sheet per zoom.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Common Custom menu state, geometry, inline-action and sidebar heading presentation.
- `plugin-integrations`: Sidebar options and account-style choice menus obey the common state rules without changing their actions or dismissal contracts; Usage and other Settings disclosures retain symmetric scrollbar-safe insets.

## Impact

Shared presentation in `src/ui/ui.js`, `panel-kit.js`, `choice-menu.js`, `machine-picker.js`, `settings-kit.js` and sidebar title sizing; small caller state adaptations in launch menus, account/enrollment pickers, Settings and plugin menus where required. `src/features/agents/main.js` owns the extra heading inset. The detailed inventory and baseline audit are in `inventory.md`; implementation decisions and proof boundaries are in `design.md`.

No new user messages, controls, options, dependencies, native patches, credential access, automatic action replay or production deployment. Host-owned native menus are inspected/documented, not patched. Functional search/colour/checkbox picker content is not flattened into a plain action menu.
