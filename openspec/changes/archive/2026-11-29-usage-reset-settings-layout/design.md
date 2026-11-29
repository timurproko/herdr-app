# Design

## Context

See proposal.md for motivation and specs/plugin-integrations/spec.md for the observable contract. The screenshots show the enabled row and a separate Resets row, with provider, email and checkbox left edges currently equal.

`src/plugins/usage/model.js` builds `resetChoiceGroups` from `resetTypes`, currently copying `grant.name` into the checkbox label. Claude's collector derives model names from `seven_day_*` by capitalizing the first character; that turns `seven_day_overage_included` into `Overage_included reset`. No clearer provider-facing wording was found in the relevant code/docs.

`src/plugins/usage/mod/settings-page.js` declares `checkboxGroups` with title Resets. `pluginPage` in `src/features/settings/plugins-ui.js` draws the ordinary row (including its separator), then a second `collapsible`. It stores folds in `pageCheckboxFolds` keyed by page, field and machine, and currently unfolds when the switch is enabled. Native Checkbox callbacks recheck enabled state, captured machine and current inventory.

`src/ui/ui.js` already owns `settingsRow`, `collapsible` and `chevronSlot`. The parallel git-stage-button-width task is defining their shared trailing icon column; this change consumes those primitives and introduces no new column width or edge offset.

## Goals / Non-Goals

**Goals:** Keep labels purely presentational, preserve independent toggle/disclosure semantics and reuse generic Settings composition with a real nested checkbox tree.

**Non-Goals:** Do not edit collector mappings, semantic type IDs, selection keys, spend logic, quota thresholds, journals, consent defaults, collection timing or preference portability. Do not add plugin-specific rendering branches or a new settings framework.

## Decisions

### 1. Format labels without mutating reset facts

Use a pure presentation formatter at the checkbox-choice projection. Map known reset names to existing readable wording, specifically **Included overage reset** for `Overage_included reset`. This is natural English for the observed provider field; the source provides no better human-facing title. Preserve established Full reset and model reset names. Unknown names replace underscores with spaces, collapse whitespace and use sentence case; missing names use a neutral readable Reset label rather than displaying serialized type IDs. Tests cover known labels, unknown fallback and unchanged selection keys.

Alternative rejected: changing the collector's group name or `typeId`. Collector fallback identities can incorporate names, so a cosmetic correction must not accidentally alter consent or spending authority.

### 2. Integrate the existing disclosure with the field row

For declared grouped-checkbox fields, use the generic shared collapsible row as the enabled field's single header with the existing switch as its trailing control, followed by the shared chevron slot. Remove the second Resets title declaration and omit only the separator between this header and its own body; keep normal surrounding Settings row boundaries. If a small shared composition extension is needed to preserve the current Settings row dimensions and independent controls, keep it generic and optional so other disclosures remain unchanged.

Off renders an ordinary switch row without chevron or body. On/collapsed renders the single header; on/expanded mounts the inventory directly beneath it in the same block. Keep page/field/machine fold keys and existing enable-to-unfold behavior. Folding never changes consent; switching off preserves selections. Guard old disclosure callbacks as strictly as checkbox callbacks.

Ensure the embedded switch consumes its pointer/keyboard activation instead of bubbling into disclosure activation. Use existing focus/key handling conventions for Enter/Space and expose meaningful disclosure name/state through the supported host accessibility API. The switch and checkbox labels remain independent. Do not invent an alternate chevron SVG, per-call right padding or trailing width.

Alternative rejected: hiding the Resets title while retaining a second disclosure row. That would preserve the structural defect and introduce an empty control.

### 3. Nest the inventory with shared spacing

Keep provider headings, group each account beneath its provider using the existing Settings indentation token/pattern, then wrap that account's native checkbox rows in one additional matching nesting inset. Avoid inserting spaces in labels or treating typography alone as hierarchy. No new guessed reset inventory or explanatory content is introduced.

### 4. Targeted proof only

Extend `tests/usage-plugin.test.mjs` and/or a focused renderer fixture that loads the real shared UI helpers, plus focused reset-model tests. Cover off, enabled/collapsed and enabled/expanded trees, absence of the separate Resets heading and interior separator, shared chevron slot composition, provider/account/checkbox ancestry and relative nesting. Exercise pointer and keyboard folding, switch/disclosure independence, fold memory across rerenders and machine switches, native Checkbox on_change, default-off consent and stale callback guards.

Keep PR #111 safety fixtures intact and run relevant focused commands only: `node --experimental-vm-modules tests/usage-plugin.test.mjs`, `node tests/usage-reset-model.test.mjs`, `node --experimental-vm-modules tests/usage-auto-reset.test.mjs`, and `node tests/plugin-ui-contract.test.mjs` (adjust the VM flag for any new renderer fixture). Document the generic declaration behavior in docs/PLUGIN-UI.md and the visible change in the Usage README section. No full suite or live spend is part of this task.

## Risks / Trade-offs

- Embedded switch bubbles into header → independent event/focus guards and regression cases; no change to toggle behavior elsewhere.
- Formatter changes semantic identity → format only projected labels and assert exact selection keys remain unchanged.
- Shared-row updates collide with parallel alignment work → use existing exported primitives, never duplicate their geometry, and leave shared-column policy to its owning task.
- Synthetic trees do not establish native pixels/accessibility → inspect the changed UI in a disposable fixture after approval where available; record any remaining native verification gap without using real reset credentials or claims.

## Migration Plan

No stored preference or consent migration. Normal customization build/publication only after plan approval; no live deployment is required. Reverting the presentation code restores the previous UI while retaining all machine-local selections and safety receipts.
