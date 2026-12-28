# Proposal

## Why

An open Git panel adds window-thread work even when its rows do not change. This first pass removes repeated presentation work and redundant shared publications without altering the panel's behavior.

## What Changes

- Reuse synchronous display facts and mounted list geometry without caching rendered trees or granting authority from a captured frame.
- Reduce redundant shared writes by renewing the Tabs space-creation receiver only when needed and coalescing routine Git read diagnostics. Publish new rate refusals promptly and keep the existing refresh cadence and activity line.
- Record the measured partial improvement: in the follow-up replay, loaded idle fell from 14.4 to 9.1 ms per CPU frame, and repeated manual refresh from 28.6 to 26.4 ms, against 4.1 ms closed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Reuse display facts without granting authority, and avoid redundant receiver and Git diagnostic publications while retaining meaningful changes.

## Impact

Git's render and controller boundary, runtime diagnostics, and the Tabs receiver lease. No changes to native App/Core binaries, approved UI, request cadence, task limit, or deployed user state. The task-ownership fix in #214 and the refresh-icon change in #215 are independent.

This change does not require or deliver panel-closed responsiveness. Remaining Custom work moves to [PR #224](https://github.com/timurproko/herdr-app/pull/224); isolating native shared-state invalidation moves to a separate native App update.
