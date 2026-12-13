# Proposal

## Why

With local and pc2 coordinators connected, Current scope reportedly shows pc2's task PRs in the local coordinator's Git panel. The local coordinator has no PRs and must instead show `No open pull requests`, without substituting another host's inventory.

## What Changes

- Bind coordinator Current scope to the effective sidebar source's native space, machine and freshly verified Crew owner/home identity, preserving explicit header holds.
- Treat a verified empty coordinator PR inventory as an authoritative empty task scope, never an invitation to borrow another coordinator or repository list.
- Add simultaneous two-host regression coverage for empty and populated scopes, navigation, delayed verification and obsolete replies.
- Keep scope preference values, All scopes repository-wide behavior, ordinary worker Git and the Git panel layout unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Make selected-host isolation and authoritative empty Current scope explicit for coordinator Git.

## Impact

The existing path is Git location/source resolution, the plugin registry's pull context, Crew fleet verification and Git's aggregate publication. Prefer a narrow correction at the first incorrect identity handoff; avoid reorganizing these modules. PR 192 is concurrently planning to modularize the Git panel, so any eventual edit to `main.js`, `aggregate.js` or `location.js` must be called out in the implementation handoff.

At planning time, simultaneous-host control fixtures passed with qualified native IDs, including an empty local scout scope. The separate reported cross-host leak's exact cause is not established; implementation must expose its failing handoff before adding a speculative routing correction. The verified childless empty-scope boundary is independently reproducible and can be fixed first. No native window is available; validation uses targeted tests only.
