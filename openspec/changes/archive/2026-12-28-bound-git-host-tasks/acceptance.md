# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Selected repository pages and checks keep updating during two stalled discovery reads, with no scheduler registration during Git rendering.
- Expired Git and Crew tasks release their script handles without releasing unsettled transport reservations; the existing lifecycles recover as capacity returns.
- An already-open Git view retries refused work and publishes an updated list after task pressure drops, without a click or reopen.
- Existing Git request counts, mounted row and builder budgets, refresh feedback, and cursor and pin behavior stay covered.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "bound-git-host-tasks",
  "sourcePr": 214,
  "archive": "openspec/changes/archive/2026-12-28-bound-git-host-tasks/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-bound-git-host-tasks/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "e701e8bc6b92cffe45280a9218dd695dae09874a",
  "acceptanceScenarios": [
    "Selected repository pages and checks keep updating during two stalled discovery reads, with no scheduler registration during Git rendering.",
    "Expired Git and Crew tasks release their script handles without releasing unsettled transport reservations; the existing lifecycles recover as capacity returns.",
    "An already-open Git view retries refused work and publishes an updated list after task pressure drops, without a click or reopen.",
    "Existing Git request counts, mounted row and builder budgets, refresh feedback, and cursor and pin behavior stay covered."
  ],
  "archiveDigest": "f43b84bd7c01f2022d6eeec33adea462ec0bf3370a6317379ecf270e301cc40b",
  "specDigest": "1d1fcf784dbd0d57484e4e460f0a50aea1488700101f5a0c7c6ac2af963ae041",
  "tasksDigest": "55168f3c3392978275e0f63cce7c5617d81a6417081c3473e74c8f1ac3bb6c1b",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
