# Proposal

## Why

The Usage dialog exposes `Overage_included reset` while Settings calls the same reset `Included overage reset`, hiding its actual model identity. A read-only live usage response confirms that grants clearing `seven_day_overage_included` are labelled for Fable and that the model-scoped weekly quota is displayed as Fable.

## What Changes

- Display the verified Fable reset as **Fable reset** in both the Usage dialog and Usage settings through one shared presentation function.
- Keep **Full reset** unchanged and provide underscore-free, readable fallback labels for unfamiliar types.
- Preserve provider report facts, `typeId`, `resetSelectionKey`, saved selections, coverage, consent and all spending/timing behavior.
- Correct the existing spec and user documentation that currently call this type Included overage reset. Do not change reset-row layout or the concurrent PR 132 grouping work.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Correct the model reset's display identity and require consistent readable names in the dialog and automatic-reset choices without changing authorization.

## Impact

The implementation will reuse `src/plugins/usage/model.js`'s `resetChoiceLabel()` in `src/plugins/usage/mod/main.js`, with focused model and rendered-dialog regression coverage and a naming-only README correction. `bridge.cjs` remains unchanged so raw provider names, grouping, coverage and semantic keys cannot change. No dependencies, provider writes, deployment, native changes or layout changes are required.
