# Spec Delta

## Purpose

Keep customization-owned native execution bounded and recover quietly from temporary Core capacity contention without losing confirmed content or replaying uncertain actions.

## ADDED Requirements

### Requirement: Shared bounded native execution
Every app call to `herdr.exec` SHALL use one shared admission policy across packaged mods and duplicate mounts. At most eight app-owned native execs SHALL be admitted concurrently. Waiting work SHALL retain its captured machine and arguments and receive fair admission without acquiring a native slot before dispatch.

#### Scenario: Several features refresh together
- **WHEN** Git, fleet, Files, Settings, Usage and other app callers collectively request more than eight native execs
- **THEN** no more than eight app-owned execs are active across their separate mod instances
- **AND** remaining current requests wait without reporting capacity errors or being rerouted to the current selection

#### Scenario: A sandbox or mount is replaced
- **WHEN** another copy loads while previously admitted native execs can still be running
- **THEN** replacement copies respect the same outstanding execution accounting rather than each admitting eight more calls

### Requirement: Superseded refresh demand is retired
Obsolete queued refreshes SHALL stop before native dispatch. Equivalent current read demand SHALL coalesce with at most one pending catch-up rather than accumulating repeated refreshes. Superseded replies SHALL NOT publish or start follow-up work. Explicit actions SHALL NOT be coalesced merely because their commands match.

#### Scenario: Context changes while a read waits
- **WHEN** a queued refresh loses its captured context through navigation, hide, disablement, close or a newer refresh generation
- **THEN** it is removed without invoking the native command
- **AND** current work for other contexts continues to progress

#### Scenario: Repeated refresh events during an active read
- **WHEN** multiple lifecycle, manual or webhook triggers request equivalent read work
- **THEN** one current read and at most one catch-up represent that demand
- **AND** collapsed Git groups retain PR #119's no-new-group-read behavior

### Requirement: Execution accounting survives timeout and owner abort
Every dispatched exec SHALL have a finite native execution timeout. Its admission SHALL be released exactly once after completion or proven timeout/cancellation. Abandoning a JavaScript owner SHALL NOT release a slot while its native exec can still run. Abandoned waits and completed execs SHALL NOT permanently block subsequent work when JavaScript cleanup is skipped.

#### Scenario: A command completes, rejects or times out
- **WHEN** an admitted command succeeds, fails to start, rejects or reaches its native timeout
- **THEN** its accounting is retired exactly once at the safe completion boundary
- **AND** subsequent current requests can use the freed admission

#### Scenario: Native Task abort skips finally
- **WHEN** a view Task ends without settling its JavaScript promise or running cleanup
- **THEN** queued requests from that owner cannot start and its already-dispatched exec remains counted until its safe native completion bound
- **AND** later owners recover admission without counting the unfinished native exec as stopped merely because its view ended

### Requirement: Capacity contention is silent and retryable
Proven pre-start Core exec-capacity refusals SHALL be handled in the shared execution boundary with exponential retry delays capped at two seconds. Such contention SHALL NOT reach user-visible error text, badges or notices. Current views SHALL retain same-context last-good content or ordinary cold pending feedback until a current read settles.

#### Scenario: Other Core clients consume the available slots
- **WHEN** Core refuses an app exec before process start because sixteen execs are already running
- **THEN** the request releases its unused admission and retries silently after backoff while still current
- **AND** Git retains rows, counts, pin and pagination, and other consumers retain their confirmed content

#### Scenario: Capacity becomes available without another user event
- **WHEN** the backoff expires and the request remains current
- **THEN** it rejoins fair admission automatically and a successful response replaces content coherently

### Requirement: Quiet recovery preserves error and mutation safety
Only positively identified pre-start capacity refusal SHALL authorize capacity retry. Child output containing similar words, permission failures, transport uncertainty and command timeouts SHALL NOT authorize replay of a submitted mutation. Genuine non-capacity errors SHALL retain their actionable handling and captured authorization checks.

#### Scenario: Lookalike output or uncertain action result
- **WHEN** a child prints capacity-like text or a submitted action loses its acknowledgement or times out
- **THEN** the action is not automatically replayed or misclassified as a safe pre-start refusal
- **AND** existing failure or unknown-outcome feedback remains available

#### Scenario: A mutation is positively refused before start
- **WHEN** the native boundary proves that Core refused an explicit action before process creation
- **THEN** only the still-authorized captured action can rejoin admission after backoff
- **AND** superseded or cancelled authorization cannot dispatch it later
