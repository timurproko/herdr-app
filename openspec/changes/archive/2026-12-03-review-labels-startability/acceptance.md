# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- The advisory caller's subscribed events are admitted by policy 16750 without changing workflow paths or required checks.
- Startup-policy diagnostics identify event denials and fail closed when live authorization evidence is incomplete or unsupported.
- No-push recovery selects body-edit or externally authored label events and excludes App-authored own-write runs.
- Workflow-run events can start advisory discovery instead of being rejected before job creation.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "review-labels-startability",
  "sourcePr": 168,
  "archive": "openspec/changes/archive/2026-12-03-review-labels-startability/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-03-review-labels-startability/acceptance.md",
  "finalizedDate": "2026-12-03",
  "specBaseSha": "3753b6cb02c5aa6a1beb0aa98ee8cdb88f5bba9e",
  "acceptanceScenarios": [
    "The advisory caller's subscribed events are admitted by policy 16750 without changing workflow paths or required checks.",
    "Startup-policy diagnostics identify event denials and fail closed when live authorization evidence is incomplete or unsupported.",
    "No-push recovery selects body-edit or externally authored label events and excludes App-authored own-write runs.",
    "Workflow-run events can start advisory discovery instead of being rejected before job creation."
  ],
  "archiveDigest": "6989781af30273d1b74d3d2f135a0b3322fb241fb9080e0fec59763fb5fdd577",
  "specDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "tasksDigest": "093e1f2297354067c2234b05609a43e951510e455da7392b7085d5e313601ccd",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
