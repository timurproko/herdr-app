## Context

Release 0.1.21's `herdr-shell` counts scheduler entries by runtime pointer, not by view, application policy or command process. `cx.spawn`, timers, sleeps and asynchronous host calls use that registry. Git discovery creates one spawn per due agent even though only two discovery reads can dispatch. In the production-module replay, two held reads and 22 generations of 48 agents fill all 1,024 slots and refuse a sibling wake in a model of the release scheduler. Both coordinator scopes independently leave one adopted task per expired read (180 after 180 attempts). Retry/check wakes can also leave dormant timers behind. These are reproducible sources of pressure, not a reconstruction of a particular live task roster.

## Decisions

- Retain the latest discovery demand in memory and give it at most two host workers. Revalidate each item at dispatch and publication; keep one lookup per folder and selection-first admission. Register controller work on owned event/post-layout turns, not in tree construction; preserve coherent first paint and equal-size context changes. Keep genuine render errors and their existing recovery feedback.
- Retain and retire handles for obsolete or expired work and replaced wakes. Cleanup must not rely on a cancelled promise settling. A view can be hidden without being unmounted; close, hide, fold and scope changes revoke the relevant jobs. Use finite deadlines for reads and a bounded accounting path for genuinely unresolved native calls across replacements. Retiring a JavaScript task does not stop `herdr.exec`: the release can wait indefinitely on a descendant-held output pipe after direct child exit. Keep native admission and completion semantics intact; do not allow hung discovery to starve unrelated healthy work or replay any action.
- Count timers, adopted tasks, and outstanding transport separately. Compare the same synthetic load before and after, including normal completion, held transport, repeated refresh, navigation, Open/Closed and hide/reopen. Preserve batching, selected-read priority, prompt healthy refreshes, the existing last-good UI, and current watchdog/host settings.

A follow-up report showed Crew refusals at the same ceiling. The Spaces-owned Crew verifier also replaced expired leases without cancelling the previous adopted task. Its matching small fix retires the handle and separately bounds unresolved verification and optional discovery transport. The normal Spaces lifecycle retries after settlement; explicit actions are never replayed.

## Out of scope

Native scheduler per-owner telemetry, completion-acknowledged process cancellation and pipe-drain deadlines need a separate Herdr change. Other panels that would need a separate lifecycle refactor are not included.
