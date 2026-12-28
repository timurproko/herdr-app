# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Git keeps first-paint continuity and fresh live authority without binding closed Crew history on each redraw or probing unrelated repository notices.
- An interrupted shown Git view retries independently of refresh and layout at about one, two and four seconds, stopping on success, retirement or exhaustion.
- Renewing the automatic inventory lease cannot repeat a previously consumed manual Refresh.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "bound-git-panel-render",
  "sourcePr": 225,
  "archive": "openspec/changes/archive/2026-12-28-bound-git-panel-render/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-bound-git-panel-render/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "83e5daebcdfc6fca8e2a3946ba0cc4c8137eb8c3",
  "acceptanceScenarios": [
    "Git keeps first-paint continuity and fresh live authority without binding closed Crew history on each redraw or probing unrelated repository notices.",
    "An interrupted shown Git view retries independently of refresh and layout at about one, two and four seconds, stopping on success, retirement or exhaustion.",
    "Renewing the automatic inventory lease cannot repeat a previously consumed manual Refresh."
  ],
  "archiveDigest": "61a9e1cc14972c5e4c8bbdaed49bf18130d672de462409cc6baa01b505847c4f",
  "specDigest": "cf887cbeadcecfd8313aa2fa96d4f39b6e40b189b8de57d695b3fd27e41ab0c5",
  "tasksDigest": "b81c8c28fbf45867e4fd7f715490f2f3f612419332cf8fc3fc48ba96df4843f6",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
