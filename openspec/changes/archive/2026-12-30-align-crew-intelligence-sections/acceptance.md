# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Intelligence opens from the sidebar for enabled Crew installations and shows Discard and Apply for a pending edit.
- Coordinator and Workers share plain headings. Field labels, table columns and the unused-model hint have the same visible gap to their first controls.
- Reordering the five cards persists per machine. Moving Hard first does not change model order, routing, edit targets or the rules attached to Normal.
- Coordinator and worker pickers keep search and actions visible, show current use, and change the draft only on explicit acceptance.
- Qualified aliases find their eligible concrete models. Partial matches still allow literal IDs, and choosing the same coordinator model preserves its saved runner and account.
- Unused choices wrap as draggable pills. Tier and rule headers retain their titles and controls without secondary text.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "align-crew-intelligence-sections",
  "sourcePr": 230,
  "archive": "openspec/changes/archive/2026-12-30-align-crew-intelligence-sections/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-align-crew-intelligence-sections/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "f848152797386771c5d456a661422869ee4a5625",
  "acceptanceScenarios": [
    "Intelligence opens from the sidebar for enabled Crew installations and shows Discard and Apply for a pending edit.",
    "Coordinator and Workers share plain headings. Field labels, table columns and the unused-model hint have the same visible gap to their first controls.",
    "Reordering the five cards persists per machine. Moving Hard first does not change model order, routing, edit targets or the rules attached to Normal.",
    "Coordinator and worker pickers keep search and actions visible, show current use, and change the draft only on explicit acceptance.",
    "Qualified aliases find their eligible concrete models. Partial matches still allow literal IDs, and choosing the same coordinator model preserves its saved runner and account.",
    "Unused choices wrap as draggable pills. Tier and rule headers retain their titles and controls without secondary text."
  ],
  "archiveDigest": "a3023b8ad968bb9f92bd21222dee2c89a4a86d53c4f922b8320a0fccea38997e",
  "specDigest": "13766a698c47e9c2daa03b241d28453b18825a5360a2f9d5416ba971d82544ee",
  "tasksDigest": "3cdcdd658d5827b84d1ec89cd04955771197daea8f705dcf964fb61282b33491",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
