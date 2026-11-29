# Proposal

## Why

The Automatic reset switch currently becomes a tinted disclosure unlike the ordinary Settings rows beside it. Reusing the exact Plugins group component for provider details restores an existing visual pattern without changing reset authorization or execution.

## What Changes

- Keep Automatic reset an ordinary Settings row in both states, without a chevron, panel background or rounded block; its switch alone shows or hides the details below.
- Render Claude and Codex as separate instances of Plugins' shared `disclosure()` component, initially collapsed, remembering each provider's fold separately for each selected machine within the Settings view.
- Put a muted `N selected` reset-type count in each group's existing summary slot, with no new trailing-column measurements.
- Use normal shared account field rows: email at the body's existing left title edge, native reset checkboxes vertically stacked in that row's right-side control area.
- Keep both provider headers when one has no accounts, with `0 selected` and no invented account or checkbox rows.
- Preserve readable labels and humanizing fallback, per-machine consent, unchecked new types, off-by-default behavior and stale-context guards. Add no spending or timing text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: replace the Automatic reset row's integrated disclosure and nested inventory with ordinary toggle visibility plus standard provider groups and account rows.

## Impact

- `src/features/settings/plugins-ui.js`: generic declared checkbox-group rendering; no Usage-specific markup.
- `src/ui/settings-kit.js`: reuse `disclosure`, `fieldRow` and existing summary/trailing helpers, adding optional keyboard and live-callback guarding support without changing existing callers' defaults.
- `src/plugins/usage/model.js`: keep both provider shells in the presentation projection, even with empty inventory; reset identity, eligibility and workers remain untouched.
- `tests/usage-settings-layout.test.mjs`, reset model and shared Plugins fixtures: targeted coverage of visibility, independent folds, multiple/empty account inventories, alignment and accessible interaction.
- `README.md`, `docs/PLUGIN-UI.md` and `docs/TESTING.md`: describe the revised presentation and focused checks.
- PR #128 is merged; PR #127 is open at planning time. Use the current shared helpers, adopting #127's shared trailing-column definitions if merged before implementation; do not copy its constants or change unrelated surfaces.
