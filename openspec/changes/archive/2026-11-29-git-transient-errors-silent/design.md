# Design

## Context

See proposal.md for motivation and specs/plugin-integrations/spec.md for the behavioral contract. The screenshot shows a warm coordinator repository with healthy rows followed by a red raw gh message.

Observed path in the current checkout:

1. `repositoryRead()` runs gh through `GitReads.read()` and the shared host exec admission. `GitReads.read()` intercepts rate refusal only, not the server incident string.
2. `readTargetPulls()` calls `successful()`, which throws an Error carrying `result.stderr` and the original execution facts. Scoped GraphQL alias errors can also become per-PR `{code:1,stderr}` results.
3. `AggregatePulls.pump()` sends non-quiet errors through `repositoryFailure()` / `pullFailure()` and stores the result in `entry.error`.
4. `pullFailure()`'s final `read` fallback takes `detail.split('\n')[0].slice(0,240)`. The screenshot string has neither an HTTP status nor the `GraphQL:` prefix, so it falls through verbatim.
5. `AggregatePulls.readNotice()` selects `error.message`; `main.js`'s task repository notice renderer passes it to `bodyMessage(...,{error:true})`.

PR #124 (`36f27664b85610d28500b4ad06b6d650b5097b46`) sanitizes only capacity diagnostics in `exec-admission.js`: native pre-start refusals and quoted/encoded forms of "execs are running already". It intentionally preserves genuine child errors and successful data. It is not a GitHub stderr sanitization boundary. PR #120 (`8d17794096b4b3d3203a817eb77cdfcc51ddf98a`) retains coherent list/pin presentation during navigation and failed reads; extend that policy, not its animation or renderer.

Existing `GitReads` has coalescing, repository tails, route cooldown, diagnostics and manual bypass; `quietRead()` / `retryRead()` already provide one bounded owner wake. Counts, safety, ordinary and coordinator reads consume these helpers. Discovery and footer adapters still have catch-to-null paths which can convert uncertainty into absent association and need narrow fixes. `pullRetryAfter()` parses Retry-After, but no shared quota-reset parser exists.

## Goals / Non-Goals

**Goals:** One normalized decision for returned execution failures, thrown errors, HTTP/GraphQL envelopes and scoped alias errors; state retention and wake scheduling follow that decision consistently. Classification and notice text are independently testable with fake clocks and deterministic jitter.

**Non-Goals:** No new admission queue, native capacity limit, controller split, row layout change, action replay, account switching, enrollment changes, relay rollout or deployment. Do not rewrite successful user content or classify incidental error words in successful data. Fleet discovery's own verification ownership remains unchanged.

## Decisions

### Extend the Git read boundary, not the host sanitizer

Own the common failure policy in `pulls.js` (or one narrowly packaged helper exported through it if file size warrants it). Preserve structured execution facts and parse HTTP status/headers and GraphQL error messages before formatting. Handle both rejected executions and nonzero results; handle scoped alias failures through the same classifier before any negative caching or notice construction. Reuse the policy for local Git/footer reads where transport timeout/reset is possible, without claiming those failures prove a GitHub outage.

Precedence distinguishes explicit missing executable and real auth/access from quota evidence and transient server/transport failures. A 403 alone is not a rate limit; secondary/abuse text or rate headers provide evidence. Remote errors must win over quoted missing-resource fragments. Genuine exact task-PR absence retains its current silent absence cache. Unknown/malformed/internal failures remain diagnostically distinct, never become raw panel text or fabricated auth/not-found/transient facts.

Rejected alternative: broad sanitation/retry in `exec-admission.js`. It cannot safely infer GitHub semantics and would affect unrelated tools or replay actions. Its eight-slot scheduler and capacity refusal recovery stay unchanged.

### Extend existing cooldown and one-shot wake state

Use existing `GitReads` admission/coalescing and `retryRead()` owner wake rather than an independent poller. Track bounded runtime failure episodes by machine, credential route, canonical repository (or captured folder before identity) and logical read family. Repository/route quota cooldown remains shared; transient read episodes must not be cleared by unrelated successful requests. Preserve the single-manual-bypass rule for rate cooldowns.

Proposed transient schedule: base 2 seconds, doubling on consecutive failed completions to a 60-second client cap; sample equal jitter in [half-delay, delay], with injected clock/random for tests. Effective automatic deadline is no earlier than Retry-After or X-RateLimit-Reset/GraphQL resetAt. Rate failures retain the existing 15-minute floor, using the later server deadline. Shared cooldown prevents independent subscriptions retrying in lockstep. Successful applicable reads reset the episode; obsolete reads do not count as success or prolong failures. Do not hold exec reservations during backoff.

