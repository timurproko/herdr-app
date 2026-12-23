# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- A selected agent's Git options menu offers Current scope and All scopes under Show pull requests for, using the existing menu rows and icons.
- One stored choice drives both views: a choice made with the coordinator selected is checked and applied when an agent is selected, and the reverse.
- With Current scope, a selected agent shows only its own pull request, or the per-tab empty text when it has none.
- With All scopes, a selected agent shows its repository-wide list with its own pull request pinned, without a new read when the list is warm.
- A plain shell with no agent keeps only Collapse all or Expand all and the ordinary repository list.
- A waiting coordinator whose provisional scope churns leaves Loading within one minute with the refresh-to-retry notice.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "agent-git-scope-sync",
  "sourcePr": 196,
  "archive": "openspec/changes/archive/2026-12-23-agent-git-scope-sync/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-23-agent-git-scope-sync/acceptance.md",
  "finalizedDate": "2026-12-23",
  "specBaseSha": "264041588b4713abb8d6de3a36d2934cfcb2355b",
  "acceptanceScenarios": [
    "A selected agent's Git options menu offers Current scope and All scopes under Show pull requests for, using the existing menu rows and icons.",
    "One stored choice drives both views: a choice made with the coordinator selected is checked and applied when an agent is selected, and the reverse.",
    "With Current scope, a selected agent shows only its own pull request, or the per-tab empty text when it has none.",
    "With All scopes, a selected agent shows its repository-wide list with its own pull request pinned, without a new read when the list is warm.",
    "A plain shell with no agent keeps only Collapse all or Expand all and the ordinary repository list.",
    "A waiting coordinator whose provisional scope churns leaves Loading within one minute with the refresh-to-retry notice."
  ],
  "archiveDigest": "8af0b95e9036c3f0a9ee29210ed7d3f8418a9f3dc9efde08b153e2b67da66d22",
  "specDigest": "5f3aaf5e44b65aefa1c91b8ff73f6564978571579c29dfd3f10422a32f22ddb5",
  "tasksDigest": "e616dabe14377ab0bd9fba394b6428b23fe48ace4f135563acf8fdc2971292d2",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
