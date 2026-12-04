# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Unlabelled PRs show neither a stage chip nor robot icon, including live agent-linked list and pinned cards.
- Assigned managed labels produce consistent list and pin stages and colours; authoritative removal clears both placements.
- Related-agent jumps remain guarded through the text-only PR menu action without changing normal PR opening or pin-motion rules.
- Older replies and narrow state or check publications cannot restore superseded managed labels across qualified contexts.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-panel-no-robot-icon",
  "sourcePr": 186,
  "archive": "openspec/changes/archive/2026-12-04-git-panel-no-robot-icon/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-04-git-panel-no-robot-icon/acceptance.md",
  "finalizedDate": "2026-12-04",
  "specBaseSha": "de401721e3de98c12cf039ee0061f6e14d992fa6",
  "acceptanceScenarios": [
    "Unlabelled PRs show neither a stage chip nor robot icon, including live agent-linked list and pinned cards.",
    "Assigned managed labels produce consistent list and pin stages and colours; authoritative removal clears both placements.",
    "Related-agent jumps remain guarded through the text-only PR menu action without changing normal PR opening or pin-motion rules.",
    "Older replies and narrow state or check publications cannot restore superseded managed labels across qualified contexts."
  ],
  "archiveDigest": "b27568f500fdd7d65ac6e8baa267e2aaadea5016d2416ec009864cd8982bc02f",
  "specDigest": "d222dbef4322b0c4fd44d011fa059d32f64b2fd5f27d8a0f707db6eb8c554dff",
  "tasksDigest": "925ddf49e08891f53ef802632c895e5b12b45a2f852d4fa50cec58b25e8a8ca3",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
