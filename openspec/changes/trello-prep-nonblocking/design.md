# Design

## Context

See `proposal.md` for motivation. `discovery.js` replaces every failed transport result with the same ownership/setup error. `registry.js` awaits this optional provider without a catch, and `profile-launches.js` catches the propagated error as a failed coordinator launch. Thus the launch worker is never invoked. The existing `trello-agent-launch` regression explicitly expects those rejections; this is a contract correction, not merely a message fix.

The coordinator confirmed that pc2, the execution machine in the screenshot, has no installed `.customizations/runtime/lib/private-actions/trello-transport.cjs`; its real probe reports INTERNAL. A read-only existence check independently confirmed the file is absent. Executing the absent path returns MODULE_NOT_FOUND with no JSON response. Feeding that actual process result through the real registry and mounted launch controller reproduced the exact screenshot toast, zero worker launches with Trello enabled and one mocked worker launch when disabled. The regression uses an absent disposable fixture path, never a live private store. Elevation was an earlier injected example, not the diagnosed cause.

PR #117 changes `trello-bootstrap.cjs`, remote transport safe messages, ACL behavior and the Settings setup explanation. This change deliberately avoids those implementations. The screenshot alone cannot distinguish elevation, runtime drift, connection failure or ownership conflict.

## Goals / Non-Goals

**Goals:** Isolate optional capability failure at both the preparation boundary and consumption of its launch payload. Preserve an ordinary launch or fully gated coordinator launch, literal argv, cwd, role labels and required role PATH. Successful Trello preparation must continue to work unchanged.

**Non-Goals:** No elevated-SSH eligibility changes, ACL relaxation, credential import, automatic Install/Update, persistent PATH edits, role fallback, native changes or claim that the launch environment is a same-user security sandbox.

## Decisions

1. **Keep required gates separate from best-effort preparation.** Catch each optional provider failure at `pluginPrepareProfile`, discard its contribution and continue other providers. Settings-generation changes retire optional contributions rather than vetoing the job. Do not catch required role-gate, machine/space or account-isolation failures as optional. A catch around the entire launch was rejected because it would hide real launch failures and could weaken coordinator/account semantics.
2. **Fail closed on capability, not on session startup.** Keep Trello's existing transport and filesystem verification untouched. Only successful current results may contribute PATH/BASH_ENV. Reject malformed optional launch data without applying any of its environment; isolate this in the worker's preparation boundary if UI validation alone cannot guarantee it. Required role environment validation stays strict. Do not reuse prior launch preparation on a failed check.
3. **Keep feedback quiet and sanitized.** Prefer a fixed diagnostic or at most one neutral note per launch. Do not call the registry's generic error notifier for optional preparation, expose raw transport errors, or issue a second launch-failure toast. Preserve an allowlisted refusal category for diagnosis rather than inventing a skill ownership cause. No new settings controls or retry loop.
4. **Retain ownership and access authority.** Existing safe note cleanup stays attempted, but an unreachable or conflicting target cannot make launch contingent on successful cleanup. Never overwrite foreign/modified skills or claim that stale on-disk notes were removed. CLI host activation, ACLs, allowlist and write gates still enforce each call. Omitting a launch contribution does not revoke independently pre-existing same-user access; this is not a security sandbox.
5. **Do not duplicate #117.** The confirmed missing execution-machine runtime is independent of elevated SSH eligibility. Fix the launch veto, not the installation automatically: existing explicit Trello runtime Install/Update remains the recovery path for access. Leave #117's bootstrap, ACL and Settings setup implementations untouched. Fixture regressions never read live credentials or contact real peers.

## Risks / Trade-offs

- [Stale owned announcements can remain after refused cleanup] → Report no successful cleanup; preserve strict ownership checks and current CLI authorization, with recovery through existing explicit setup/reconciliation.
- [Missing execution-machine runtime and other preparation failures used to share an ownership error] → Keep fixed safe diagnostic categories without exposing stderr or inferring an ownership problem. Missing/unreadable transport output is unavailable preparation, not permission to provision or grant access.
- [Dropping optional data could drop a coordinator PATH prefix] → Keep role preparation independent and assert required labels/env/cwd remain intact in controller and worker fixtures.
- [Trello preparation can consume its existing bounded transport wait] → Preserve finite deadlines; no indefinite retry or new startup polling. This change removes failure vetoes, not all preparation latency.
- [Parallel #117 documentation/spec finalization] → Limit docs to agent discovery and spec changes to startup/announcement requirements; avoid its identity/setup requirements and bootstrap tests.

## Migration Plan

No data migration. Ship normal customization sources through the existing project publication path; new launches use best-effort preparation. Existing sessions are untouched. Rollback restores the prior launch behavior without credential or policy changes.

## Diagnosis resolution

The confirmed runtime omission needs explicit installation only if Trello access is desired. An otherwise valid launch no longer depends on that installation. No remaining machine-specific diagnosis question changes this implementation.
