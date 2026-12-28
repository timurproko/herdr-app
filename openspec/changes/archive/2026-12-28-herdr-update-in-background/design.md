# Design

## Context

`plugins-update-row.js` starts `updatePlugins` in the Settings callback context. Closing the overlay marks `pluginUpdatesClosed` and the host can drop the native task without running its `finally`. The stored batch's six-minute lease is then the only way out of Updating. The non-footer workspace chrome already owns background Custom and plugin checks and provides live callback contexts independently of Settings.

## Goals / Non-Goals

- Separate explicit update ownership from the Settings view while preserving existing action and transport safety.
- Keep a single update executor, shared result, and ordinary Settings row. No detached plugin runner, automatic retry, native patch, success toast, or changes to shared button cursors.

## Decisions

1. **Hand off to the mounted workspace chrome.** Settings makes a single, bounded explicit request after the existing eligibility checks. Reuse an existing cross-mod request pattern with an expiring token; the non-footer chrome claims it once in a live callback. Reserve the shared batch before yielding so other windows cannot race the request. Capture the verified pending rows at admission and keep the existing inventory order, route and provider-generation checks. Do not retain Settings context or restore an unclaimed request as work after an app restart. Keep manual Check now on its current read-only path. Reusing the chrome owner, rather than a detached process or overlay task, keeps plugin work tied to the app lifetime.
2. **Separate owner liveness from write authority.** Use the existing live-task lease pattern: renew a short shared owner witness only while the matching chrome task is live. Keep the six-minute batch progress deadline and existing scan and per-operation leases. Check the owner token, short witness, hard deadline and task state before dispatching, renewing or publishing. Resolve a dead task or expired witness to a non-running batch even if its finalizer never runs: preserve confirmed rows, mark never-submitted rows not updated, and preserve unknown for a possibly submitted write. Expiry never clears the `runPluginFixes` operation guard or a native execution reservation. A late reply cannot mutate replacement results or start more work. For legacy records lacking liveness evidence, keep the old conservative expiry unless loss of ownership is provable; do not infer a stopped write. Reuse the Settings feedback cadence for the final expiry redraw rather than adding a panel poller.
3. **Keep shared progress authoritative while views come and go.** Settings windows project the existing batch snapshot, including the captured active machine during preflight. Background discovery and Plugins reads must not replace the live batch's progress or accepted failure/unknown result with stale evidence. Reuse Herdr's corner-notification API, using existing Settings opening/close lifecycles to determine whether any Settings window is live. At most one sanitized error or warning per batch, no notice for a successful run. Retain the final result through reopen; a later authoritative check can reconcile it as before.
4. **Preserve native and detached owner boundaries.** Herdr and herdr-core already submit native `app.update` and `app.update_core` commands and render app-owned state. For herdr-custom, only the view-owned launch or confirmed retry handoff can be lost before the worker receives it; route that handoff and receipt through the same chrome owner. Keep its detached worker, durable state, locks, timeout and stopped-work recovery unchanged. Preserve exact opening identity for update-induced reloads, without restoring a section after navigation or reopening a dismissed overlay. Plugins Install/Fix shares the view-lifetime issue but depends on per-view session, machine, confirmation, grouped setup and rechecks, so changing it is not a small reuse of this handoff. Report it without editing its workflow.

## Risks / Trade-offs

- A native command may finish after the app exits or a lease expires. Display uncertainty promptly, but leave the independent write fence in place until the existing safe reconciliation rules allow another action.
- A suspended foreground loop delays timers. A resumed callback compares absolute deadlines and may not renew an already expired witness. Retire rather than resume an unwitnessed run.
- Chrome or Settings can be reconstructed across windows or mod reload. Shared tokens and results, not module-local flags, decide ownership; releasing one view does not release another's presence or a running batch.
- Custom deployment can replace the chrome itself. Its detached worker and durable readback remain authoritative in that case; this change adds no second launcher or lock.

## Validation

Use disposable isolated VM app instances with mocked hosts and fake machines/updaters. Hold the batch inventory/preflight read and reopen while a remote row is checking; hold the first write and the gap between targets; reopen during and after; assert one notice for failure while closed, none for success; drive two windows and a dropped task with a fake clock. Test app exit before and after dispatch, missed finalizers, a late reply, retained uncertainty, and the visible page's expiry redraw without interaction. Cover herdr-custom's launch before the receipt with the same isolation. Run only the targeted update fixtures; do not use installed or remote updaters.
