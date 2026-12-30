# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Clicking a worker Model field opens the picker and leaves no dimmed row or drop line.
- No reorder starts or continues without the left button held, in every user of the shared component.
- Intelligence rows and Intelligence and Usage cards drag only from their grips.
- Settings Plugins cards, tabs, Spaces and footer icons still drag as before.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "drag-only-from-grip",
  "sourcePr": 235,
  "archive": "openspec/changes/archive/2026-12-30-drag-only-from-grip/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-drag-only-from-grip/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "5ee623be07f56a9ea1e1173f5abd05489552a804",
  "acceptanceScenarios": [
    "Clicking a worker Model field opens the picker and leaves no dimmed row or drop line.",
    "No reorder starts or continues without the left button held, in every user of the shared component.",
    "Intelligence rows and Intelligence and Usage cards drag only from their grips.",
    "Settings Plugins cards, tabs, Spaces and footer icons still drag as before."
  ],
  "archiveDigest": "950d588dc811f6d038a29b79ecc03070c23655a62b9d3cb16d2cdc5058b98b59",
  "specDigest": "8b31dc544ac5f275d3957241677df858e56ea685ba2114a3c0d89f4d34873660",
  "tasksDigest": "3ddd81d99a14deadfe602619c7a4c890ea18fc9e61d88d82cc7e1ea2246026c5",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
