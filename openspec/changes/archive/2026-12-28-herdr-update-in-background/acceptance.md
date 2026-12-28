# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Closing or switching Settings during a plugin check or write leaves the same local-first batch running, with shared progress and final results when Updates reopens.
- An abandoned plugin batch releases its busy display within the owner bound; an obsolete owner cannot renew or dispatch, and a potentially running write still excludes a second writer on its machine.
- A background plugin failure uses the existing corner notification once while Settings is closed, and successful updates stay quiet.
- A confirmed herdr-custom launch or retry reaches its existing worker independently of the initiating Settings view, with native Herdr and herdr-core commands unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "herdr-update-in-background",
  "sourcePr": 222,
  "archive": "openspec/changes/archive/2026-12-28-herdr-update-in-background/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-28-herdr-update-in-background/acceptance.md",
  "finalizedDate": "2026-12-28",
  "specBaseSha": "8fe813a786d04a4e9c3a3353b55b758ee13a1bb8",
  "acceptanceScenarios": [
    "Closing or switching Settings during a plugin check or write leaves the same local-first batch running, with shared progress and final results when Updates reopens.",
    "An abandoned plugin batch releases its busy display within the owner bound; an obsolete owner cannot renew or dispatch, and a potentially running write still excludes a second writer on its machine.",
    "A background plugin failure uses the existing corner notification once while Settings is closed, and successful updates stay quiet.",
    "A confirmed herdr-custom launch or retry reaches its existing worker independently of the initiating Settings view, with native Herdr and herdr-core commands unchanged."
  ],
  "archiveDigest": "a0b75cef8528163dbfd9cae8b366baf40be5e78b56e7bcc9301c2ab9a7d85ff4",
  "specDigest": "805894ffb2b524767d4dad8b0eeb72bf85ee9b219eace86b08c8f59ef2993bc2",
  "tasksDigest": "cf82ffdb678f23ea9be5d333cea89fd79d26f7ce8c56e4963229b5acac39432a",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
