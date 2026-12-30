# Proposal

## Why

The blue Loading label looks like a link and its dot shifts the text away from the empty message it can replace. The existing header glow can show progress without putting another animation in the list.

## What Changes

- Show `Refreshing…` through the same muted row as `No open pull requests`, with identical placement and no dot or spinner.
- Use the existing breathing line between Git and Open/Closed during first loads as well as warm updates. Keep known results on screen during warm updates and keep the line static under reduced motion.
- Give other panel-kit consumers the same message and use the shared line under the Files sidebar header. Leave headerless file viewers text-only and Settings unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Replace the required blue cold-load dot and suppression of the header line with shared empty-row typography and header progress.

## Impact

Shared panel UI, Git and Files renderers, Files packaging, targeted windowless tests and loading documentation. No changes to read scheduling, verification, saved state, pagination controls or native Herdr.
