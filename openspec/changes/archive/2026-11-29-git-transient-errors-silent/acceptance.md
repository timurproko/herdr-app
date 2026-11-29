# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- GraphQL server incidents, HTTP 5xx, EOF, DNS, resets and timeouts retry silently without exposing raw gh output or request IDs.
- Transient backoff doubles from two seconds to a sixty-second cap with equal jitter, respecting Retry-After and reset deadlines plus the existing rate floor.
- Warm rows, pins, counts and paging remain; cold groups retain Loading, and footer uncertainty never publishes a false missing association.
- Sign-in, missing CLI and repository access or not-found conditions use plain notices; confirmed missing task PRs retain their silent absence policy.
- One neutral outage line may appear after five continuous minutes; quota and local-only failures never claim a GitHub outage.
- Complete failed error text stays in the private redacted debug sink and bounded runtime ring, never shared diagnostics, tooltips or toasts.
- Shared execution admission and action semantics remain unchanged; hidden, collapsed, disabled and superseded demand cannot launch retired reads.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-transient-errors-silent",
  "sourcePr": 129,
  "archive": "openspec/changes/archive/2026-11-29-git-transient-errors-silent/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-29-git-transient-errors-silent/acceptance.md",
  "finalizedDate": "2026-11-29",
  "specBaseSha": "c838883c305c8f3da8711a8c9f7a13f3b743f0f6",
  "acceptanceScenarios": [
    "GraphQL server incidents, HTTP 5xx, EOF, DNS, resets and timeouts retry silently without exposing raw gh output or request IDs.",
    "Transient backoff doubles from two seconds to a sixty-second cap with equal jitter, respecting Retry-After and reset deadlines plus the existing rate floor.",
    "Warm rows, pins, counts and paging remain; cold groups retain Loading, and footer uncertainty never publishes a false missing association.",
    "Sign-in, missing CLI and repository access or not-found conditions use plain notices; confirmed missing task PRs retain their silent absence policy.",
    "One neutral outage line may appear after five continuous minutes; quota and local-only failures never claim a GitHub outage.",
    "Complete failed error text stays in the private redacted debug sink and bounded runtime ring, never shared diagnostics, tooltips or toasts.",
    "Shared execution admission and action semantics remain unchanged; hidden, collapsed, disabled and superseded demand cannot launch retired reads."
  ],
  "archiveDigest": "d03ea1fc285c88d82a9cb6e244aac4394a46f4eb14930aadb55bc3a878212cd8",
  "specDigest": "932db610a57696adfd7caf61de469de0d86d2209163ba992436b9860b04b4cdc",
  "tasksDigest": "e049ba5fa983bc9c124d67dde6b9037b6d9ce60edee180f620fdcf955c715406",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
