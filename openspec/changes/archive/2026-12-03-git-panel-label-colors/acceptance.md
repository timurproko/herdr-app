# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Build, Review, Approved and Ready follow assigned managed labels and documented aliases, never inferred readiness from checks or review decisions.
- Assigned GitHub colours produce readable stage text with neutral fallback while the existing dark fill, fixed chip size and trailing alignment remain unchanged.
- Colour-only updates use existing routed PR refreshes and preserve last-good presentation through failures, cooldowns and obsolete replies without added label requests.
- Focused fixture coverage and paired disposable-host colour proof cover both zooms, with all started disposable App and Core processes stopped.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "git-panel-label-colors",
  "sourcePr": 165,
  "archive": "openspec/changes/archive/2026-12-03-git-panel-label-colors/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-03-git-panel-label-colors/acceptance.md",
  "finalizedDate": "2026-12-03",
  "specBaseSha": "7613d6a342e8b56b948c1d0cc56440e2db21f219",
  "acceptanceScenarios": [
    "Build, Review, Approved and Ready follow assigned managed labels and documented aliases, never inferred readiness from checks or review decisions.",
    "Assigned GitHub colours produce readable stage text with neutral fallback while the existing dark fill, fixed chip size and trailing alignment remain unchanged.",
    "Colour-only updates use existing routed PR refreshes and preserve last-good presentation through failures, cooldowns and obsolete replies without added label requests.",
    "Focused fixture coverage and paired disposable-host colour proof cover both zooms, with all started disposable App and Core processes stopped."
  ],
  "archiveDigest": "dcae592a7079403633b640f55eafc266ba68309a6d86a6608785d3ed25336f06",
  "specDigest": "0f30247124448ef0c151e36fe51923571058468421c413de6671a055cfa923a8",
  "tasksDigest": "0d1d366abe8099d5a701555357b5ab4e7792bd65404b3660ba452f69c7edb348",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
