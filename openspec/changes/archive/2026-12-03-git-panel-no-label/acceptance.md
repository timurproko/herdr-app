# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Unlabelled and ordinary-only PRs show no invented stage, even with live owners or round metadata, while assigned managed labels retain their chip and colour fallback.
- Guarded robot and review-verdict navigation remain available without a stage, with fixed row heights, no empty stage slot and consistent ordinary-pill trailing alignment.
- Pinned, held, coordinator, ghost and retained-cache projections follow authoritative labels without stale stage semantics or new GitHub requests.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-panel-no-label",
  "sourcePr": 166,
  "archive": "openspec/changes/archive/2026-12-03-git-panel-no-label/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-03-git-panel-no-label/acceptance.md",
  "finalizedDate": "2026-12-03",
  "specBaseSha": "3753b6cb02c5aa6a1beb0aa98ee8cdb88f5bba9e",
  "acceptanceScenarios": [
    "Unlabelled and ordinary-only PRs show no invented stage, even with live owners or round metadata, while assigned managed labels retain their chip and colour fallback.",
    "Guarded robot and review-verdict navigation remain available without a stage, with fixed row heights, no empty stage slot and consistent ordinary-pill trailing alignment.",
    "Pinned, held, coordinator, ghost and retained-cache projections follow authoritative labels without stale stage semantics or new GitHub requests."
  ],
  "archiveDigest": "26a15e5fc2ffa37459f67f5ca2be4dc8a41f9f113a31538a4e458ac3374423f5",
  "specDigest": "56e8059119da36125ab4e91cb0cdda478db51a20fda7dee91f5422d03bdfe9ce",
  "tasksDigest": "5a9e0ac08846a5656ff08d2ee0d4ecce37a9d047278499f2cf29211557bdac12",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
