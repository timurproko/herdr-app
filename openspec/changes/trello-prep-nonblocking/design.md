# Design

## Context

See `proposal.md` for motivation. `discovery.js` replaces every failed transport result with the same ownership/setup error. `registry.js` awaits this optional provider without a catch, and `profile-launches.js` catches the propagated error as a failed coordinator launch. Thus the launch worker is never invoked. The existing `trello-agent-launch` regression explicitly expects those rejections; this is a contract correction, not merely a message fix.

Fault injection against the real registry and mounted launch controller reproduced the screenshot's exact title/body: enabled Trello plus `MACHINE_ELEVATED` produced phase `failed` with zero worker launches; disabled Trello produced phase `done` with one worker launch. The elevation category was generated through the real Windows bootstrap check with an injected exit 31. No real pc2 inspection or remote cause confirmation has occurred. Other refused remote categories take the identical blocking path.

PR #117 changes `trello-bootstrap.cjs`, remote transport safe messages, ACL behavior and the Settings setup explanation. This change deliberately avoids those implementations. The screenshot alone cannot distinguish elevation, runtime drift, connection failure or ownership conflict.

## Goals / Non-Goals

**Goals:** Isolate optional capability failure at both the preparation boundary and consumption of its launch payload. Preserve an ordinary launch or fully gated coordinator launch, literal argv, cwd, role labels and required role PATH. Successful Trello preparation must continue to work unchanged.

**Non-Goals:** No elevated-SSH eligibility changes, ACL relaxation, credential import, automatic Install/Update, persistent PATH edits, role fallback, native changes or claim that the launch environment is a same-user security sandbox.

## Decisions

1. **Keep required gates separate from best-effort preparation.** Catch each optional provider failure at `pluginPrepareProfile`, discard its contribution and continue other providers. Settings-generation changes retire optional contributions rather than vetoing the job. Do not catch required role-gate, machine/space or account-isolation failures as optional. A catch around the entire launch was rejected because it would hide real launch failures and could weaken coordinator/account semantics.
2. **Fail closed on capability, not on session startup.** Keep Trello's existing transport and filesystem verification untouched. Only successful current results may contribute PATH/BASH_ENV. Reject malformed optional launch data without applying any of its environment; isolate this in the worker's preparation boundary if UI validation alone cannot guarantee it. Required role environment validation stays strict. Do not reuse prior launch preparation on a failed check.
3. **Keep feedback quiet and sanitized.** Prefer a fixed diagnostic or at most one neutral note per launch. Do not call the registry's generic error notifier for optional preparation, expose raw transport errors, or issue a second launch-failure toast. Preserve an allowlisted refusal category for diagnosis rather than inventing a skill ownership cause. No new settings controls or retry loop.
4. **Retain ownership and access authority.** Existing safe note cleanup stays attempted, but an unreachable or conflicting target cannot make launch contingent on successful cleanup. Never overwrite foreign/modified skills or claim that stale on-disk notes were removed. CLI host activation, ACLs, allowlist and write gates still enforce each call. Omitting a launch contribution does not revoke independently pre-existing same-user access; this is not a security sandbox.
5. **Do not duplicate #117.** During implementation, seek only a sanitized read-only execution-machine refusal category where authorized. If the reported pc2 failure is same-user elevated SSH, record #117 as its underlying remedy. Otherwise fix only a demonstrated launch-preparation defect that fits these boundaries; broader setup repairs require a separate scope decision. Fixture regressions never read live credentials or contact real peers.

## Risks / Trade-offs

- [Stale owned announcements can remain after refused cleanup] → Report no successful cleanup; preserve strict ownership checks and current CLI authorization, with recovery through existing explicit setup/reconciliation.
- [All preparation failures currently share one generic error] → Use fixed safe categories and injected failures; actual pc2 root cause remains unconfirmed until a sanitized machine-specific diagnosis is available.
- [Dropping optional data could drop a coordinator PATH prefix] → Keep role preparation independent and assert required labels/env/cwd remain intact in controller and worker fixtures.
- [Trello preparation can consume its existing bounded transport wait] → Preserve finite deadlines; no indefinite retry or new startup polling. This change removes failure vetoes, not all preparation latency.
- [Parallel #117 documentation/spec finalization] → Limit docs to agent discovery and spec changes to startup/announcement requirements; avoid its identity/setup requirements and bootstrap tests.

## Migration Plan

No data migration. Ship normal customization sources through the existing project publication path; new launches use best-effort preparation. Existing sessions are untouched. Rollback restores the prior launch behavior without credential or policy changes.

## Open Questions

- Which safe refusal category did the original pc2 execution produce? The generic toast loses that information. This affects diagnosis attribution, not the requirement that every optional preparation refusal must permit a valid launch.
