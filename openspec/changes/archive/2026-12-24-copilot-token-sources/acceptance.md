# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- The Copilot card counts Copilot CLI, Infinitary, a1 and pi calls of the account on this computer and every connected computer
- Every source counts input without cache plus output, so the Copilot CLI no longer adds cached input to its total
- Infinitary days are counted once: daily roll-ups only for days before the oldest retained event, in the same time zone
- Infinitary, a1 and pi calls count for a login only through Infinitary's registry login or the computer's only Copilot login
- Complete token rows follow the divider with no line; otherwise one short status line names the first cause, amber when incomplete
- Every Copilot token tooltip is one short line, and an incomplete total shows its values with a plus
- Unknown replaces 0 for NULL or numeric CLI times, for a partial total of 0, and when credits show use without local records
- Each computer and worker reads with its own timeout outside the quota job, and the newest good read per worker is kept
- Token pins show the same account total under every computer, show --- whenever the card shows Unknown, and saved pins keep resolving

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "copilot-token-sources",
  "sourcePr": 207,
  "archive": "openspec/changes/archive/2026-12-24-copilot-token-sources/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-copilot-token-sources/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "e02df83c8564559fcfcf3024f69045aedf8b4e8f",
  "acceptanceScenarios": [
    "The Copilot card counts Copilot CLI, Infinitary, a1 and pi calls of the account on this computer and every connected computer",
    "Every source counts input without cache plus output, so the Copilot CLI no longer adds cached input to its total",
    "Infinitary days are counted once: daily roll-ups only for days before the oldest retained event, in the same time zone",
    "Infinitary, a1 and pi calls count for a login only through Infinitary's registry login or the computer's only Copilot login",
    "Complete token rows follow the divider with no line; otherwise one short status line names the first cause, amber when incomplete",
    "Every Copilot token tooltip is one short line, and an incomplete total shows its values with a plus",
    "Unknown replaces 0 for NULL or numeric CLI times, for a partial total of 0, and when credits show use without local records",
    "Each computer and worker reads with its own timeout outside the quota job, and the newest good read per worker is kept",
    "Token pins show the same account total under every computer, show --- whenever the card shows Unknown, and saved pins keep resolving"
  ],
  "archiveDigest": "bd8659f99b4ab5afc97ef3e2e8f396b5e075d5d48dcd6a5599aa34d18e77cf1e",
  "specDigest": "2fe68d13bf0f15c4172faac7a3793a846ff30cdc6ff334fc02e69fa175a14805",
  "tasksDigest": "fb46992e0c7a194aec485e841c1a345c814b0f90e808ff05aa1f33ff646cd61c",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
