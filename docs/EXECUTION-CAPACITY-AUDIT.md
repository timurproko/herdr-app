# Native exec capacity and lifecycle audit

Status: the `exec-limit-silent` guard uses an explicitly **best-effort** eight-reservation
budget. Reservations expire at the finite native timeout plus fifteen seconds when a
caller cannot report completion. Native work may rarely outlive its lease; eight slots
of headroom mitigate this risk, not prove native completion or a hard concurrency bound.

## Confirmed app-side amplification

`src/integration/herdr/host.js` directly forwards exec. Settings' two-group/four-command
admission in `src/shared/settings-requests.js` does not include Git, Files, fleet, Usage,
profile discovery or other mods. Independent limits can therefore exceed Core's sixteen
slots. Build injects a separate facade into each mod; a module-local semaphore would
multiply, not compose, those budgets.

Git's `retireObsolete()` in `src/plugins/git/mod/pulls.js` retires JavaScript readers.
It does not cancel the already-started native exec. A replacement read can overlap that
native work. This is a concrete amplification mechanism, not evidence that a particular
historical incident leaked processes permanently.

## Reviewed native behavior

The following references are read-only release-source evidence, not proposed native edits.

### App v0.1.18

Source: [src/mods.rs](https://github.com/herdrdev/herdr-app/blob/v0.1.18/src/mods.rs),
`run_blocking`, `run_remote_with_limit`, `exec_future`.

- `exec_future` starts a detached Rust thread and receives its result through a channel.
  Cancelling the script task does not stop that thread or establish process completion.
- Local `run_blocking` starts independent stdout/stderr drain threads. Its timeout is
  checked while the direct child remains running. After observing child exit, it joins
  both drain threads without a deadline. A descendant retaining a pipe can keep that
  exec unresolved beyond its requested timeout.
- The local timeout path kills and waits for the direct child, not a documented
  cancellation handle available to the customization. The public SDK offers no such
  handle.
- Remote execution starts `hc exec --json --on MACHINE --timeout SECONDS`. The local
  wrapper allows five more seconds. A wrapper deadline is not acknowledgement that
  remote Core has completed its process-tree cleanup.

Source: [scheduler.rs](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-kit/crates/shell/src/engine/quickjs/scheduler.rs),
ownership/cancellation contract and `cancel_application_generation`.
Cancelled promises are deliberately never settled. Cleanup must not rely exclusively
on a JavaScript `finally` or a late promise callback after mod replacement.

Source: [policy.rs](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-kit/crates/shell/src/policy.rs),
`Policy.session`, and [storage.rs](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-kit/crates/shell/src/storage.rs).
Session storage is shared only by copies of the same application policy. App's
`mod_policy` creates a fresh policy for each mod, so sessionStorage is not a cross-mod
semaphore. The guard instead uses public `shared`/`setShared`, backed by the single App
model on its foreground thread. Synchronous no-await claims coordinate all mod copies;
the ledger stores only opaque expiring scheduling metadata, never commands or secrets.

### Core v0.1.22

Source: [exec.rs](https://github.com/herdrdev/herdr-core/blob/v0.1.22/crates/herdr-core/src/exec.rs),
`Slot::take`, `Tree::ender`, `Tree::end`, `Tree::drop`.

- `MAX_RUNNING` is sixteen and capacity refusal happens before process creation.
- The slot remains owned through process-group termination and scope sweeping.
  `Tree::ender` drops the slot only after cleanup, not when the timeout first fires.
- Successful RPC completion follows cleanup. An abandoned wrapper/view is not that
  completion witness. A fixed script deadline is not equivalent to a Core slot release.

## Why the proposed timeout lease is insufficient

An eight-slot ledger can safely retain all dispatched reservations until completion.
It cannot also guarantee eventual recovery after skipped cleanup merely by expiring
those reservations after `timeout + margin`: native execution may still be unresolved.
Conversely, never reclaiming abandoned reservations can permanently block every later
request. A fake clock test assuming native completion at its configured timeout would
assume away, rather than cover, this failure mode.

The current public API does not justify the original hard-bound design's automatic
native-completion-bound reclamation for every existing exec call. The revised guard
uses bounded soft leases openly; it does not describe them as cancellation or exact
native concurrency accounting.

## Accepted mitigation and upstream follow-up

The person authorized a practical app-level mitigation rather than waiting for native
completion proof: eight shared soft reservations, timeout-plus-fifteen-second leases,
queued/coalesced current reads, silent capped capacity backoff and no automatic action
replay. The rare native-overrun risk above is accepted explicitly. Lease expiry releases
app accounting only; it is not native cancellation or permission to repeat a mutation.

An upstream request for supported cancellation with completion acknowledgement or an
independently queryable execution identity remains a follow-up, not a prerequisite.
It would allow stronger accounting without assuming completion at a fixed deadline.
This task does not authorize editing native sources or binaries.

Confirmed pre-start read refusals are queued and retried centrally without reaching
panel presentation. Actions always require deliberate user retry, even for a proven
pre-start refusal. Raw child output, timeouts and uncertain submitted writes never
grant automatic replay permission.
