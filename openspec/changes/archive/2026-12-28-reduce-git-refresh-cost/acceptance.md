# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Unchanged paints in Current, All and folder Git publish no Fleet request; expired verification still recovers through the existing lifecycle.
- Exec keeps FIFO, finite lease recovery and one-shot actions while reducing renewal writes; genuine rate refusals remain prompt during composed reads.
- Repeated Refresh uses fewer host calls and shared writes in the matched windowless replay, without changing mounted rows, pin or Details behavior.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "reduce-git-refresh-cost",
  "sourcePr": 224,
  "archive": "openspec/changes/archive/2026-12-28-reduce-git-refresh-cost/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-reduce-git-refresh-cost/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "1b6816115cdf1d2c399c41dc7d48202a18be03c5",
  "acceptanceScenarios": [
    "Unchanged paints in Current, All and folder Git publish no Fleet request; expired verification still recovers through the existing lifecycle.",
    "Exec keeps FIFO, finite lease recovery and one-shot actions while reducing renewal writes; genuine rate refusals remain prompt during composed reads.",
    "Repeated Refresh uses fewer host calls and shared writes in the matched windowless replay, without changing mounted rows, pin or Details behavior."
  ],
  "archiveDigest": "540c3994aaaca9355866ec7b2d189df5eeea106770a14b5bd992c2cf41963cc2",
  "specDigest": "310ba4905c7312d2f0e1da562f7276c18d7254b081e9f6b5674c26bbdfe02856",
  "tasksDigest": "a77ac1081d133c6958b99f8190ef7d7ebf53231fa70dcc3ca3010892c1dbbdf1",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
