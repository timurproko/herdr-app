# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- The Copilot card shows Today, Last 7 days and Last 30 days as compact Copilot CLI tokens with pins and no bar.
- Every collection reads the machine's own Copilot CLI store read-only, also when quota reports are reused, held or failed.
- Periods are local calendar days that include today, and values from before local midnight show as unknown.
- No number appears with several logins, an enterprise login, an environment GitHub token or another GitHub host.
- Calls without Copilot billing data are left out of every total and counted in the hover text.
- A pinned period shows only the Copilot icon and compact value in the widget, with the period and exact number in the hover.
- Missing, unreadable or changed stores and Node without built-in SQLite show unknown, never zero.
- Existing percentage pins and the Copilot AI credits row and reset line are unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "copilot-token-periods",
  "sourcePr": 200,
  "archive": "openspec/changes/archive/2026-12-24-copilot-token-periods/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-copilot-token-periods/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "3d2155b0918f919a1648f10b2442cb94b16e3422",
  "acceptanceScenarios": [
    "The Copilot card shows Today, Last 7 days and Last 30 days as compact Copilot CLI tokens with pins and no bar.",
    "Every collection reads the machine's own Copilot CLI store read-only, also when quota reports are reused, held or failed.",
    "Periods are local calendar days that include today, and values from before local midnight show as unknown.",
    "No number appears with several logins, an enterprise login, an environment GitHub token or another GitHub host.",
    "Calls without Copilot billing data are left out of every total and counted in the hover text.",
    "A pinned period shows only the Copilot icon and compact value in the widget, with the period and exact number in the hover.",
    "Missing, unreadable or changed stores and Node without built-in SQLite show unknown, never zero.",
    "Existing percentage pins and the Copilot AI credits row and reset line are unchanged."
  ],
  "archiveDigest": "e9de9ed25a0a3d27c3cad9972b224421be6ece13ae5487842c385b87d04da94b",
  "specDigest": "5c18aa51254482da42f61601fda02bce6d98681582541a8f7564672c2654882e",
  "tasksDigest": "a4cd865c38c10f25546ba00e82066bd5f99058a74fcb36a6888535fa5cd37efd",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
