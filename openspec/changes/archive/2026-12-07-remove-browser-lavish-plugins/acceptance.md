# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- The build packages no custom-browser, custom-browser-bookmarks or custom-lavish mod and no browser or lavish service files.
- Settings lists no Browser or Lavish plugin; Files, Git, Trello, Crew, Usage and the other plugins are unchanged.
- The right sidebar layout holds only Files and Git, and tabs, panes and the status bar carry no Browser-specific title, icon or FPS logic.
- Generic plugin extension points, archived OpenSpec changes and the external agent tool recommendations in Crew are kept.
- The browser-tabs and lavish-review specifications lose all requirements, and plugin-integrations no longer names Browser or Bookmarks.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "remove-browser-lavish-plugins",
  "sourcePr": 188,
  "archive": "openspec/changes/archive/2026-12-07-remove-browser-lavish-plugins/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-07-remove-browser-lavish-plugins/acceptance.md",
  "finalizedDate": "2026-12-07",
  "specBaseSha": "7c34b846c53a7759c4c54208ee7893b5509a8d6b",
  "acceptanceScenarios": [
    "The build packages no custom-browser, custom-browser-bookmarks or custom-lavish mod and no browser or lavish service files.",
    "Settings lists no Browser or Lavish plugin; Files, Git, Trello, Crew, Usage and the other plugins are unchanged.",
    "The right sidebar layout holds only Files and Git, and tabs, panes and the status bar carry no Browser-specific title, icon or FPS logic.",
    "Generic plugin extension points, archived OpenSpec changes and the external agent tool recommendations in Crew are kept.",
    "The browser-tabs and lavish-review specifications lose all requirements, and plugin-integrations no longer names Browser or Bookmarks."
  ],
  "archiveDigest": "7e8bf2121cbe208147844a123165e02f1b668e7ccb10d6237808230e62a9109a",
  "specDigest": "0dfafe06404f46475bb93e7f7bdec69f43a5b8eea3bb6a5137e3b1d15a0161d4",
  "tasksDigest": "75f3371ee8f4d25f91ee99c5577bb31b2432abba5677f3c5c3d532d0c3b21238",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
