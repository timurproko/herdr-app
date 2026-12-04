# Design

## Context

See proposal.md for motivation. Read-only inspection found several independent refusals collapsed into `RUNTIME_CONFLICT` in `src/services/private-actions/trello-install.cjs`: output ACL preflight, existing runtime hashes, launcher planning and final transaction failures. `tools/trello-launchers.mjs` deliberately rejects personal/other-home launchers and bin relocation. `probe` compares payload contents rather than proving launcher ownership, so a runtime status alone cannot identify the failed guard. Trello actions and transport currently expose only the generic ownership-conflict sentence.

The shared requirement renderer in `src/features/settings/plugins-ui.js` appends an ellipsis to a busy action's label unless `busyLabel` is declared. Its status rail already calls the shared working-status component; the repair should compose that existing presentation, not introduce Trello-specific markup.

## Goals / Non-Goals

**Goals:** preserve the install transaction's hash, identity, ACL, lock and rollback boundaries while making supported installations succeed and genuine refusals understandable. Exercise production installer/transport composition under injected machine routing, not only synthetic status results.

**Non-Goals:** no force install, adoption by matching filename, automatic other-manager removal, ACL weakening, production deployment, credential access, new transport, native Herdr changes or changes to transient secret-form labels. Genuine conflicts remain refusals.

## Decisions

### 1. Reproduce the exact refusal before changing ownership logic

Use `tests/trello-runtime-install.test.mjs`, `trello-runtime-manifest.test.mjs` and `trello-core-lifecycle.test.mjs` seams with disposable homes/bins. Cover fresh install, repeated own install/update, full-deploy-owned runtime, missing/stale ownership metadata, modified runtime, same-name launcher belonging to another home/manager and busy bin. Record which production guard fails, preserving sentinel hashes and journals. Correct only a demonstrated false refusal against valid supported ownership; if the reported pattern is a genuine conflict, keep the refusal and fix its recovery guidance. Do not infer the real pc2 filesystem from the screenshot.

Alternative rejected: relaxing hash checks or auto-adopting a same-name executable. That would silently replace personal or other-install output.

### 2. Carry allowlisted installation reasons across existing transports

Preserve a bounded safe reason at the refusal source, project it through Core/bootstrap/transport allowlists and map it to fixed user-facing guidance in Trello actions. Distinguish runtime content conflict, other-home/personal launcher, changed bin, unsafe/unverifiable storage and active installer where the source proves the category. Keep unknown exceptions generic but actionable; never forward raw exception messages or paths. Keep existing unknown-outcome semantics after possible dispatch and require fresh status rather than replay. Update Trello documentation to explain supported recovery without broad deletion or credential-copy advice.

Alternative rejected: showing raw launcher/compiler/ACL errors. They may contain private paths or untrusted output and still fail to identify a safe next action.

### 3. Compose Install activity in one shared requirement helper

Centralize requirement action presentation in the existing renderer/helper layer. The Install action keeps its idle label while disabled; its active and settling phases display Installing using the same `workingStatus`/status-rail composition as Checking. Inventory all declaration consumers and cover a synthetic non-Trello plugin so parity cannot depend on Trello's ID. Preserve declared behavior of non-install actions and forms such as Saving. Existing generation, selected-machine, enablement and single-flight guards remain authoritative.

Alternative rejected: adding only Trello `busyLabel`/`statusLabel` overrides. Other plugin Install rows would retain inconsistent feedback.

### 4. Install-only bounded execution and guarded interruption recovery

