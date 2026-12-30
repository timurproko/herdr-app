## Why

In Intelligence, a plain click on a worker's Model field leaves the list in drag state: the click takes the release, the press stays armed and the next pointer move drags the row. Rows and cards also start a drag from places that are not their grip.

## What Changes

- A reorder starts only while the left button is still held; a press whose release was lost is dropped.
- Intelligence worker rows drag only from their six-dot grip, never from the Model field.
- Intelligence, Usage and Settings › Plugins cards drag only from a header grip; Plugins cards gain that grip.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: adds the shared rule for when a press becomes a reorder.
- `crew-models`: rows and cards drag from their grips only.
- `plugin-integrations`: Usage cards drag from their grip only; Plugins cards get a grip.

## Impact

`src/ui/reorder.js`, `src/features/settings/model-lists.js`, `src/features/settings/plugins-ui.js`, `docs/REORDER.md`, README and windowless tests. No saved order, preference or policy format changes.
