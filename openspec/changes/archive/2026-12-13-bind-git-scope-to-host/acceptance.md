# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- A freshly verified coordinator without workers, remembered display or task PRs shows No open pull requests instead of ordinary folder Git.
- Empty Open and Closed views retain their standard text, while ordinary worker views and explicit sidebar holds preserve their existing source behavior.
- Two-host regressions cover empty inventories, native source routing, pending verification, late replies and Current versus All scope transitions.
- The unreproduced foreign-host task-list report is retained in a separate follow-up with the exact native selection and status evidence needed from the owner.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "bind-git-scope-to-host",
  "sourcePr": 193,
  "archive": "openspec/changes/archive/2026-12-13-bind-git-scope-to-host/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-13-bind-git-scope-to-host/acceptance.md",
  "finalizedDate": "2026-12-13",
  "specBaseSha": "032885718a2e4176b3a2df20f155967c4ad23c1c",
  "acceptanceScenarios": [
    "A freshly verified coordinator without workers, remembered display or task PRs shows No open pull requests instead of ordinary folder Git.",
    "Empty Open and Closed views retain their standard text, while ordinary worker views and explicit sidebar holds preserve their existing source behavior.",
    "Two-host regressions cover empty inventories, native source routing, pending verification, late replies and Current versus All scope transitions.",
    "The unreproduced foreign-host task-list report is retained in a separate follow-up with the exact native selection and status evidence needed from the owner."
  ],
  "archiveDigest": "cdcc5b54fdf8ee2296e92bd9e52d7f6560ab34c5b1badf23c20302ed6d937bea",
  "specDigest": "c09e4586215e185ef618f9812572e9bd151aa573e571562e98083ad0514393e9",
  "tasksDigest": "62032f2b93d3ff0018ec997192e58737bffc32f20bc9efaa266d282e48f51e85",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
