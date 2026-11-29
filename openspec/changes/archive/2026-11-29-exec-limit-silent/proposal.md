# Proposal

## Why

Independent app exec budgets can exceed Core's sixteen slots during busy coordinator sessions and expose raw capacity errors. Native exec completion cannot always be observed after owner cancellation, so a practical app-level guard must bound ordinary demand without claiming native cancellation guarantees.

## What Changes

- Put every app exec behind one shared eight-reservation admission guard, using the truly cross-mod public shared model rather than per-mod sessionStorage or module-local counters.
- Queue and coalesce equivalent read requests, discard superseded queued reads, and give every dispatch a finite native timeout and timeout-plus-margin reservation lease.
- Release reservations on settlement or lease expiry. Native work may rarely outlive its lease; eight slots of headroom mitigate this risk but do not prove a hard native concurrency limit.
- Retry read capacity refusals silently with capped backoff and retained content. Explicit actions never automatically replay and receive a short plain message instead of raw host text.
- Add targeted cross-copy, lifecycle, refusal and consumer regressions; retain PR #119's quiet collapsed groups.
- Keep the native lifecycle audit and record cancellation plus completion acknowledgement as an upstream follow-up, not a prerequisite.

## Capabilities

### New Capabilities

- `host-execution`: Shared best-effort execution admission, read lifecycle and quiet capacity recovery.

### Modified Capabilities

None. Existing feature authorization, disclosure and unknown-write handling remain effective.

## Impact

The host facade, shared admission helper, build/temporary-mod packaging, exec-producing lifecycle adapters, focused regression tests and architecture/testing documentation. No native rebuild, cap increase, live deployment, process restart or persistent command replay queue.
