# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Both lists place the stem under the parent icon and align each child icon with the parent label.
- The 1.5px theme stroke continues through siblings and nested agents, turns with a 6px radius at the last child and stops 4px before each icon.
- Folding hides branches, long names truncate and row heights, counts, time and status columns remain unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "align-sidebar-child-connectors",
  "sourcePr": 210,
  "archive": "openspec/changes/archive/2026-12-28-align-sidebar-child-connectors/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-align-sidebar-child-connectors/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "b495dcc1780383b6c15c55b27bc6bb144ea739c6",
  "acceptanceScenarios": [
    "Both lists place the stem under the parent icon and align each child icon with the parent label.",
    "The 1.5px theme stroke continues through siblings and nested agents, turns with a 6px radius at the last child and stops 4px before each icon.",
    "Folding hides branches, long names truncate and row heights, counts, time and status columns remain unchanged."
  ],
  "archiveDigest": "96f4df2ea5c62afdb600e9942eb6adbedb0b3b9c5792c51486a5221fba0745a4",
  "specDigest": "8b3c941ed1f57b516022781f469799f12333579f699dc1d37b21bb3a646cb223",
  "tasksDigest": "72466ee3463213629fd44d20a1efdb64d11c79471d41291396d927c9435aa3d0",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
