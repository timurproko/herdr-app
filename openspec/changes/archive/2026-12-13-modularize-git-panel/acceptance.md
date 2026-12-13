# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- The Git View entrypoint is 565 lines instead of 2,155, beside 15 focused modules of at most 228 lines each.
- Every moved method keeps its dispatch through a one-line View delegate, so existing callers are unchanged.
- Extracted Git modules hold no module state and reach the host only through the shared host facade.
- Native element IDs, read requests, labels and builder-operation budgets of the Git panel are unchanged.
- A render failure in the header, tab strip, ordinary list or coordinator list logs that part as its component.
- Render recovery is unchanged: the same rethrow, PR row fallback and single deferred retry.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "modularize-git-panel",
  "sourcePr": 192,
  "archive": "openspec/changes/archive/2026-12-13-modularize-git-panel/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-13-modularize-git-panel/acceptance.md",
  "finalizedDate": "2026-12-13",
  "specBaseSha": "032885718a2e4176b3a2df20f155967c4ad23c1c",
  "acceptanceScenarios": [
    "The Git View entrypoint is 565 lines instead of 2,155, beside 15 focused modules of at most 228 lines each.",
    "Every moved method keeps its dispatch through a one-line View delegate, so existing callers are unchanged.",
    "Extracted Git modules hold no module state and reach the host only through the shared host facade.",
    "Native element IDs, read requests, labels and builder-operation budgets of the Git panel are unchanged.",
    "A render failure in the header, tab strip, ordinary list or coordinator list logs that part as its component.",
    "Render recovery is unchanged: the same rethrow, PR row fallback and single deferred retry."
  ],
  "archiveDigest": "686957b2b42b640fc3effe45a59f189bc810c833ec65b445a37867267a129e01",
  "specDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "tasksDigest": "98a0c2c306d998a85a9e3ad967ceede862fcb655c79ecb6049f8f4592534c14f",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
