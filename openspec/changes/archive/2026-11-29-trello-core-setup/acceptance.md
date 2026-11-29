# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Core setup performs public identity preflight and worker binding/runtime rechecks while credential input remains pipe-only.
- Runtime, account, board, access and preparation actions stay target-bound; failed or uncertain Core work never replays through SSH.
- Each installed host keeps its own protected credentials and policy and contacts Trello without a desktop credential broker.
- Settings explains same-user token access and fresh-status recovery; elevated SSH and unsafe storage remain refused.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "trello-core-setup",
  "sourcePr": 131,
  "archive": "openspec/changes/archive/2026-11-29-trello-core-setup/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-29-trello-core-setup/acceptance.md",
  "finalizedDate": "2026-11-29",
  "specBaseSha": "c838883c305c8f3da8711a8c9f7a13f3b743f0f6",
  "acceptanceScenarios": [
    "Core setup performs public identity preflight and worker binding/runtime rechecks while credential input remains pipe-only.",
    "Runtime, account, board, access and preparation actions stay target-bound; failed or uncertain Core work never replays through SSH.",
    "Each installed host keeps its own protected credentials and policy and contacts Trello without a desktop credential broker.",
    "Settings explains same-user token access and fresh-status recovery; elevated SSH and unsafe storage remain refused."
  ],
  "archiveDigest": "72c05c39d083a5d2234f76da410095fd76ea94117313155c77b8fb2768353262",
  "specDigest": "8699c4824a83277e6b5d740d0f9e3c8d80b8b0ab50b12bbd238bda6e1e4ae196",
  "tasksDigest": "ab3abf0e650263c1c314887fe2db4dcd3d367105a75082fafb56e51e2e393197",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
