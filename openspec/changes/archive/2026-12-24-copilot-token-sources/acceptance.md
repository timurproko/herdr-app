# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- The Copilot card counts Copilot CLI, Infinitary, a1 and pi calls of the account on this computer and every connected computer
- Every source counts input without cache plus output, so the Copilot CLI no longer adds cached input to its total
- Infinitary days are counted once: daily roll-ups only for days before the oldest retained event, in the same time zone
- Infinitary, a1 and pi calls count for a login only through Infinitary's registry login or the computer's only Copilot login
- The scope line reads Copilot tools on N computers, and an incomplete total says so in view and shows values with a plus
- Unknown replaces 0 for NULL or numeric CLI times, for a partial total of 0, and when credits show use without local records
- Each computer and worker reads with its own timeout outside the quota job, and the newest good read per worker is kept
- Token pins show the same account total under every computer, and saved token pins keep resolving

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "copilot-token-sources",
  "sourcePr": 207,
  "archive": "openspec/changes/archive/2026-12-24-copilot-token-sources/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-copilot-token-sources/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "ed4e1af098b8c1ea01a6dcaec2e2667140279a7c",
  "acceptanceScenarios": [
    "The Copilot card counts Copilot CLI, Infinitary, a1 and pi calls of the account on this computer and every connected computer",
    "Every source counts input without cache plus output, so the Copilot CLI no longer adds cached input to its total",
    "Infinitary days are counted once: daily roll-ups only for days before the oldest retained event, in the same time zone",
    "Infinitary, a1 and pi calls count for a login only through Infinitary's registry login or the computer's only Copilot login",
    "The scope line reads Copilot tools on N computers, and an incomplete total says so in view and shows values with a plus",
    "Unknown replaces 0 for NULL or numeric CLI times, for a partial total of 0, and when credits show use without local records",
    "Each computer and worker reads with its own timeout outside the quota job, and the newest good read per worker is kept",
    "Token pins show the same account total under every computer, and saved token pins keep resolving"
  ],
  "archiveDigest": "094b5a6366274c988775201f528101fbd01da8c75ba8689623fcf6caabad765f",
  "specDigest": "6818f92dfd179ae89ca0713849a13bc534f13110368c03c1d52d9fcf3e877c5d",
  "tasksDigest": "b5e6791e410944992deeb42b926cd19a3df968f3ee43bc6e5bb537319fd9cfec",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
