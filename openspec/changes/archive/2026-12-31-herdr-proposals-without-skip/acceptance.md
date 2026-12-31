# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- A closed, unmerged Herdr migration proposal is reopened once by the next scheduled run, on its existing branch.
- A newer Herdr App or Core release gets its own proposal, and the closed proposal stays closed.
- No skip label is created or read, and the freeze variable behaves as before.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "herdr-proposals-without-skip",
  "sourcePr": 240,
  "archive": "openspec/changes/archive/2026-12-31-herdr-proposals-without-skip/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-31-herdr-proposals-without-skip/acceptance.md",
  "finalizedDate": "2026-12-31",
  "specBaseSha": "863892ce594e0843529345df551a622c20f605ef",
  "acceptanceScenarios": [
    "A closed, unmerged Herdr migration proposal is reopened once by the next scheduled run, on its existing branch.",
    "A newer Herdr App or Core release gets its own proposal, and the closed proposal stays closed.",
    "No skip label is created or read, and the freeze variable behaves as before."
  ],
  "archiveDigest": "8c2fde9e8bc922bc36b14043545f8bfc405040d8c9e3fa00a420d5b359c3dc5b",
  "specDigest": "b5e8f17f734071953cfd9196959034afc53e26478f1b8768a5da6e1c9295ec7f",
  "tasksDigest": "c0d7afd04e7b88ea90747816065dafa5fe69980ba18639800160b5dcf3ea74a1",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
