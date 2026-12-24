# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- A Usage card with two or more accounts lets a tab be dragged sideways; a click still selects and a one-account card is unchanged.
- The account order is saved per machine and provider by report ID, bounded and validated, and survives restart and refresh.
- A new account joins at the end and an absent account keeps its place between its old neighbours, also after a reorder.
- Reordering never changes the shown account, writes no account choice and leaves Automatic Claude account on.
- Escape, leaving the strip or a press elsewhere cancels a tab drag, and Escape then does not close the dialog.
- A tab drag never moves the card and a card drag never moves a tab; an overflowing strip scrolls at its edges.
- The sidebar widget lists pins by card order, then tab order, then card rows, with Copilot token periods last.
- Pins of a missing account keep its rank in the fixed order Session, Weekly, then the rest.
- The full widget, its narrow fallback and its hover list share that order and update at once after a drop.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "usage-account-tab-order",
  "sourcePr": 203,
  "archive": "openspec/changes/archive/2026-12-24-usage-account-tab-order/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-usage-account-tab-order/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "6f2bfad4d041aabd0b5b7c8a993c4e346e432624",
  "acceptanceScenarios": [
    "A Usage card with two or more accounts lets a tab be dragged sideways; a click still selects and a one-account card is unchanged.",
    "The account order is saved per machine and provider by report ID, bounded and validated, and survives restart and refresh.",
    "A new account joins at the end and an absent account keeps its place between its old neighbours, also after a reorder.",
    "Reordering never changes the shown account, writes no account choice and leaves Automatic Claude account on.",
    "Escape, leaving the strip or a press elsewhere cancels a tab drag, and Escape then does not close the dialog.",
    "A tab drag never moves the card and a card drag never moves a tab; an overflowing strip scrolls at its edges.",
    "The sidebar widget lists pins by card order, then tab order, then card rows, with Copilot token periods last.",
    "Pins of a missing account keep its rank in the fixed order Session, Weekly, then the rest.",
    "The full widget, its narrow fallback and its hover list share that order and update at once after a drop."
  ],
  "archiveDigest": "508845a34c997fe9422e68340e6004de8bf65e9e7c33231d4e9caf04f8bbd209",
  "specDigest": "a1adb332de480e173f6b18d4a48f04a5a067725409cb180f39e6a2c3a9f2c6e1",
  "tasksDigest": "95118dbd2bd7cef5e707864274fb43841b3635da6ebf5a64d65c5eef6667a23d",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
