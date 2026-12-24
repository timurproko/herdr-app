# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Claude, Codex and Copilot cards with several accounts show account tabs directly under the card header, with no bottom dropdown.
- A provider with one named account shows its label in the same strip slot over the hairline, bright, with no underline, dot or interaction.
- Choosing an account tab only changes the shown account, is remembered per machine and never switches a login.
- A hidden account that needs a sign-in or a refresh keeps a small dot on its tab, and its tooltip names the reason.
- Several Codex or Copilot logins share one card, and saved pins and the saved card order still apply after the merge.
- Long account labels truncate with a tooltip and the tab strip scrolls sideways instead of wrapping.
- Usage cards have no per-provider refresh, and Refresh usage and Refresh required ask every provider and account.
- The Codex card shows no Credits balance, including from saved last-known reports, while Copilot keeps its AI credits.
- With two or more cards each card shows a quiet drag grip in its header, and a single card shows none.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "usage-account-tabs",
  "sourcePr": 199,
  "archive": "openspec/changes/archive/2026-12-24-usage-account-tabs/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-usage-account-tabs/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "ef2b517c42da1b22c3380498fd9cb17508adefb1",
  "acceptanceScenarios": [
    "Claude, Codex and Copilot cards with several accounts show account tabs directly under the card header, with no bottom dropdown.",
    "A provider with one named account shows its label in the same strip slot over the hairline, bright, with no underline, dot or interaction.",
    "Choosing an account tab only changes the shown account, is remembered per machine and never switches a login.",
    "A hidden account that needs a sign-in or a refresh keeps a small dot on its tab, and its tooltip names the reason.",
    "Several Codex or Copilot logins share one card, and saved pins and the saved card order still apply after the merge.",
    "Long account labels truncate with a tooltip and the tab strip scrolls sideways instead of wrapping.",
    "Usage cards have no per-provider refresh, and Refresh usage and Refresh required ask every provider and account.",
    "The Codex card shows no Credits balance, including from saved last-known reports, while Copilot keeps its AI credits.",
    "With two or more cards each card shows a quiet drag grip in its header, and a single card shows none."
  ],
  "archiveDigest": "3ce73f873b99f51741388f8424a331a6702f2fe9bffe108f62af8414081ccd40",
  "specDigest": "72ea9459eec0b7f60e5ba490de074750b643ec5afdb4e01823377523be96fc27",
  "tasksDigest": "424fe68ed84acb98718ef4bdd70f566e545dff23a42dff616bd60c437ab15cb6",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
