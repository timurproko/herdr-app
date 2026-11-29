# Design

## Context

See `proposal.md` for motivation and `specs/plugin-integrations/spec.md` for behavior. PR #128 is merged. Its generic `pluginPage()` currently replaces the enabled checkbox-group field's ordinary row with a direct `collapsible()` call and two successive `U.gutter` indents. Plugins Requirements and Repositories instead call `settings-kit.js`'s `disclosure()`, which owns the panel, measurement animation, header, summary/status rail and chevron.

The wrapper currently stores folds in a view's `pluginOpen` map and measured heights in `pluginHeights`; these are view-local, not persistent preferences. It does not forward keyboard support or a live toggle guard yet. PR #127 remains open at planning time; current shared helpers are the available alignment source.

## Goals / Non-Goals

**Goals:** compose the existing Plugins group and account field-row components from the generic declaration renderer, preserving their styling and accessible independent controls. Distinguish presentation folds from machine-bound authorization.

**Non-Goals:** no changes to reset workers, spend thresholds, scheduling, receipts, transport, consent identities or exported preferences; no restyling other Settings pages, new dimensions, extra explanation or durable fold-storage system.

## Decisions

### Layout for approval

Conceptual columns only; spaces below are not authored dimensions. Ordinary row separators, group panels, spacing and trailing positions come from existing Settings components.

```text
Check usage                                      [on]
Summary in sidebar                               [on]
Automatic Claude account                         [on]
Automatic reset                                  [on]

Claude                                  2 selected  v
Codex                                   0 selected  v

Percentages                              [Used | Remaining]
```

Expanding Claude while Codex remains collapsed:

```text
Automatic reset                                  [on]

Claude                                  2 selected  ^
first@example.com                   [x] Full reset
                                    [ ] Included overage reset
second@example.com                  [ ] Full reset
                                    [x] Included overage reset
Codex                                   0 selected  v
```

Switching off removes both provider groups, leaving the same plain Automatic reset row. Both provider groups initially start collapsed, as Plugins sections do. A provider with no accounts keeps its header (`0 selected`); its expanded body contains no account rows or new empty-state copy.

### Exact group component, not a look-alike

Call `disclosure()` once per declared provider from `pluginPage()`. Do not reconstruct its header, background, padding, chevron or animation by calling the lower-level `collapsible()` directly. Extend `disclosure()` only with optional keyboard/accessible-label forwarding and an optional live callback guard, defaulting to existing behavior for current Plugins callers. Retain native measured open/close animation.

Use a page-owned adapter containing the same `pluginOpen` and `pluginHeights` maps that `disclosure()` expects. Key groups by structured page, field, machine and provider identities to avoid cross-machine collisions and avoid `initPlugins()` resetting page folds. A switch only hides/unhides the group subtree; it never clears group state. Keep memory for this Settings view, matching the component's existing lifetime rather than promising app-restart persistence. Old integrated `pageCheckboxFolds` is presentation-only and can be retired without migrating consent.

Alternative rejected: another direct `collapsible()` composition with matching colors would still bypass the required Plugins component and duplicate its layout ownership.

### Account row and summary placement

Use the shared `fieldRow()` for each account. Its title is the email at the group body's unindented left edge; its widget is a vertical stack of that account's existing native checkboxes. Keep the shared row's normal vertical centering, wrapping and title/control separation. Stack checkboxes using existing shared spacing tokens, with no custom offsets or new widths. Do not indent email or checkbox containers beneath provider titles.

Use muted `N selected` in `disclosure()`'s existing `summary` slot, counting distinct checked option keys currently displayed for that provider. It describes consent choices, not available credits or spent resets. Empty and stale-only selections count as zero. Reuse the status/trailing rail and its existing sizing; no placeholder action button is added by the feature. Recheck #127 at implementation time: if merged, consume its shared trailing definitions rather than reproducing them.

Alternatives rejected: inline email-plus-checkbox labels obscure account ownership; separate nested headings reproduce the rejected indentation. A wide horizontal checkbox strip risks truncation and introduces fit logic absent from standard rows.

### Provider shells and safety

Keep `resetChoiceGroups()` presentation-only, but return Claude and Codex shells even when their account arrays are empty. Continue filtering unavailable accounts and deriving options from reported types; never infer inventory. Keep readable-label normalization, grant deduplication and semantic selection keys unchanged.

Retain live machine/page-enable/toggle/membership checks for checkbox callbacks and apply equivalent guards to group toggles. Preserve the independently keyboard-operable switch and native `Checkbox` control; give checkbox accessible names both account and reset type to distinguish equal labels across accounts. Closed measured bodies must not expose usable hidden checkboxes or Tab targets; use shared clipping/visibility behavior and cover it in fixtures.

### Focused verification

Update `tests/usage-settings-layout.test.mjs` using the real generic renderer, `disclosure()` and shared UI helpers, rather than mocked look-alikes. Cover off / on collapsed / on expanded; ordinary toggle-row parity; two providers with multiple accounts; independent provider and machine folds; off/on memory; an empty provider and both empty; selected-type counts; unchanged consent on folds; duplicate grants; readable fallback; stale captured callbacks; keyboard switch/groups and native checkbox callbacks. Assert account titles use `fieldRow()` without nesting offsets and group summary/chevron geometry matches Plugins.

Use the existing geometry harness at 100% and 130% for shared left/title and trailing anchors, including a long email. Run only focused fixtures:

- `node tests/usage-reset-model.test.mjs`
- `node --experimental-vm-modules tests/usage-settings-layout.test.mjs`
- `node --experimental-vm-modules tests/plugin-prerequisite-ui.test.mjs`
- `node --experimental-vm-modules tests/plugin-section-geometry.test.mjs`
- `node --experimental-vm-modules tests/usage-auto-reset.test.mjs`

Inspect the changed UI in a disposable native fixture if available without affecting the live desktop; keep proof output in the crew task folder and stop all started instances before reporting. Synthetic checks alone are not pixel or assistive-technology proof. No full suite is needed for this focused change.

## Risks / Trade-offs

- [Shared disclosure changes could affect Plugins] → optional parameters preserve defaults; run existing prerequisite and geometry fixtures.
- [Measured collapsed bodies stay mounted for animation] → verify hidden controls cannot receive keyboard activation or change consent, without breaking measurement or shared transitions.
- [Long email plus two control labels reduces available width] → reuse standard wrapping field-row behavior; cover real shared row geometry at both zooms rather than inventing spacing or truncation budgets.
- [Empty providers add header-only rows] → explicit choice for predictable Claude/Codex grouping, with no fabricated inventory or extra message.
- [Fold lifetime could be mistaken for persistent preference] → document per-machine, per-provider memory within the current Settings view only, matching Plugins' existing view state.

## Migration Plan

No persisted preference or authorization migration. Keep machine consent keys untouched and replace only the view-local integrated fold representation. Normal source build/publication packages the shared helpers; rollback restores prior rendering without losing selections. Update README and plugin/testing documentation with the implementation, not during this approval-only stage.
