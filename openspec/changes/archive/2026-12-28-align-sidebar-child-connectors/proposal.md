# Proposal

## Why

Agents indents children too far, while the Spaces line touches the child badge. The current spec explicitly preserves the old Agents placement.

## What Changes

- Centre stems under parent icons and align child icons with parent labels as in Spaces. Keep the Agents stroke, corner and gap in both lists.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: Align child connectors across both sidebar trees at every supported depth.

## Impact

Shared sidebar UI, Spaces and Agents row rendering, and focused layout tests only. No host or data changes.
