# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- A plain click on a pull request row opens its details dialog in Herdr; Ctrl/Cmd+click and the context menu still open the browser.
- The dialog shows the panel's facts at once and unknown values as unknown, never as passed or zero.
- The dialog reads GitHub once per opened pull request and again only when the panel sees its head, state or checks change.
- The merge-state block follows GitHub's merge state with its icon, headline, detail and button for every state in the design table.
- The merge button appears only with write permission, an allowed method, no merge queue and no push restriction.
- Merging needs an in-dialog confirmation naming the pull request, target branch and login, and uses the exact head shown.
- Coordinator rows without a fresh verified attachment show the panel facts and the link only, with no read and no merge.
- Only the confirmed merge writes to GitHub, never with admin bypass or auto-merge.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "pr-details-dialog",
  "sourcePr": 202,
  "archive": "openspec/changes/archive/2026-12-24-pr-details-dialog/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-pr-details-dialog/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "3d2155b0918f919a1648f10b2442cb94b16e3422",
  "acceptanceScenarios": [
    "A plain click on a pull request row opens its details dialog in Herdr; Ctrl/Cmd+click and the context menu still open the browser.",
    "The dialog shows the panel's facts at once and unknown values as unknown, never as passed or zero.",
    "The dialog reads GitHub once per opened pull request and again only when the panel sees its head, state or checks change.",
    "The merge-state block follows GitHub's merge state with its icon, headline, detail and button for every state in the design table.",
    "The merge button appears only with write permission, an allowed method, no merge queue and no push restriction.",
    "Merging needs an in-dialog confirmation naming the pull request, target branch and login, and uses the exact head shown.",
    "Coordinator rows without a fresh verified attachment show the panel facts and the link only, with no read and no merge.",
    "Only the confirmed merge writes to GitHub, never with admin bypass or auto-merge."
  ],
  "archiveDigest": "2b38eb5d76a85814617c3b4805cbf5f8cc7accd2c95d0812db3be4eacd0c25d8",
  "specDigest": "3c9ca7e56c8ca7e2427a100df75024b618db0b3eda6477e5370518530b946eec",
  "tasksDigest": "2d08c99d500df21d4c3c20015436b0ab1c6d52806ba0168cfffd7caecb92221a",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
