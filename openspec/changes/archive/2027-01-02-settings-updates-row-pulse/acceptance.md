# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- The Updates row dot pulses while Herdr installs Core, a Custom update is launched or running, or a plugin batch runs.
- The dot stays steady when an update is only available, including during scheduled and explicit checks.
- The pulse ends when the run completes, fails or expires, and a managed Core never pulses it.
- The footer gear dot and the Updates row dot read the same shared running predicates.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "settings-updates-row-pulse",
  "sourcePr": 252,
  "archive": "openspec/changes/archive/2027-01-02-settings-updates-row-pulse/",
  "acceptanceManifest": "openspec/changes/archive/2027-01-02-settings-updates-row-pulse/acceptance.md",
  "finalizedDate": "2027-01-02",
  "specBaseSha": "0ce9f39bf506eea5f5b01be71cbd7882ce3f9494",
  "acceptanceScenarios": [
    "The Updates row dot pulses while Herdr installs Core, a Custom update is launched or running, or a plugin batch runs.",
    "The dot stays steady when an update is only available, including during scheduled and explicit checks.",
    "The pulse ends when the run completes, fails or expires, and a managed Core never pulses it.",
    "The footer gear dot and the Updates row dot read the same shared running predicates."
  ],
  "archiveDigest": "6a9a4c217ab609a4d8dfc294108df17f8451821e465081407fb9bb51998c2210",
  "specDigest": "c49749a35f51f80a3ed34d23f450efac0d77c469f1864b6b8319491135e68e05",
  "tasksDigest": "81573f164b33afc25cf254d2e870f17d1776df57344e78c747ab8ab262224098",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
