# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Unsafe optional Trello state cannot veto an otherwise valid full customization update or be overwritten to make it succeed.
- Owned legacy Windows Trello records and outputs migrate to protected user-only ACLs before use without changing secret contents or authority.
- Foreign ownership, deny ACEs, reparse points, hard links, unsafe shared chains and elevated SSH remain refused.
- Trello-only execution-host installation uses the same guarded migration without desktop credential copies.
- Settings uses a short actionable skip line and omits recovery and log-path paragraphs from failed update messages.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "update-blocked-trello-acl",
  "sourcePr": 136,
  "archive": "openspec/changes/archive/2026-11-29-update-blocked-trello-acl/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-29-update-blocked-trello-acl/acceptance.md",
  "finalizedDate": "2026-11-29",
  "specBaseSha": "59b2452df691503bdc0753a6533e0189bfdd0adb",
  "acceptanceScenarios": [
    "Unsafe optional Trello state cannot veto an otherwise valid full customization update or be overwritten to make it succeed.",
    "Owned legacy Windows Trello records and outputs migrate to protected user-only ACLs before use without changing secret contents or authority.",
    "Foreign ownership, deny ACEs, reparse points, hard links, unsafe shared chains and elevated SSH remain refused.",
    "Trello-only execution-host installation uses the same guarded migration without desktop credential copies.",
    "Settings uses a short actionable skip line and omits recovery and log-path paragraphs from failed update messages."
  ],
  "archiveDigest": "340f914fce75ea45818cc378bd45dc2ca6418d62475ce14edfdabcf613fccd96",
  "specDigest": "c645a85a9a7b0446d6277a7f1445a32827a84e90c7251a32ef753e306b4bc57c",
  "tasksDigest": "8c80c7de3cf27891b00165414b83410eae24e89ff2d67bd0dbbcb2e12d9ee22f",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
