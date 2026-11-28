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
  "specBaseSha": "879d1ea2c99f76a5258520e77583452966a3f35b",
  "acceptanceScenarios": [
    "Collapsed ordinary and coordinator repositories start no list, sibling PR, detail or count-only reads.",
    "Collapsed headers keep their last-known per-tab count while only the selected-agent pinned PR refreshes.",
    "Expanding a repository by chevron or bulk toggle refreshes it at once within existing pagination limits.",
    "Filter-hidden repositories and both Open and Closed tabs follow the same saved disclosure policy.",
    "Restart with saved folds performs no collapsed-group reads and shows no invented count, Loading or empty message.",
    "Update notifications, Crew status, enrollment checks and Core-side monitoring stay live while groups are collapsed."
  ],
  "archiveDigest": "8d825f2f128f6dad78a0afdaa4beca4702950b7dabe8df2fdae55294391a2592",
  "specDigest": "d2a3ac8da58f7e204e6121f005c1e5a0516408d0004fc06b7d9abf2cf2466d1e",
  "tasksDigest": "dba3ee59b9442fb234f0da33e21a0ec7db19c03843a8b1b729ec6366547162ce",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
