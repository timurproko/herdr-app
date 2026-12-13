# Design

## Context

See proposal.md for the report and scope. The existing identity path is:

1. `src/plugins/git/mod/location.js` resolves the effective sidebar source, preferring an explicit hold and otherwise the active native space/tab/pane.
2. `src/plugins/registry.js` asks providers for live pull contexts and separate display-only batch contexts.
3. `src/plugins/crew/fleet.js` reads per-machine status, qualifies terminal addresses, binds native membership, and builds `pullScope` from machine, home, owner, parent, owner tab and pane.
4. `src/plugins/git/mod/aggregate.js` and `coordinator-pages.js` consume those contexts. `main.js` supplies captured-frame presentation and controller integration.

These layers already carry machine-qualified identities. An exploratory fixture with simultaneous local and pc2 coordinators, equal home paths and terminal basenames, and local scout-only inventory passed repeated pc2/local navigation on the current source. That is a useful control, not a reproduction or evidence that the reported bug is fixed.

There is also an explicit empty-scope boundary in Crew's `pullContext`: a verified childless context without remembered display or canonical task PR returns null. Existing `fleet-git.test.mjs` expects ordinary folder mode when no fleet or historical PR remains. The clarified requirement instead keeps a genuinely verified coordinator's empty Current scope. This is a behavioral/spec decision beyond a proven one-line routing repair, so implementation is gated on this plan's approval.

## Goals / Non-Goals

**Goals:**
- Find the first divergence between the effective native source and the context/rows published for it, with a failing production-path regression before modifying runtime routing.
- Preserve the exact owner/home and host identity through live verification, passive captured-frame presentation, cache restore and asynchronous completion.
- Make verified-empty distinct from unknown verification, non-coordinator space and unavailable held source.

**Non-Goals:**
- No Git panel decomposition, layout changes, new timers, broad cache invalidation or new persistent identity store.
- No Crew task changes, native host patches, cross-machine inventory union, author filtering, preference migration or changed All scopes enrollment/repository discovery rules.
- No override of an explicit header hold and no native-window testing on this machine.

## Decisions

### Correct the first incorrect handoff, not every consumer

Extend a focused fixture to exercise production location, registry, Crew transport/verification, batch presentation and aggregate publication together. Include the same selected-source transitions with delayed status and PR completion. Check the source machine/space, bound owner/home, resulting links, actual read route and final rendered rows at each boundary. If the reported state still cannot be reproduced, obtain a sanitized native selection/status snapshot from the owner rather than invent a cause.

Once isolated, keep the correction at the responsible identity boundary and share its existing representation between strict and passive queries. Do not paper over the bug by filtering only painted rows: that would still permit wrong-host reads and stale action callbacks. Do not infer identity from display captions, local path equality, GitHub author or a global selected-machine preference.

### Authoritative emptiness is still a coordinator scope

A freshly witnessed status bound to the exact live selected coordinator can produce an empty task context even without eligible links. That context should reach Git's existing empty-tab rendering; no repository list fallback is permitted. Preserve existing fail-closed verification for unknown, replaced, offline and unbound identities. Update the old no-fleet fallback regression only for a positively verified coordinator; ordinary spaces must still use ordinary Git.

### Preserve source holds and All scopes

Use the existing effective-source selection, not raw current selection, while the header is pinned. An unavailable held source grants no fallback authority. The saved `tasks`/`all` values and All scopes' existing represented-repository policy remain unchanged. Other tasks' PRs in those represented repositories remain All-only; this fix does not add a cross-host inventory scan.

### Keep overlap with PR 192 minimal

At investigation time PR 192 contains planning artifacts for `modularize-git-panel`, not implementation files. It is expected to touch Git's controller and rendering modules. Prefer a provider/source-boundary correction and one focused regression fixture. Any unavoidable change to `main.js`, `aggregate.js`, `coordinator-pages.js` or `location.js` must be explicitly named in the handoff so the coordinator can order/rebase the work.

## Risks / Trade-offs

- [The reported leak is not reproduced by the control fixture] -> Do not claim a root cause or publish a speculative runtime guard; capture the missing native/transport condition in a failing targeted test first.
- [Empty coordinator behavior differs from an existing fallback assertion] -> Limit the change to freshly verified exact coordinator identity, and retain separate negative/unverified/ordinary-space cases.
- [Rejecting stale cross-host context could accidentally break a hold] -> Include held pc2 navigation to local and unpin regressions alongside unheld host switches.
- [A display-only context could accidentally become read authority] -> Assert zero cross-host reads/focus actions during pending and obsolete transitions, not only final row text.
- [Concurrent Git refactor conflicts] -> Avoid structural edits and report precise overlap rather than rebasing unrelated work into this branch.

## Migration Plan

No settings, task files or runtime-state migration. Ship a focused source/test change through normal project publication after approval. Reverting that implementation restores the previous behavior without modifying Crew or user preferences.
