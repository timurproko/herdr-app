# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- With Crew enabled and no space open, the + menu's Coordinator row and C shortcut are available.
- Choosing either opens one space as New space does and starts Coordinator in that space only.
- A refused, failed or late space request starts no Coordinator, shows a notice and is not retried.
- Repeating the request while the space is opening adds no second space or Coordinator.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "coordinator-without-space",
  "sourcePr": 245,
  "archive": "openspec/changes/archive/2027-01-01-coordinator-without-space/",
  "acceptanceManifest": "openspec/changes/archive/2027-01-01-coordinator-without-space/acceptance.md",
  "finalizedDate": "2027-01-01",
  "specBaseSha": "0709fa4f27672177f348f346e54d43c7337cd4a8",
  "acceptanceScenarios": [
    "With Crew enabled and no space open, the + menu's Coordinator row and C shortcut are available.",
    "Choosing either opens one space as New space does and starts Coordinator in that space only.",
    "A refused, failed or late space request starts no Coordinator, shows a notice and is not retried.",
    "Repeating the request while the space is opening adds no second space or Coordinator."
  ],
  "archiveDigest": "018ab1f8bd395bb140427eda35606d4d34d3e2a5e6d6f0d84409878f6865e28f",
  "specDigest": "85fc2e5140bc8306b4ceb997f25e557d7987d0ad4d649e6125a5ba5f92e8483d",
  "tasksDigest": "4983a15e0b80beb21d906041fdd8e02883680412ca510c28e6e663840a2daf12",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
