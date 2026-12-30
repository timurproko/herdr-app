# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- The Settings gear and collapsed More trigger each show a single six-pixel accent dot in the same corner, pulsing with the sidebar opacity animation during explicit checks and active update runs.
- Scheduled checks and plugin discovery do not pulse. Closing Settings stops a stale manual checking flag from animating without hiding a running update.
- Completion, expiry or failure stops the pulse when no other operation is active. The dot stays steady for remaining availability and disappears once current.
- Menu and navigation markers still show availability only. Native App downloads have no separate progress flag, so readiness alone never starts a pulse.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "pulse-settings-update-dot",
  "sourcePr": 236,
  "archive": "openspec/changes/archive/2026-12-30-pulse-settings-update-dot/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-pulse-settings-update-dot/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "74b523d21373d570c926ffe5c2c43052ba6f170c",
  "acceptanceScenarios": [
    "The Settings gear and collapsed More trigger each show a single six-pixel accent dot in the same corner, pulsing with the sidebar opacity animation during explicit checks and active update runs.",
    "Scheduled checks and plugin discovery do not pulse. Closing Settings stops a stale manual checking flag from animating without hiding a running update.",
    "Completion, expiry or failure stops the pulse when no other operation is active. The dot stays steady for remaining availability and disappears once current.",
    "Menu and navigation markers still show availability only. Native App downloads have no separate progress flag, so readiness alone never starts a pulse."
  ],
  "archiveDigest": "400d751425695c728a83d9739e77ac326e7ed5bbdaeab6d62417d5daeacaad94",
  "specDigest": "7e5982395fc709781977e5a5141d82aec17bf3b154008f36b6a69b088e44fed3",
  "tasksDigest": "3c64b24202c6181c2ba6dc3bf045876eec1f97da4ab8e5cc1bbb28399c53bf4a",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
