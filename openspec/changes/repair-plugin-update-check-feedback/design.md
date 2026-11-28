# Design

## Context

See proposal.md for motivation. `src/shared/plugins-updates.js` discovers the Core machine inventory and calls update-enabled prerequisites through `plugins-operations.js`. Only Crew and Trello currently declare these providers. The aggregate is current only when all applicable results are known; one unknown provider causes the reported generic failure. Existing controller fixtures mock these results and therefore do not establish the real failure's cause.

`plugins-update-model.js` explicitly selects Checking. as description during a scan and hardcodes a versionless title. `plugins-update-row.js` already uses `update-check-feedback.js`, as do Custom and the native rows. The shared helper derives confirmation from request age and a 300 ms redraw cadence, so a fast completion or delayed timer can consume part of the visible confirmation. Native App and Core share one native check command and native checking state; they must keep that behavior.

Custom already obtains a deployment-verified installed revision through its snapshot/projection. The plugins row is an aggregate of bundled plugin declarations, not a separate versioned repository. Its title will therefore identify the verified installed customization bundle containing those declarations, not Crew's version or Trello's independent runtime version.

## Goals / Non-Goals

**Goals:** Repair the actual discovery failure, display truthful installed provenance, and make descriptions and explicit successful-check feedback consistent using the existing row/action architecture.

**Non-Goals:** Changing native binaries, updater schedules, notification predicates, source repositories, connected-machine update order, provisioning, enablement, credentials, uncertain-write handling, or deployment. No new daemon, timer loop or portable state.

## Decisions

### Reproduce the failure at the actual read boundary

Real read-only probes on pc2 reproduce Crew current alongside Trello error: Node exits 1 because its installed trello-transport.cjs is absent. The coordinator identifies pc2 as the screenshot desktop's remote execution machine and approves this as the working root cause; the desktop itself is not observed.

Keep the aggregate known flag strict, but separately record whether any provider was successfully checked, the completion time, and named unchecked provider/machine facts. Present verified current/available results with a quiet Could not check notice for the remainder. Only an inventory failure or no usable provider results yields the overall Check failed description. Do not suppress provider errors, infer their currency, discard confirmed pending facts, change install permissions, or skip further providers after one fails. Add a regression using the actual Node exit-1/missing-module probe response through the real Trello callback and controller. No install or update action is needed.

### Reuse installed provenance, not a second version source

Pass the existing verified installed revision projection to the plugins row and format it identically to Custom's seven-character suffix. If package mappings require a new dependency, update `customization.json` through the normal source mapping. Reuse invalidation rules; missing, changed or unverifiable evidence omits the suffix. Do not read checkout HEAD, use the fetched latest commit, guess a plugin-wide version, or expose paths in the title.

### Keep the last description stable while a scan runs

Separate completed description selection from check-button busy state. Retain the row's last settled description in view-local presentation state during discovery, including first-check Not checked., existing available status and prior failures. Aggregate runtime facts, check timestamps and pending-dot authority stay in the controller. Finish with the actual result: current with local checked-at time, concise Update available wording, or the existing short failure style. Batch update progress and named machine failures retain their existing semantics; they are not ordinary check spinners.

A render-local Checking sentence was rejected because it overwrites useful status and differs from the sibling rows. Reusing stale success as authoritative check evidence was rejected: retained text is presentation only, never action or notification authority.

### Share completion-based button feedback

Use the existing feedback helper and existing 300 ms cadence to track an explicit request through checking, successful current completion and a three-second confirmation interval. Capture completion once rather than repeatedly extending the request timestamp or expiring confirmation from click time. Bind confirmation to the current explicit request and settled result so old successes, failed/obsolete replies and background checks cannot arm it. A native check still affects both native rows together; Custom and Plugins keep independent channels. Check guards must reject duplicate retained callbacks while busy or confirming.

Use the same label and disabled treatment for all check slots. Avoid per-row timers or any render-time command. Update availability bypasses current confirmation and restores the proper Update action. Existing update/retry/recovery actions remain untouched.

## Risks / Trade-offs

- [Real failure depends on private host/provider state] → Keep captured diagnostics outside the checkout, sanitize regression payloads and distinguish observed reproduction from fixture-only evidence.
- [Shared native checked time can be old after a failed check] → Require completion evidence for the explicit request, not merely a truthy previous success timestamp.
- [Installed bundle revision is confused with tool versions] → Document the distinction and reuse only installed ownership provenance; retain each tool's own version in its existing Requirements UI.
- [Presentation retention hides changed authority] → Keep actions and dots driven by current controller facts, and cover pending availability, failure, expiry and stale callbacks independently.

## Migration Plan

No durable schema or preference migration is planned. Legacy snapshots lacking verified provenance remain versionless until normal installed evidence is available. Update README and relevant testing guidance alongside the outcome they describe. Run only focused row/controller/provider/Settings fixtures. Any disposable UI instance used after approval must use private task-folder output and be stopped before handoff; no live deployment or native process restart is part of this plan.
