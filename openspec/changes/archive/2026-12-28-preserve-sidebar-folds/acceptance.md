# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Selecting a coordinator and then a child agent leaves the coordinator collapsed and unselected, with no new indicator.
- Tabs, shortcuts, palette actions, notification clicks, Core focus and delayed child attachment preserve saved folds across restart.
- Computer folds survive reconnect and hidden-space rename. Explicit expansion shows the current selection without redirecting it.
- Agents groups keep their independent folds, and Expand all still opens them.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "preserve-sidebar-folds",
  "sourcePr": 219,
  "archive": "openspec/changes/archive/2026-12-28-preserve-sidebar-folds/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-preserve-sidebar-folds/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "12b9a90ac5c047a567a6701c891eb4ba74a55257",
  "acceptanceScenarios": [
    "Selecting a coordinator and then a child agent leaves the coordinator collapsed and unselected, with no new indicator.",
    "Tabs, shortcuts, palette actions, notification clicks, Core focus and delayed child attachment preserve saved folds across restart.",
    "Computer folds survive reconnect and hidden-space rename. Explicit expansion shows the current selection without redirecting it.",
    "Agents groups keep their independent folds, and Expand all still opens them."
  ],
  "archiveDigest": "7d2b073b0514631eb93a968d42361089f406fe1d15672ef02e36a5ed5d70eac2",
  "specDigest": "b4b56902f6ad476e44ad01f68225c898e6153a62fef1a47270662f3781a5666c",
  "tasksDigest": "095b1f9dc4fd946bc42269e802b90ac1b505d384647f7b8f68c93905182a2a36",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
