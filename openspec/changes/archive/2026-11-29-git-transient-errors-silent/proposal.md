# Proposal

## Why

A transient GitHub GraphQL server failure reaches the Git sidebar verbatim as red repository text, including a timestamp and request ID. Shared execution admission from PR #124 handles Core capacity contention, but deliberately leaves other child-process failures untouched; Git's fallback error formatter still echoes raw stderr.

## What Changes

- Classify read failures once across Git/GitHub list, targeted PR, count, check, repository discovery and footer/association consumers, covering GraphQL server incidents, HTTP 5xx, primary/secondary/abuse rate limits, timeouts, DNS/connectivity failures and unexpected EOF.
- Extend existing Git quiet-read cooldown/retry helpers on top of unchanged shared execution admission; retain last-good rows, pin, counts, pagination and association during capped exponential backoff with jitter and server-directed delays.
- Keep cold unresolved groups in normal Loading. Permit one neutral "GitHub is not responding. Retrying." line only after five minutes of continuous server/network failure; quota waits alone never assert an outage.
- Show only actionable, plain read notices for missing CLI, sign-in and repository access/not-found conditions. Remove raw tool-output fallback and retain complete failure text only in the private debug log, never panel text, tooltips or toasts.
- Preserve PR #120's coherent navigation retention, read authority, fold/visibility gates and successful user-authored content. Add focused deterministic failure/recovery regressions and update the feature documentation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Extend quiet rate handling to transient remote and transport failures across all Git reads; define retry timing, sanitized notices, retained presentation and private debug evidence.

## Impact

Primary implementation boundary: `src/plugins/git/mod/pulls.js`, with narrow consumer error/notice adapters in `aggregate.js`, `agent-links.js`, `notices.js` and the existing repository/association controller paths. Keep `src/integration/herdr/exec-admission.js` unchanged and reuse its read contract. No row presentation changes, controller extraction, new admission queue, action replay, new daemon, credential change, live deployment or relay change. Coordinate controller wiring with git-controller-split; git-stage-button-width row work is out of scope.

Existing plugin-integrations scenarios currently require visible connectivity/timeout notices and raw-output-free diagnostics. The delta explicitly replaces the transient notice policy and distinguishes private debug error text from the still-sanitized shared diagnostic records. Rate retries keep the existing fifteen-minute floor while also honoring later reset/Retry-After deadlines.
