# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Collapsed ordinary and coordinator repositories start no list, sibling PR, detail or count-only reads.
- Collapsed headers keep their last-known per-tab count while only the selected-agent pinned PR refreshes.
- Expanding a repository by chevron or bulk toggle refreshes it at once within existing pagination limits.
- Filter-hidden repositories and both Open and Closed tabs follow the same saved disclosure policy.
- Restart with saved folds performs no collapsed-group reads and shows no invented count, Loading or empty message.
- Update notifications, Crew status, enrollment checks and Core-side monitoring stay live while groups are collapsed.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "quiet-collapsed-git-repositories",
  "sourcePr": 119,
  "archive": "openspec/changes/archive/2026-11-28-quiet-collapsed-git-repositories/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-28-quiet-collapsed-git-repositories/acceptance.md",
  "finalizedDate": "2026-11-28",
  "specBaseSha": "4fd274d6115b82b3e9d365ef326248400f49ad70",
  "acceptanceScenarios": [
    "Collapsed ordinary and coordinator repositories start no list, sibling PR, detail or count-only reads.",
    "Collapsed headers keep their last-known per-tab count while only the selected-agent pinned PR refreshes.",
    "Expanding a repository by chevron or bulk toggle refreshes it at once within existing pagination limits.",
    "Filter-hidden repositories and both Open and Closed tabs follow the same saved disclosure policy.",
    "Restart with saved folds performs no collapsed-group reads and shows no invented count, Loading or empty message.",
    "Update notifications, Crew status, enrollment checks and Core-side monitoring stay live while groups are collapsed."
  ],
  "archiveDigest": "8d825f2f128f6dad78a0afdaa4beca4702950b7dabe8df2fdae55294391a2592",
  "specDigest": "752ca4e4b93a86a56b44b59bb5e9f53f904fe8a5bc3c314b8dacd850f66988c2",
  "tasksDigest": "dba3ee59b9442fb234f0da33e21a0ec7db19c03843a8b1b729ec6366547162ce",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
