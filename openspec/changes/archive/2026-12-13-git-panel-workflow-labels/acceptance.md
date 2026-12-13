# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Ordinary, coordinator, pinned, held and motion-preview cards omit unmanaged labels and their tooltip or measurement text without reserving an empty label slot.
- Build, Review, Approved and Ready retain existing aliases, precedence, captions, colours, round display and guarded actions; raw GitHub labels and reads remain unchanged.
- Rendered-card regressions cover mixed and unmanaged-only assignments, cached removal and restoration, all workflow roles and fixed row geometry.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-panel-workflow-labels",
  "sourcePr": 191,
  "archive": "openspec/changes/archive/2026-12-13-git-panel-workflow-labels/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-13-git-panel-workflow-labels/acceptance.md",
  "finalizedDate": "2026-12-13",
  "specBaseSha": "313fc3b8b569f7d5b7bb00313ed7219b16bd19c5",
  "acceptanceScenarios": [
    "Ordinary, coordinator, pinned, held and motion-preview cards omit unmanaged labels and their tooltip or measurement text without reserving an empty label slot.",
    "Build, Review, Approved and Ready retain existing aliases, precedence, captions, colours, round display and guarded actions; raw GitHub labels and reads remain unchanged.",
    "Rendered-card regressions cover mixed and unmanaged-only assignments, cached removal and restoration, all workflow roles and fixed row geometry."
  ],
  "archiveDigest": "526915f95c8b40101506fa3cdb669ed0e89e3bb56ed688ada1aedcf964a5928e",
  "specDigest": "e2f49bbd14bdcd4d33e0cb024a07980438efce60277f81d235db3f9bb79b29c2",
  "tasksDigest": "fd9a8bd169ed4d79f79f0d0aa169ac557841fa0ee1a437ad1093846d4042d6b3",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
