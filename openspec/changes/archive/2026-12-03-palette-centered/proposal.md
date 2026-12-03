# Proposal

## Why

The command palette sits 60 logical pixels below the window top instead of following Settings and Usage's native dialog positioning. The current specification explicitly preserves that top-centered presentation, so matching regular modals requires a planned specification change rather than an implementation-only correction.

## What Changes

- Position the owned command palette through the same native dialog mechanism as Settings and Usage, removing its independent top-offset positioner.
- Keep the palette's existing 620px width, 410px outer height (408px body), constrained-height behavior, native dimming and dismissal/toggle semantics.
- Center the full-height surface rather than its filtered results, preventing vertical movement while typing or clearing.
- Check the separate Jump picker against the same rule, retaining its native positioning if already consistent and correcting only a demonstrated mismatch.
- Add focused regression coverage and disposable-host before/after measurements at 100% and 130% zoom, including short filtered lists.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: Replace the owned palette's top-centered scenario with the ordinary native-dialog placement rule and specify stable full-height search surfaces for palette and Jump.

## Impact

Primary targets are `src/features/palette/main.js` and `mod.json`, their guarded metadata recognition in `tools/runtime/palette-policy.mjs`, and palette/picker regression fixtures. Jump already declares a 640×443 native dialog and reserves a definite list viewport, while Settings and Usage rely on native dialog placement; no numeric vertical-bias claim has yet been established by native measurements. Extend `tests/features/settings-palette-native.mjs` for all four surfaces and update relevant README/testing guidance after implementation. No native binary/frame changes, live deployment, session mutations or new dependencies are proposed.
