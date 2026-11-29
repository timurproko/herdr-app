# host-execution Specification

## Purpose

Reduce customization-owned execution contention and recover quietly without losing confirmed content, exposing raw native capacity errors or replaying uncertain actions.

## Requirements

### Requirement: Shared soft execution admission
Every app exec SHALL use one shared admission policy across independent mods and duplicate mounts. At most eight unexpired app reservations SHALL be admitted at once. Queued calls SHALL retain their captured machine and arguments and receive fair admission. This soft bound SHALL NOT be described as a hard limit on native processes.

#### Scenario: Many independent mods refresh
- **WHEN** Git, fleet, Files, Settings, Usage and other callers collectively request more than eight execs
- **THEN** all facade copies share eight active reservations and remaining current requests wait
- **AND** per-policy session stores or facade replacement cannot multiply that reservation budget

### Requirement: Finite execution leases
Every dispatch SHALL have a finite native timeout and a reservation lease of that timeout plus fifteen seconds. Settlement or lease expiry SHALL retire the reservation exactly once. Native work can outlive its lease; the eight-slot headroom SHALL be documented as mitigation rather than cancellation or completion proof.

#### Scenario: An owner disappears without cleanup
- **WHEN** cancellation or replacement prevents JavaScript finally from running
- **THEN** abandoned waiting demand expires and dispatched accounting recovers by its bounded lease
- **AND** no native cancellation, guaranteed completion or mutation retry is inferred from that expiry

#### Scenario: Old completion follows expiry
- **WHEN** an expired call eventually settles after a new reservation has been admitted
- **THEN** its cleanup cannot remove the new reservation or corrupt the shared count

### Requirement: Superseded read demand is retired
Obsolete queued reads SHALL stop before native dispatch. Equivalent current reads SHALL coalesce rather than accumulate repeated refreshes. Superseded replies SHALL NOT publish or start follow-ups. Explicit actions SHALL NOT be coalesced merely because their commands match.

#### Scenario: A queued panel refresh is superseded
- **WHEN** navigation, hide, disablement, close or a new generation invalidates its captured read context
- **THEN** the obsolete request is removed without dispatch and other current requests progress
- **AND** PR #119 collapsed-group read admission remains unchanged

### Requirement: Read capacity contention is silent
Positively identified pre-start exec-capacity refusals for read-type calls SHALL retry silently with exponential delays capped at two seconds while still current. Warm views SHALL retain last-good content; cold views SHALL retain ordinary pending feedback. No panel SHALL render raw exec-capacity text.

#### Scenario: Core slots are exhausted
- **WHEN** Core refuses a read because sixteen execs are already running
- **THEN** the read releases its unused reservation and retries after shared backoff without exposing the refusal
- **AND** Git rows, counts, pins and paging and other confirmed panel facts remain intact

#### Scenario: Capacity returns without another event
- **WHEN** the shared backoff expires and the read is still current
- **THEN** it rejoins admission automatically and publishes a successful replacement coherently

### Requirement: Explicit actions never replay automatically
An action or mutation SHALL dispatch at most once per explicit invocation. Any capacity refusal SHALL become a short plain busy message instead of raw host text. Submitted writes SHALL NOT be replayed after timeout, transport uncertainty, lease expiry or even a proven pre-start refusal.

#### Scenario: An explicit action encounters capacity pressure
- **WHEN** Core refuses an action or a capacity-like diagnostic is returned
- **THEN** the action is not automatically retried and the user receives a short plain message
- **AND** the message contains no raw herdr.exec or execs-are-running wording

#### Scenario: Child output resembles a capacity refusal
- **WHEN** child output quotes capacity wording or an action loses its acknowledgement
- **THEN** it does not authorize replay or get misrepresented as proven non-start
- **AND** genuine non-capacity failures and unknown outcomes retain their existing handling
