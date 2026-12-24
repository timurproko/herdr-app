# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Git pull request rows show no stage, verdict or GitHub label chips, keep tasks and checks, and stay 74 pixels high.
- Pull request reads request no labels or review decision, and labeled or unlabeled webhook events start no refresh.
- The row menu offers Open related agent for the build owner and Open reviewer for a live linked reviewer, both rechecked when chosen.
- Hovering a pull request row tints its live builder and reviewers in the Agents panel, with the selected-hover blend on a focused agent.
- Hovering an agent tints its pull request row in Git, including the pinned row, coordinator rows and a folded repository header.
- Ended, disconnected and unlinked agents are never tinted, and an agent that ends while hovered loses the tint at once.
- With the Git plugin off or its panel closed, the Agents panel looks and behaves as before and agent hover writes nothing.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "pr-agent-hover",
  "sourcePr": 201,
  "archive": "openspec/changes/archive/2026-12-24-pr-agent-hover/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-pr-agent-hover/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "6f2bfad4d041aabd0b5b7c8a993c4e346e432624",
  "acceptanceScenarios": [
    "Git pull request rows show no stage, verdict or GitHub label chips, keep tasks and checks, and stay 74 pixels high.",
    "Pull request reads request no labels or review decision, and labeled or unlabeled webhook events start no refresh.",
    "The row menu offers Open related agent for the build owner and Open reviewer for a live linked reviewer, both rechecked when chosen.",
    "Hovering a pull request row tints its live builder and reviewers in the Agents panel, with the selected-hover blend on a focused agent.",
    "Hovering an agent tints its pull request row in Git, including the pinned row, coordinator rows and a folded repository header.",
    "Ended, disconnected and unlinked agents are never tinted, and an agent that ends while hovered loses the tint at once.",
    "With the Git plugin off or its panel closed, the Agents panel looks and behaves as before and agent hover writes nothing."
  ],
  "archiveDigest": "759caee21364204b9c5e427c5997ac24c18a9c83db55474983124c0b890ad46f",
  "specDigest": "d763f5c5c1f00022f43741737b876788ace6c6255a520ec21510829909e481df",
  "tasksDigest": "4c3031b0d30a2c58bb874ab9be3c1c660699125051bb95d147d4ece584050785",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
