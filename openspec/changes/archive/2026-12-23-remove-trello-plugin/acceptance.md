# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Herdr builds and packages no Trello plugin, Settings page, private-action bridge or Trello CLI launcher output.
- New agent terminals start without sourcing a shell hook or setting BASH_ENV and HERDR_AGENT variables, even with a leftover bash-env file.
- The next ordinary deploy removes previously owned Trello runtime and mod files while keeping personal files.
- Older rollback records with Trello launcher fields and saved Trello plugin settings load without errors and are ignored.
- Update feedback no longer reports a Trello skip, and README and docs no longer describe the Trello plugin.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "remove-trello-plugin",
  "sourcePr": 195,
  "archive": "openspec/changes/archive/2026-12-23-remove-trello-plugin/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-23-remove-trello-plugin/acceptance.md",
  "finalizedDate": "2026-12-23",
  "specBaseSha": "0ae7be3b87e5421d5dfaf61acab195ae6a8859cd",
  "acceptanceScenarios": [
    "Herdr builds and packages no Trello plugin, Settings page, private-action bridge or Trello CLI launcher output.",
    "New agent terminals start without sourcing a shell hook or setting BASH_ENV and HERDR_AGENT variables, even with a leftover bash-env file.",
    "The next ordinary deploy removes previously owned Trello runtime and mod files while keeping personal files.",
    "Older rollback records with Trello launcher fields and saved Trello plugin settings load without errors and are ignored.",
    "Update feedback no longer reports a Trello skip, and README and docs no longer describe the Trello plugin."
  ],
  "archiveDigest": "8c23ccea2724a1c9091cfa32f000541743aad4a36a3dc646b93b4c5e5e456996",
  "specDigest": "534931ea6c87a368d6bf5c40d8dd371a09524ce741ddf7504c3103ec80c99452",
  "tasksDigest": "a17cfca77cc14451e3a3eed8aa77a95ccea6a4c3f800acad9e47f0de49408fd5",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
