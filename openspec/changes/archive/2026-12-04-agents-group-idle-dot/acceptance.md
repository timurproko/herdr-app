# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Idle-only and Idle-plus-unknown Space or Pinned groups show one static grey row-style dot below all higher-priority states.
- Done plus Idle remains green; Working remains blue and pulsing; Needs you retains its existing exclamation tile.
- Empty and unknown-only groups show no status, while Priority and expanded headers stay indicator-free.
- The original status slot and count/chevron axes remain unchanged at 100 and 130 percent zoom.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "agents-group-idle-dot",
  "sourcePr": 181,
  "archive": "openspec/changes/archive/2026-12-04-agents-group-idle-dot/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-04-agents-group-idle-dot/acceptance.md",
  "finalizedDate": "2026-12-04",
  "specBaseSha": "91e140b4f46ab0a7cc1071cc6f2b58ab97a5164d",
  "acceptanceScenarios": [
    "Idle-only and Idle-plus-unknown Space or Pinned groups show one static grey row-style dot below all higher-priority states.",
    "Done plus Idle remains green; Working remains blue and pulsing; Needs you retains its existing exclamation tile.",
    "Empty and unknown-only groups show no status, while Priority and expanded headers stay indicator-free.",
    "The original status slot and count/chevron axes remain unchanged at 100 and 130 percent zoom."
  ],
  "archiveDigest": "fbeecb4ceaef76ce3eedf66869636f940ef4eb89d02db319e9a66f8a8fa08b18",
  "specDigest": "f1edf5b5089d615d66923914f5afa7d684b0a0cb9ea11034f779df299fded383",
  "tasksDigest": "aba9cc4f3398b9c77ab0b9868e0cf8d9cf3c06e2d95b19496595182294e7f3b5",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
