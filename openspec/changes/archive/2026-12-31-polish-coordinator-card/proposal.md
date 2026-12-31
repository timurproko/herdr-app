# Proposal

## Why

The Coordinator card in Settings → Intelligence omits the profile icons people recognize elsewhere and leaves a pencil-sized gap after Model even though it has no pencil. During opening, routine profile detection can flash as an amber warning and push Workers down.

## What Changes

- Show the same icon as Settings → Profiles beside each CLI in the Profile menu and closed field, using the generic profile glyph when needed.
- Extend Coordinator Model through the worker pencil column so the gap to Account matches the gap to Effort. Keep the remaining columns and narrow layout in place.
- Keep opening frames free of transient and cached notices. Show actual problems once the relevant results arrive, without delaying editing or weakening validation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Revise the compact Coordinator layout, specify icon presentation and distinguish opening feedback from confirmed problems.

## Impact

The change affects the shared profile lookup and Settings dropdown, the Intelligence renderer and Crew display model, and windowless regression tests. It changes no host API, profile configuration, launch policy, worker controls or discovery requests.
