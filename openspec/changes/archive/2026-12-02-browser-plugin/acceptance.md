# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Browser defaults off and opens central tabs from the palette and plus menu after explicit enablement.
- The GUI-local companion uses private CDP transport and app-home storage without MCP or agent configuration changes.
- Browser frames and pending work are bounded, with owned-session cleanup on close, disablement and lease expiry.
- Tabs show measured published-frame FPS with no artificial frame gap and documented host blanking and input limits.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "browser-plugin",
  "sourcePr": 159,
  "archive": "openspec/changes/archive/2026-12-02-browser-plugin/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-02-browser-plugin/acceptance.md",
  "finalizedDate": "2026-12-02",
  "specBaseSha": "fc546c646986ab963f8c6d0ccf6e8c9b73bfc05c",
  "acceptanceScenarios": [
    "Browser defaults off and opens central tabs from the palette and plus menu after explicit enablement.",
    "The GUI-local companion uses private CDP transport and app-home storage without MCP or agent configuration changes.",
    "Browser frames and pending work are bounded, with owned-session cleanup on close, disablement and lease expiry.",
    "Tabs show measured published-frame FPS with no artificial frame gap and documented host blanking and input limits."
  ],
  "archiveDigest": "3b70578ab445fc567ad6cead76d4f1d5df0d15faac994c50ebf01d8534f2abcf",
  "specDigest": "4a81ae662b100ca65c939cbc4295647af82f28e3d8f629ee1ef5958f0e5db34f",
  "tasksDigest": "a94f37e25981a810e71bf5573561ccc9fa22d5eeb43a5a812eaeac23ad4db4fc",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
