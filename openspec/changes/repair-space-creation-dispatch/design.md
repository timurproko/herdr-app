# Design

## Context

See proposal.md for motivation. On unchanged head 80bfc3a, the sidebar handlers call `requestSpaceStart`, which stores jobs in `sessionStorage['custom.spaces.create']`. `Tabs.render` calls `startSpaceCreations`, reading that same key under a different mod policy. The release-source audit in `docs/EXECUTION-CAPACITY-AUDIT.md` establishes that App creates independent session storage policies per mod. Existing route tests mock the request function; adapter tests share one storage map across request and consumer, so neither detects this gap.

A read-only scratch reproduction runs the actual sidebar handlers, request/state modules and Tabs creation service with independent policy maps. All 16 combinations of local/pc2, header/row, zero/populated spaces and idle/16-busy exec fixtures accept the sidebar request but expose no jobs to Tabs, issue no native command and show no notification. Populated-row cases use the existing compact plus; expanded populated groups intentionally have a header plus rather than an empty row. Busy execution is not reached, so this does not prove a second scheduler failure or reproduce real host contention.

#123 introduced this transport. #124's admission does not run before the lost dispatch. The #121/#122 changed-file inventories do not alter this creation path. Silent Start close cannot explain this reproduction because no native space is created.

## Goals / Non-Goals

**Goals:** restore transient cross-mod delivery, visibly settle non-admitted/abandoned requests, and preserve the existing safe Start swap without introducing a durable mutation queue.

**Non-goals:** native mod-only creation, startup-profile bypass, general session-storage repairs elsewhere, scheduler redesign, sidebar layout changes, installed-app deployment or live-session experiments.

## Decisions

### 1. Use the existing native command channel, not shared payload storage

Send a bounded validated `space-start:` string command to `custom-tabs`, following `src/shared/tab-moves.js`. Ordinary `run` args do not reach `nextCommand`, so encode the captured machine/folder/origin/token/expiry in the command string. Route it in the existing `startRenameKeys` command pump; do not register a competing `nextCommand` reader. Start the owned task there, not by hoping another view renders after a global refresh. Tabs is mounted even with no space in Custom.

Keep any pending payload queue in Tabs' runtime/session policy only. Synchronously claim request tokens before awaiting, bound request count, and reject malformed/oversized/expired messages with a short failure for valid user requests. Preserve all existing callers through the shared request adapter and update packaging only where needed.

Rejected: simply moving the entire job array into `shared` would persist executable mutation intent, folders and origin payloads across restart. Running an independent adapter per caller would duplicate lifecycle ownership and alter more entry points.

### 2. Share only opaque acknowledgement and protection metadata

Publish a small expiring owner-ready record and per-request status/protection tokens via public shared state. Initialize the receiver with a fresh runtime generation held in its actual policy; persisted generations cannot claim or execute messages in a new runtime. Include that generation and a finite expiry in transient messages. Shared state contains no folder, argv, executable request or replay data.

Use the existing Tabs lifecycle task/tick for owner liveness, expiry cleanup and one-time reporting of abandoned requests. Do not add polling services. Refuse absent/stale owners explicitly; acknowledge receipt and settle each accepted token as success, failure or uncertain interruption. A replacement owner may diagnose abandoned metadata but never reconstruct or repeat its mutation. Coordinate mounted copies through synchronous token claims. Use the opaque initial-tab token for cross-mod `creatingSpace` suppression so lifecycle code cannot remove the Start tab during its guarded swap. Every protection expires without granting permission to repeat work.

### 3. Explain refusals and bound read preparation

Replace bare-false branches for unavailable machine, equivalent pending request and full queue with short reasons such as “This machine is not ready.” and “A space is already being opened.” Keep safe storage/transport failures explicit. Missing receiver and expired delivery must be explained, not saved for a later restart.

Classify fixed platform probes as reads through the existing exec facade with a captured live-request predicate. Admission waits and capacity retries consume the finite request lifetime; expiry retires demand and reports a short busy/timeout reason. Capacity/obsolete results must not select the POSIX fallback after an inconclusive Windows probe. Keep `space.new` and Start swap commands one-shot; never retry an uncertain submitted mutation. No changes to the shared admission policy are intended.

### 4. Preserve #123 safety and close semantics

Keep exact target capture, initial shell identity checks, Start acknowledgement before initial-tab close, fallback terminal retention, and navigation preservation. Start-only X behavior remains unchanged. Reuse the existing adapter fixtures for Windows/Linux/macOS and add separate-policy delivery tests rather than replacing safety tests with transport-only assertions.

## Risks / Trade-offs

- Native command delivery is asynchronous → receipt/progress acknowledgements and expiry produce feedback even for an interrupted owner; no automatic resend.
- Multiple views/windows can consume commands → receiver generation and synchronous token claim prevent duplicate creation; foreign or expired generations cannot execute old intent.
- Shared values are durable → only opaque expiring metadata crosses that boundary; current-runtime ownership, not persisted freshness alone, authorizes execution.
- Task cancellation can skip finally → existing lifecycle observation diagnoses expired requests and releases protection without replay.
- Native shell profiles can block/start agents → retain existing bounded swap failure behavior and original terminal; no profile bypass claim.
- Synthetic fixtures cannot observe the owner's desktop → report actual policy-isolation reproduction separately from busy-transport simulations and remaining native checks.

## Migration Plan

No durable request migration. Old per-mod creation queues are not imported or replayed; a deliberate new click uses the repaired channel. Build/package through normal project tooling after approval and publish via the draft PR path. Rollback is a source revert through that path, with no runtime state edits or agent restarts. This planning PR does not install or deploy anything.

## Focused Validation

Before production edits, promote the independent-policy reproduction into a failing project regression. Exercise actual local/remote expanded header plus, expanded empty row and compact creation plus; include empty whole window, target-zero with a remote coordinator/child fixture, populated targets and duplicate mounted consumers. Join real request, command routing, owner and guarded swap with independent policy stores and queued host acknowledgements. Add finite-capacity release, native pre-start refusal, permanent contention, unavailable machine/receiver, full queue, task replacement, restart and duplicate-command cases. Assert one creation or one short reason, no raw capacity text, no cross-machine fallback, no replay and no lifecycle silent-close removal. Run only the related transport, adapter, routes, close and exec regressions; no full local suite or native app launch.
