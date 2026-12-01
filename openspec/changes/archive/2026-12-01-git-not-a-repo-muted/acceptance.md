# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Both repository-absence messages use the ordinary muted body empty-state element with unchanged wording and no notice footer.
- Absence matches the normal empty-state styling, text anchor and padding in Open and Closed at 100% and 130% zoom.
- Genuine failures retain their red pinned notices, while existing quiet retries and neutral delayed outage feedback remain unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-not-a-repo-muted",
  "sourcePr": 146,
  "archive": "openspec/changes/archive/2026-12-01-git-not-a-repo-muted/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-01-git-not-a-repo-muted/acceptance.md",
  "finalizedDate": "2026-12-01",
  "specBaseSha": "f0c9c17b21bf08fe1da42df739ab36f1cdae4417",
  "acceptanceScenarios": [
    "Both repository-absence messages use the ordinary muted body empty-state element with unchanged wording and no notice footer.",
    "Absence matches the normal empty-state styling, text anchor and padding in Open and Closed at 100% and 130% zoom.",
    "Genuine failures retain their red pinned notices, while existing quiet retries and neutral delayed outage feedback remain unchanged."
  ],
  "archiveDigest": "4b0625700122e1b4715b51c68a0d5c2b78484278bf9f9391a1ef31bb8dd5e969",
  "specDigest": "fb00c45773c9a6eea47b820cd89eca1765b9221a5bf356b3938ea3c3fc3c956e",
  "tasksDigest": "1bf49cd806f496047b879a4e871bf41d3096faad13360779e52d3fe34a63bc65",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
