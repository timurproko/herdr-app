# Native exec capacity and lifecycle audit

Status: investigation for `exec-limit-silent`; the shared scheduler is **not implemented**.
The proposed eight-slot scheduler needs a safe native-completion witness before it can
recover reservations abandoned by an unloaded mod. An arbitrary lease cannot supply one.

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
Session storage is shared by copies of an application policy on the foreground thread.
Synchronous no-await ledger claims can coordinate those copies, but storage alone cannot
observe completion of a native thread whose promise was abandoned.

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

The current public API therefore does not justify the approved design's automatic
native-completion-bound reclamation for every existing exec call. Do not implement a
shorter lease and describe it as cancellation or exact native concurrency accounting.

## Decision needed before implementation resumes

Revise the design to supply independent completion/containment evidence, for example an
app-owned execution transport that bounds output draining and retains process-tree
ownership through cancellation. It must cover bootstrap/probe calls too, must not assume
Node exists before checking it, and must preserve uncertain-write semantics. Its own
native invocation and replacement lifecycle must also be accounted for; moving the
same timeout assumption into a worker is not sufficient.

Alternatively, a supported host API could expose cancellation with completion
acknowledgement or an independently queryable execution identity. That would require a
separately authorized upstream/native change, not a customization-side patch.

This finding does not justify weakening the silent-capacity requirement: once execution
ownership is settled, confirmed pre-start refusals can be queued and retried centrally
without reaching panel presentation. Raw child output, timeouts and uncertain submitted
writes must still never grant automatic replay permission.
