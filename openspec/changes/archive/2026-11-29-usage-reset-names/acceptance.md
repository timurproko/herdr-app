# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Claude's verified model-specific reset reads Fable reset in both the Usage dialog and Usage settings, including accessible reset actions.
- Full reset stays unchanged, and unfamiliar reset names use readable spaces and sentence case in both views.
- Existing saved selection keys, provider facts, reset coverage, spending eligibility and timing remain unchanged.
- Reset rows retain their existing layout and dimensions without changes to the concurrent Settings grouping renderer.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "usage-reset-names",
  "sourcePr": 133,
  "archive": "openspec/changes/archive/2026-11-29-usage-reset-names/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-29-usage-reset-names/acceptance.md",
  "finalizedDate": "2026-11-29",
  "specBaseSha": "276eba4b0a8410008172c4540d9c8a04e0050319",
  "acceptanceScenarios": [
    "Claude's verified model-specific reset reads Fable reset in both the Usage dialog and Usage settings, including accessible reset actions.",
    "Full reset stays unchanged, and unfamiliar reset names use readable spaces and sentence case in both views.",
    "Existing saved selection keys, provider facts, reset coverage, spending eligibility and timing remain unchanged.",
    "Reset rows retain their existing layout and dimensions without changes to the concurrent Settings grouping renderer."
  ],
  "archiveDigest": "2965eda56f2240ad58c80d65f1496a50832bcf13ada89ee50ebc1889de3c7c96",
  "specDigest": "06866fbbf36e4fe8a738f51246de0f24942f5a33f51611b390918481228d0ddb",
  "tasksDigest": "3abaff7769b5fc62c42218662d0cd04808c8bea150173723fbbd8e15daa01f4d",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
