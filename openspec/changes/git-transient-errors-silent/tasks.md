# Tasks

## 1. Git reads share transient classification and bounded silent recovery

- [x] 1.1 Extend the existing Git read boundary with one classifier for returned/thrown failures, HTTP/GraphQL envelopes and per-alias errors; cover the exact screenshot message, 502, all 5xx statuses, timeout/reset/DNS/unreachable/EOF and genuine auth/access/missing-CLI exceptions in deterministic fixtures.
- [x] 1.2 Extend existing quiet-read state and owner wake with 2-second exponential growth capped at 60 seconds and equal jitter, preserving the 15-minute rate floor and parsing Retry-After plus quota reset deadlines; use fake clocks/random to prove bounds, shared cooldown, concurrent siblings, manual bypass and success reset without a second admission queue.
- [x] 1.3 Land read-policy tests and update docs/GIT-REQUEST-BUDGET.md with the timing and scope rules; run the new targeted fixture plus git-rate-quiet, git-target-reads and exec-read-lifecycle fixtures with node --experimental-vm-modules as applicable.

## 2. Ordinary and coordinator Git retain coherent content through transient reads

- [x] 2.1 Propagate structured quiet failures through list, counts, targeted PR, safety/check details and aggregate adapters without publishing partial replacement or negative facts; verify warm rows/pin/counts/paging remain identical and cold groups stay normal Loading in real-controller fixtures.
- [x] 2.2 Preserve uncertainty in footer/association and discovery catch paths, reusing PR #120 retention and existing retries; verify the previous list and pin survive until a coherent destination resolves and success resumes without another user event.
- [x] 2.3 Keep shown/enabled/current-generation, machine readiness, collapse and selected-pin admission authoritative; verify hide/disable/context replacement cancels retry demand, collapsed siblings remain quiet and unrelated successful reads cannot reset another failure episode.
- [x] 2.4 Land the controller regression coverage and update README/docs/ARCHITECTURE.md failure-policy passages; run relevant fleet-read-failures, git-association-recovery, git-discovery-waves, git-checks-fallback and exec-capacity fixtures only, coordinating narrow call-site changes with git-controller-split and avoiding all row presentation code.

## 3. Git notices stay plain while private debug evidence preserves failure details

- [ ] 3.1 Remove arbitrary stderr/exception fallback from every panel read-notice path and whitelist short auth, CLI missing and access/not-found wording; prove the exact screenshot request ID and raw gh text never enter ordinary/coordinator rendered notices, tooltips or toasts while a real auth failure remains visible.
- [ ] 3.2 Preserve complete failed error text in best-effort private debug logging with credential redaction and bounded retention, leaving shared runtime diagnostics and ordinary episode logs sanitized; verify full incident text is inspectable only in debug evidence and sink failure cannot interrupt reads.
- [ ] 3.3 Add the existing notice layer's neutral prolonged-outage line after five continuous minutes of current-scope server/network failure, clearing it on applicable success or context replacement; verify quota-only waits and local footer timeouts never falsely claim GitHub is down, with no new timer or row geometry changes.
- [ ] 3.4 Land notice/debug regressions and document the debug sink and five-minute threshold in docs/TESTING.md and the Git request documentation; run the focused new transient/notice fixture, fleet-read-failures and git-read-diagnostics fixtures, then validate this OpenSpec change and report exact targeted results and remaining manual gaps.
