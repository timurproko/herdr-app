# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- With Group agents by Space, a name used on this computer and on pc2 shows one Agents header holding both machines' agents.
- A merged group's count is its total members and its folded dot reflects the most urgent member on any machine.
- Remote rows in a merged group still show their machine label; local rows show none.
- Names differing only in letter case stay separate groups, as before.
- A merged group sits at its earliest member's machine block and Spaces position, and one fold hides it on every machine.
- Priority grouping, pinned agents, row selection and the Spaces pane behave as before.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "agents-merge-machine-groups",
  "sourcePr": 151,
  "archive": "openspec/changes/archive/2026-12-01-agents-merge-machine-groups/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-01-agents-merge-machine-groups/acceptance.md",
  "finalizedDate": "2026-12-01",
  "specBaseSha": "e10f0a3eeda89280471e73a9dec6086931731950",
  "acceptanceScenarios": [
    "With Group agents by Space, a name used on this computer and on pc2 shows one Agents header holding both machines' agents.",
    "A merged group's count is its total members and its folded dot reflects the most urgent member on any machine.",
    "Remote rows in a merged group still show their machine label; local rows show none.",
    "Names differing only in letter case stay separate groups, as before.",
    "A merged group sits at its earliest member's machine block and Spaces position, and one fold hides it on every machine.",
    "Priority grouping, pinned agents, row selection and the Spaces pane behave as before."
  ],
  "archiveDigest": "36223bbe7b4654d042e9dbbfd7cca642a5a80ef5954b018441202ce5f18c7070",
  "specDigest": "50473c15105b8d201750f95aff1cf6b6674913612b1b3d5e9cfe01a4bb883b85",
  "tasksDigest": "1a9b2af9e06e8b497617ff4fd5f73162ad94e0186b4866cb07b01676c20ddc2b",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
