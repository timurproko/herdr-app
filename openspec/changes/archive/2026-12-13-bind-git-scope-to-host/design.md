# Design

## Context

See proposal.md for the narrowed scope. Crew's verified `pullContext` previously returned null when a bound coordinator had no child, remembered display or canonical task PR. That inventory-presence gate discarded an otherwise valid machine/owner/home identity and allowed ordinary folder Git. The new production-path two-host regression fails at that boundary on the original code.

The broader report of pc2's task list appearing in local Current scope remains unreproduced. It is not the proven cause of this defect and has been moved out of this change into `docs/GIT-SCOPE-FOLLOWUP.md` with the owner's explicit approval.

## Goals / Non-Goals

**Goals:**
- Retain a freshly verified coordinator's empty task scope through live and passive context queries.
- Reach existing Open/Closed empty-tab rendering without repository fallback or wrong-host reads.
- Cover this boundary with simultaneous local/pc2 native and transport fixtures.

**Non-Goals:**
- No new identity resolver, host-routing correction, native diagnostic logger or claim that the separate foreign-host task-list report is fixed.
- No Git panel decomposition, layout changes, new timers, cache redesign, preference migration or changed All scopes discovery policy.
- No relaxation of ownership verification, override of an explicit source hold, live deployment or native-window testing.

## Decisions

### Verification establishes scope; inventory does not

Remove only the child/display/task-PR presence gate after the existing verified-context lookup. Fresh machine, owner/home, native-membership and task-verification evidence still establishes authority. Returning the same context with empty links lets Git's existing aggregate render the standard empty message. Do not invent a placeholder repository, filter only painted rows, or perform a folder read to discover whether an empty coordinator might have other PRs.

### Preserve existing source and authority boundaries

Strict and passive batch queries share the same empty-context rule. Unknown or invalid ownership still grants no GitHub reads or worker actions. Ordinary worker/child spaces keep ordinary Git. The existing effective source, including explicit header holds, remains authoritative; this patch does not change location resolution or Current/All preference values.

### Exercise the existing stack with two hosts

`tests/git-panel-machine-scope.test.mjs` uses production location, registry, Crew status reader/binder, AgentLinks native frame capture, passive batch presentation and both Git scope controllers against fake host APIs. Local and pc2 identities deliberately share home strings and owner basenames. Coverage includes childless/empty and no-PR scout inventories, child selection, Open/Closed emptiness, Current/All transitions, held sources, pending verification, obsolete replies/actions, changed homes and explicitly mismatched status identities.

The existing `tests/fleet-git.test.mjs` no-fleet assertion now expects an authoritative empty coordinator scope. Other negative/unverified ownership cases remain intact. This is regression coverage of the proven boundary and compatibility, not a reconstruction of the unreproduced native leak.

### Avoid overlap with PR 192

Keep the runtime edit entirely in Crew `fleet.js`; no Git `main.js`, aggregate, location or extracted controller/view edits. The reviewed implementation remains unchanged while this plan is narrowed and the follow-up is documented.

## Risks / Trade-offs

- [Empty scope could be confused with unknown ownership] -> Keep all existing verification checks and cover cold pending and mismatched-owner refusals.
- [Host transitions or holds could substitute another source] -> Assert route, passive context, rendered rows, empty-state text and stale focus rejection in the simultaneous-host fixture.
- [The proven empty fix could be mistaken for resolution of the original cross-host report] -> Keep the distinct report and required native snapshot in a durable follow-up; make no broader fix claim.

## Migration Plan

No settings, task-file or runtime-state migration. Normal source publication installs the small provider correction; reverting it restores the prior behavior without changing Crew or user preferences. The independent cross-host investigation resumes separately when the owner supplies the documented snapshot.