Consumers mark demand unresolved/dirty and use the existing wake/lifecycle; no immediate recursive retry, no per-PR timer fan-out. Wake callbacks re-evaluate current selection, shown/enabled state, machine readiness, disclosure and captured generations. Selected-pin reads retain their independent collapsed-group exception; group siblings stay quiet. Safety's current scheduler consumes the same deadline instead of creating a second recovery cadence. Narrow notice/enrollment adapters retain confirmed setup rather than publishing missing on a transient read; they do not create a new enrollment queue.

### Retain presentation and uncertainty across every adapter

The boundary throws structured quiet errors with category and retryAt. Ordinary page, target, counts, checks, discovery and association consumers propagate those rather than converting them to plain Error strings, null PRs or negative repository evidence. `AggregatePulls` preserves entries/publication/totals; cold unknowns stay unresolved. Ordinary navigation keeps #120's retained list/pin until destination association resolves. Current authoritative absence and identity changes still invalidate incompatible facts. No retained snapshot grants fresh read/focus authority.

Only failure/notice adapter glue may change in `main.js`; coordinate with git-controller-split so the logic can move unchanged into its new controllers. No PR row builder, stage width, label, measurement, animation or scroll changes; git-stage-button-width is independent.

### Whitelist notice wording; log failed error text privately

Remove the fallback that displays the first line of stderr. Immediate read notices are fixed short sign-in, CLI missing and repository access/not-found wording with existing validated identity context. Unknown failures remain debug evidence, not raw text or guessed actionable conditions. Genuine render/watchdog diagnostics remain intact and are outside read-error suppression.

Keep full failure stderr/message (including incident timestamp/request ID) in the customization's private debug log outside render; never log auth tokens, command environments, successful stdout, PR bodies, transcripts or inventory. Use the host's debug logging facility without publishing raw error text to shared diagnostic records or portable preferences. If a file sink is required, use one owned private log with bounded rotation, preserving each retained entry's complete failure text; logging is best effort. Failure objects stay internal; presentation consumes category/allowlisted wording only. Existing sanitized episode logs remain deduplicated and separate from debug details.

Proposal for long outages: after five continuous minutes of current-scope server/network failures, allow one neutral "GitHub is not responding. Retrying." line using the existing notice layer. Do not animate solely during cooldown, do not replace rows or cold Loading, and do not label primary/secondary quota waits or local-only footer failures as GitHub outages. No new timer: derive age at existing retry/lifecycle publication; clear on applicable success or context replacement.

## Risks / Trade-offs

- False transient classification hides required action → explicit structured auth/access/missing-CLI cases, successful-data exclusion and contradictory-evidence fixtures.
- Partial GraphQL errors bypass whole-read classification → normalize each alias failure before per-entry notice/absence handling; retain healthy siblings without publishing failed alias facts.
- Shared success incorrectly resets another outage → scope episodes per read family and test concurrent successful siblings.
- Raw error retention can expose sensitive fields → error-only private logging, credential redaction, no commands/environment/stdout or shared-state text, best-effort bounded retention.
- Persistent unknown/internal errors become less visible → keep distinct debug diagnostics and existing genuine render diagnostics; do not retry them as a fabricated network outage.
- Long rate cooldown slows recovery → preserve established 15-minute floor and manual bypass; server reset/Retry-After can only extend deadlines.
- Concurrent controller extraction → keep primary code in the read/notice layers, document small call-site changes and avoid moving code or touching row presentation.

## Validation and delivery

After approval, add deterministic targeted fixtures for the exact screenshot string, HTTP 502, Retry-After numeric/date, primary reset timestamps, secondary/abuse limits, unexpected EOF, DNS/reset/timeouts and real auth/access/CLI failures. Exercise returned results, thrown failures, successful text quoting the incident and scoped GraphQL aliases. Test repeated failure, cap/jitter/deadline bounds, recovery without a new event, warm/cold coordinator and ordinary presentation, association retention, collapse/hide/disable/context replacement and debug/presentation separation.

Run only relevant existing fixtures: `git-rate-quiet`, `fleet-read-failures`, `git-target-reads`, `git-association-recovery`, `git-discovery-waves`, `git-checks-fallback`, `git-read-diagnostics`, `exec-capacity` and `exec-read-lifecycle` as needed with `node --experimental-vm-modules`. Update documented visible failure/retry policy in README/docs alongside code. No full local suite, native app launch or deployment is needed for this plan.

## Migration Plan

No durable data migration or new dependency. Implement only after plan approval, through the existing draft PR. Normal customization publication later delivers the read/notice changes; rollback restores previous source/packages without changing credentials, native state or portable preferences. Raw debug output remains private runtime evidence. This submission contains planning artifacts only and stops for approval.
