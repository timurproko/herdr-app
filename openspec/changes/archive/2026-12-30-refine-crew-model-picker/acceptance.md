# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Saved Coordinator modes retain their captions and behavior but are not selectable results. The card sits below the plain heading.
- Plain searches with results omit the custom row. Unmatched text and unlisted qualified IDs remain usable without bypassing eligibility.
- A worker replacement changes only the chosen row. Unchanged choices cannot be accepted and unsupported effort falls back to Auto.
- Worker adds show visible checkboxes and a count, preserve checks across searches and append only new models in check order. Space toggles once and Enter accepts.
- Tier and rule rows keep the shared gap and one trailing pencil at both widths. Fresh provider labels reveal no full email addresses.
- The rule pencil follows its title. Delete retains confirmation and the rule editor's Apply changes only the draft.
- Successful writes and no-op saves reread the home and clear the footer silently. Stale and uncertain outcomes keep recovery feedback.
- Pending cards show placeholders or the machine's last confirmed choices without allowing edits. Parallel passive reads reuse the first inspection and require matching revisions.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "refine-crew-model-picker",
  "sourcePr": 231,
  "archive": "openspec/changes/archive/2026-12-30-refine-crew-model-picker/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-30-refine-crew-model-picker/acceptance.md",
  "finalizedDate": "2026-12-30",
  "specBaseSha": "26d14d2143bf8787267ee08bc11523263c6fd73b",
  "acceptanceScenarios": [
    "Saved Coordinator modes retain their captions and behavior but are not selectable results. The card sits below the plain heading.",
    "Plain searches with results omit the custom row. Unmatched text and unlisted qualified IDs remain usable without bypassing eligibility.",
    "A worker replacement changes only the chosen row. Unchanged choices cannot be accepted and unsupported effort falls back to Auto.",
    "Worker adds show visible checkboxes and a count, preserve checks across searches and append only new models in check order. Space toggles once and Enter accepts.",
    "Tier and rule rows keep the shared gap and one trailing pencil at both widths. Fresh provider labels reveal no full email addresses.",
    "The rule pencil follows its title. Delete retains confirmation and the rule editor's Apply changes only the draft.",
    "Successful writes and no-op saves reread the home and clear the footer silently. Stale and uncertain outcomes keep recovery feedback.",
    "Pending cards show placeholders or the machine's last confirmed choices without allowing edits. Parallel passive reads reuse the first inspection and require matching revisions."
  ],
  "archiveDigest": "f391a5f4c6b31da20a36d38266cae81b553c5ac7a96e6c4ac58528b86ba5d4a6",
  "specDigest": "1a4ee59e1d96b9045ab792676421756f3f5ea8dce00747ed6fb71fa893a5e75a",
  "tasksDigest": "ec00175b43978abc73d29c34366053b67e0f6c9a1b77b2635f2583b96fa7f3d6",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
