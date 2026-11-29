# Proposal

## Why

Git's stage controls are 160 logical pixels wide because an intrinsic probe deliberately includes a sixteen-digit Build round; its zoom-only cache also cannot follow a font change. Header-type rows independently choose trailing padding, slot sizes and gaps, producing visibly different columns within and between the sidebars and centre panes.

## What Changes

- Size every stage button from one finite native-measured caption set: Build, Review, Approved and Build 2–99, plus the existing 6px side padding. Use a fixed, non-growing width keyed by the current interface font/style and zoom, never by available space or previously displayed captions.
- Clip/ellipsise rare longer Build rounds inside that same box, exposing the complete caption only on overflow; preserve accepted round data and guarded actions.
- **Decision requested:** keep GitHub verdicts as their own natural-width controls in the existing left metadata run, excluded from stage sizing. Changes requested is not a managed stage: it appears at most once per PR row when GitHub reports CHANGES_REQUESTED, independently of an optional stage at the right. The alternative is a short verdict caption with the complete verdict in its tooltip; do not choose silently during implementation.
- Define one trailing-column contract for slot width, panel-inner-edge inset, derived centre line and adjacent-tool gap. Route Git/Files headers, Git's tab strip/repository headers/stage right edge, Spaces/Agents headings and disclosure/count rows, and Custom pane headers through it.
- Keep glyph sizes, existing 24px/28px hit targets, colours, heights and actions; derive compensating insets for differently sized targets and nested list gutters. Apply the same contract to present controls in compact and expanded layouts without inventing absent controls.
- Add complete-renderer geometry, shared-value mutation and font/zoom sizing regressions, with disposable native before/after measurements at 100%/130% and a wider interface font.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Replace safe-integer-length common stage/verdict sizing with compact finite-stage sizing, overflow-only round tooltips and independent verdict sizing; align Git controls using the shared trailing column while preserving list gutters.
- `workspace-experience`: Establish one shared trailing-column definition across customization-owned sidebar/pane header-type rows and keep count/plus/rename axes consistent with it.

## Impact

Presentation helpers in `src/ui/ui.js`, Git and Files renderers, Spaces, Agents and pane headers, their existing geometry fixtures, README and header/testing documentation. Expected implementation remains one reviewable presentation-only PR with three outcomes; no controller extraction, Git/Crew transport, selection, persistence, native host patch or live deployment is included. Coordinate the narrow Git presentation-method edits with the parallel git-controller-split task; do not edit request/controller logic.

The prior safe-integer stage-width and Git 3px trailing-control specifications are intentionally superseded, not silently retained. Approval must resolve the single verdict-presentation choice before implementation.
