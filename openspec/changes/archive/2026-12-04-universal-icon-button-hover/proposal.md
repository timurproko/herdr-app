# Proposal

## Why

Header options hover squares extend beyond neighboring row highlights, and private icon-button styles in Usage, Settings and other surfaces prevent a universal correction.

## What Changes

- Route every customization-owned icon-button hover through one shared size/inset/radius definition, reduce its painted square without moving glyphs or shrinking click targets, and align trailing hover edges with each container's row/content edge.
- Preserve pressed pin identity, disabled/busy behavior, keyboard operation and native-owned controls; publish the source inventory and native before/after pixel measurements at 100% and 130%.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: universal owned icon-button hover geometry and its relationship to the existing shared trailing column.

## Impact

Shared `src/ui/ui.js`, `panel-kit.js`, `panel-pin.js`, `panel-toggle.js`, Settings helpers and all icon-button consumers discovered under `src/`; header/Settings trailing-column and UI contract tests; existing CI-plan entries. No host binary, native control patch, session mutation or new dependency.
