# Proposal

## Why

An optional Trello preparation refusal currently aborts otherwise valid agent and Crew coordinator launches, reproducing the reported Claude Code Start Crew error. Preparation must remain fail-closed for Trello while becoming best-effort for starting the agent.

## What Changes

- Separate optional profile preparation failures from required coordinator role gates and machine/space validation.
- Discard failed, malformed or obsolete optional preparation instead of applying its environment or aborting launch; allow at most one quiet sanitized note per launch.
- Preserve all Trello identity, ownership, runtime, activation, ACL and private authorization checks; failed verification grants no Trello capability.
- Cover ordinary/coordinator launches and remote refusal categories with injected regressions, and document degraded startup.
- Establish the remote refusal category without assuming the generic toast identifies an ownership problem. Keep same-user elevated SSH identity/ACL changes in PR #117, not this change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: Successful preparation advertises Trello; unavailable optional preparation does not prevent startup or claim Trello readiness.

## Impact

Primary boundaries are `src/plugins/registry.js`, `src/plugins/trello/discovery.js`, `src/features/tabs/profile-launches.js` and, if necessary for malformed optional payload isolation, `src/services/terminals/profile-launch.cjs`. Tests target these paths with fake machines/stores and injected transport only. Documentation changes stay in the agent-discovery section of `docs/TRELLO.md`, separate from PR #117's SSH setup scope. No dependencies, credential migration, provisioning, native patches or live agent launches are introduced.
