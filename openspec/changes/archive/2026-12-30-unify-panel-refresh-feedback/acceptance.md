# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Ordinary, selected-agent and coordinator Git show “Refreshing…” at the empty row’s exact text position, size, padding and muted colour, without an inline indicator.
- The existing glow between Git and Open/Closed pulses during first loads and warm updates, stays static under reduced motion and fades when work ends.
- Warm results stay visible, cold partial sections stay hidden and applicable notices and verification hints remain available.
- Files uses the shared message and sidebar glow without shifting loaded filenames. Headerless viewers use just the message and Settings keeps its separate indicators.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "unify-panel-refresh-feedback",
  "sourcePr": 228,
  "archive": "openspec/changes/archive/2026-12-30-unify-panel-refresh-feedback/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-unify-panel-refresh-feedback/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "dfb335c1c1dfdf8d71d47b8e0904da14c430d1c8",
  "acceptanceScenarios": [
    "Ordinary, selected-agent and coordinator Git show “Refreshing…” at the empty row’s exact text position, size, padding and muted colour, without an inline indicator.",
    "The existing glow between Git and Open/Closed pulses during first loads and warm updates, stays static under reduced motion and fades when work ends.",
    "Warm results stay visible, cold partial sections stay hidden and applicable notices and verification hints remain available.",
    "Files uses the shared message and sidebar glow without shifting loaded filenames. Headerless viewers use just the message and Settings keeps its separate indicators."
  ],
  "archiveDigest": "6d3a6880cd04bd3500b3464344413727d1984d3ea78b6330076c93828788fa02",
  "specDigest": "fc0250140ba4e2cc5fc3ce8dd34d64508f7cd083734ebd28838a66f116bc9ca4",
  "tasksDigest": "c62c75d9482bfe594448d8112d7969b509a4ca07059b0b74602cd6551e0804ce",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
