# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Ordinary agents and Crew coordinators start after optional Trello preparation fails or returns obsolete or malformed capabilities.
- Required coordinator roles, execution targets and Claude account isolation still refuse invalid launches without ordinary or shared-account fallback.
- Refused Trello verification adds no launch capability, overwrites no foreign skills or modified launchers and never installs a missing runtime automatically.
- Startup and reload failures stay silent and retain only an allowlisted diagnostic code and timestamp without raw errors or credentials.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "trello-prep-nonblocking",
  "sourcePr": 122,
  "archive": "openspec/changes/archive/2026-11-28-trello-prep-nonblocking/",
  "acceptanceManifest": "openspec/changes/archive/2026-11-28-trello-prep-nonblocking/acceptance.md",
  "finalizedDate": "2026-11-28",
  "specBaseSha": "f57e14473f88302458717bb33f81843f693cc53c",
  "acceptanceScenarios": [
    "Ordinary agents and Crew coordinators start after optional Trello preparation fails or returns obsolete or malformed capabilities.",
    "Required coordinator roles, execution targets and Claude account isolation still refuse invalid launches without ordinary or shared-account fallback.",
    "Refused Trello verification adds no launch capability, overwrites no foreign skills or modified launchers and never installs a missing runtime automatically.",
    "Startup and reload failures stay silent and retain only an allowlisted diagnostic code and timestamp without raw errors or credentials."
  ],
  "archiveDigest": "d9acaed5dba925fad202a3c126e8a3b367968767a5fefd9a5ad7925d03736f00",
  "specDigest": "21e256f64072c31282569cbe7d645a059db47f42ae46a131493dd5a17462d93f",
  "tasksDigest": "2ac8b952214079632742453ddb25467a36b80515dc50a27efa4151ff7a210015",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
