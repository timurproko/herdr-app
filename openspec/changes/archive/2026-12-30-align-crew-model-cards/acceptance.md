# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Coordinator contains only Model, Account and Effort. Blocked Auto points to Model and unrelated worker refusals keep their own messages.
- Launch edits preserve accepted backups, trying removal of Claude Auto before missing accounts only after an account refusal, with one revision-checked write at most.
- Compact model controls share Effort padding. Header marks, Model and wrapped controls align at the card inset at wide and narrow widths.
- Worker headers share leading monochrome marks and dividers. Not in use shows a muted singular or plural count without a dot.
- Creative work and other rules move independently with saved per-machine positions, preserving numeric priority and temporarily hidden slots.
- Intelligence opens with disabled cards and a rotating header Refresh icon, with no loading row shifting the page.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "align-crew-model-cards",
  "sourcePr": 233,
  "archive": "openspec/changes/archive/2026-12-30-align-crew-model-cards/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-align-crew-model-cards/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "6b355fb2975bcc8e6cc0437d602956c719033925",
  "acceptanceScenarios": [
    "Coordinator contains only Model, Account and Effort. Blocked Auto points to Model and unrelated worker refusals keep their own messages.",
    "Launch edits preserve accepted backups, trying removal of Claude Auto before missing accounts only after an account refusal, with one revision-checked write at most.",
    "Compact model controls share Effort padding. Header marks, Model and wrapped controls align at the card inset at wide and narrow widths.",
    "Worker headers share leading monochrome marks and dividers. Not in use shows a muted singular or plural count without a dot.",
    "Creative work and other rules move independently with saved per-machine positions, preserving numeric priority and temporarily hidden slots.",
    "Intelligence opens with disabled cards and a rotating header Refresh icon, with no loading row shifting the page."
  ],
  "archiveDigest": "4f4abe49008675755aee23ac7a423c171b3806bd660f3f745a5b41cca88bd84e",
  "specDigest": "fcb61fb1b1e171ee6ebd43c397fc67ca3dbde552acbbc85d81186c07549e428f",
  "tasksDigest": "1fbba3856bce8a7456ce1ae65efd49ed2c46f6c43fdabff9548a7f82a98cad7d",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
