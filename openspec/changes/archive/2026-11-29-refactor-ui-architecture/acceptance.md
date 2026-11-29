# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Same-folder agent navigation keeps the committed list and previous pin until the destination footer resolves.
- A failed or hung footer read keeps the list with the existing actionable error instead of cold Loading.
- Agent discovery makes one config and one canonical read per folder, Crew-labelled agents included.
- Git keeps at most two discovery reads in the shared exec admission, so a selection read waits behind at most two.
- An ordinary render reads each native identity collection at most once, independent of rows and agents.
- Native 15-row/40-agent frames build in p95 16ms and max 19ms at 100%, down from p95 26ms and max 31ms.
- Layout, text, controls, motion, settings and the shared exec admission are unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "refactor-ui-architecture",
  "sourcePr": 120,
  "archive": "openspec/changes/archive/2026-11-29-refactor-ui-architecture/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-29-refactor-ui-architecture/acceptance.md",
  "finalizedDate": "2026-11-29",
  "specBaseSha": "36f27664b85610d28500b4ad06b6d650b5097b46",
  "acceptanceScenarios": [
    "Same-folder agent navigation keeps the committed list and previous pin until the destination footer resolves.",
    "A failed or hung footer read keeps the list with the existing actionable error instead of cold Loading.",
    "Agent discovery makes one config and one canonical read per folder, Crew-labelled agents included.",
    "Git keeps at most two discovery reads in the shared exec admission, so a selection read waits behind at most two.",
    "An ordinary render reads each native identity collection at most once, independent of rows and agents.",
    "Native 15-row/40-agent frames build in p95 16ms and max 19ms at 100%, down from p95 26ms and max 31ms.",
    "Layout, text, controls, motion, settings and the shared exec admission are unchanged."
  ],
  "archiveDigest": "84d6f67f05df81a0817b525a1430b927cc28c1e514244104d2a981574674712f",
  "specDigest": "d0d5aab735b08a064ac205554aed830c9fa6d51b43a1bbd8a2855323abba190f",
  "tasksDigest": "04f4df160b5cfcb40ec6c8e8e673f283d75e6a35ad7c5e04eabc1e0629d965f6",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
