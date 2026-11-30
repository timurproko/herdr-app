# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Known Claude and Codex reset choices retain their saved selection when availability reaches zero or becomes unknown.
- Reset-type rows show muted current availability in the existing summary column; unknown counts are blank and selected totals are unchanged by zero availability.
- Zero-credit and unmapped selections submit no reset; later authoritative availability restores normal eligible evaluation without reselecting.
- Manual and automatic resets share authoritative quota and availability facts across the footer, open or later-opened dialog and Settings.
- Older in-flight replies cannot restore pre-reset account facts, and peer display data grants no automatic spending authority.
- Unrelated accounts, organization boundaries, pins and selections survive reconciliation; failed reads retain honest last-known treatment.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "usage-autoreset-rows",
  "sourcePr": 139,
  "archive": "openspec/changes/archive/2026-11-30-usage-autoreset-rows/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-30-usage-autoreset-rows/acceptance.md",
  "finalizedDate": "2026-11-30",
  "specBaseSha": "10191ec3383c5b0dea90e691d7040ae0ae346630",
  "acceptanceScenarios": [
    "Known Claude and Codex reset choices retain their saved selection when availability reaches zero or becomes unknown.",
    "Reset-type rows show muted current availability in the existing summary column; unknown counts are blank and selected totals are unchanged by zero availability.",
    "Zero-credit and unmapped selections submit no reset; later authoritative availability restores normal eligible evaluation without reselecting.",
    "Manual and automatic resets share authoritative quota and availability facts across the footer, open or later-opened dialog and Settings.",
    "Older in-flight replies cannot restore pre-reset account facts, and peer display data grants no automatic spending authority.",
    "Unrelated accounts, organization boundaries, pins and selections survive reconciliation; failed reads retain honest last-known treatment."
  ],
  "archiveDigest": "edf282dc89e8e50dadfdc127577c018aa2afc13b73c73336de1039498117a80d",
  "specDigest": "c179ebb552bb570ab6499010ca91d5f2a31db3ac2682d5d91278a468c9337411",
  "tasksDigest": "19a0828c29f8030e7ac6ca0180fa1b8ac68f62ee80db325556a288e977cdb8f9",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
