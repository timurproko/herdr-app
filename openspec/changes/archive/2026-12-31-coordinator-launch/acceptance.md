# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- With Crew enabled, Coordinator appears above Terminal in + and Start, and focused C launches on the active space’s machine without using profile arguments.
- Intelligence lists installed CLIs once, uses Crew’s model and effort verdicts, reports omitted models and saves the chosen profile only on Apply.
- A named preference starts directly after validation. Auto, backups and changed choices require confirmation; an unusable plan opens Intelligence for repair.
- The Crew settings link and sidebar open the same Intelligence page. Legacy profile flags, order and account data remain intact without the old controls.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "coordinator-launch",
  "sourcePr": 237,
  "archive": "openspec/changes/archive/2026-12-31-coordinator-launch/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-31-coordinator-launch/acceptance.md",
  "finalizedDate": "2026-12-31",
  "specBaseSha": "edf87b8a678982611240f77cf0a166913920d109",
  "acceptanceScenarios": [
    "With Crew enabled, Coordinator appears above Terminal in + and Start, and focused C launches on the active space’s machine without using profile arguments.",
    "Intelligence lists installed CLIs once, uses Crew’s model and effort verdicts, reports omitted models and saves the chosen profile only on Apply.",
    "A named preference starts directly after validation. Auto, backups and changed choices require confirmation; an unusable plan opens Intelligence for repair.",
    "The Crew settings link and sidebar open the same Intelligence page. Legacy profile flags, order and account data remain intact without the old controls."
  ],
  "archiveDigest": "591b970594b3517bfba597b77ab9fb9ba8f873f80465b84991b3d244bce16181",
  "specDigest": "3d2c7746270b39f272bb86472c5fbfa491bb799e0c80be1bf7ead545a6269c89",
  "tasksDigest": "2f103a7244bbe43e7235bd4de0b6705cb7a7e61aa382336a7c9c77e90a4e356b",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