Approved revision: native fresh installation still exceeded the existing 55-second Core worker window after the DOS 8.3 compiler fix. Measure a real, uncached fresh install on this computer and record elapsed time; select the install execution limit with explicit headroom from that measurement. Carry that bound through the UI bridge, Core/SSH transport and fixed workers only for the exact public runtime.install action. The real uncached direct installer measured 57.011 seconds on this computer (the earlier version without recovery metadata measured 44.543 seconds). The final disposable native selected-Core worker, with real output ACLs and a fixture-only 2.5-second observation delay, took 117.145 seconds. Select a 180-second soft install allowance: 62.855 seconds of headroom over the slower observed path, about 54 percent. Reserve 120 seconds for cleanup, 310 seconds for Core/SSH delivery and 330 seconds for the operation-bound handoff. Probe and credential actions retain their current 55-second worker / 60-second handoff limits. The longer handoff must refuse credential payloads or any other operation, not let a caller purchase extra secret-processing time.

Use a soft install deadline followed by a separately bounded rollback/grace interval before hard worker/transport expiry. Keep Installing across dispatch, cleanup and settling. A known timeout gets fixed plain guidance to check the captured machine and explicitly retry; lost acknowledgement stays an unknown outcome, never an automatic replay.

Publish a protected, home/bin-bound pending transaction record before runtime writes. Bind it to the existing public rollback journal, its digest, the executing PID and the exact lock identity. After interruption, a later explicit Install may recover only that validated transaction, only when its writer is positively dead, and only while every runtime/launcher target still matches its recorded before/after hashes. A live or unprovable writer, an unrelated/changed lock, links, unsafe ACLs or later edits remain refusals. Recovery restores owned before-images under the normal launcher lock and then starts a fresh explicit transaction; it never adopts unknown output or deletes an unknown lock. Completed installs/rollbacks retire their own pending record.

The native fixture's failed 55-second attempts are evidence of an additional local timing defect, not proof of pc2's exact cause. Do not claim to know which original guard pc2 hit without destination evidence; the real peer remains out of scope. Preserve and report the before-image generic ownership message, the reproduced local deadline and the new distinguishing diagnostics.

### 5. Targeted proof uses existing CI entries and disposable native fixture

Use `scripts/test-ci.mjs --list --windows` to select affected entries and preserve their VM flags, source/packaged execution and 180-second per-entry budget. Expected entries include installer/manifest, Trello Core transport/identity/lifecycle, Trello Settings, shared prerequisite UI and plugin UI contract. Include output ACL/chain and deployment/launcher entries when their implementation is touched; run only affected entries, never the full suite.

Extend the existing opt-in `tests/features/trello-settings-native.mjs` fixture to capture before, in-flight disabled Install plus blue Installing, successful runtime recheck and an actionable genuine conflict. Use fake remote inventory and a second disposable home with production Core worker/installer composition; real pc2 and personal homes are forbidden. Evidence and reports go to `C:/Users/tprokopiev/.crew/tasks/trello-install-fix`; workflow scratch stays in ignored `.artifacts/`. State explicitly that injected remote routing is not live pc2 acceptance. Stop every fixture-owned app, Core and server in teardown and verify its cleanup receipt before reporting.

## Risks / Trade-offs

- Broad current catches obscure the actual source: add failing isolated cases before choosing the narrow fix, and report any pattern that cannot be reproduced honestly.
- Existing other-manager launchers cannot safely be taken over: plain recovery guidance is a valid result, not a bypass.
- Windows ACL subprocesses are expensive: keep CI entries separate and retain real security checks; native fixtures' existing seams do not replace ACL acceptance.
- Bootstrap command budgets may be tight: retain fixed small reason values and rerun affected bootstrap/transport budget checks if their payload changes.
- Shared presentation could affect non-install actions: regression-test Update, Checking, forms and settling/cancellation without changing their authority.

## Migration Plan

Existing completed ownership schemas stay supported. New protected pending transaction records are recovery metadata for explicit installs, not private account data or a background replay queue. Build and publish the existing packaged runtime through the project publication path after approval; validate supported old ownership records and full manifest coexistence. Rollback uses existing owned-byte checks and journals, never private-store replacement. The task ends with a draft implementation PR, no ready transition or merge by the agent.
