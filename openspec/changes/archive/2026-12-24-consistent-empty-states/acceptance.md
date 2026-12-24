# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- Compact and roomy empty states share icon, title and hint colours and weights; only sizes and spacing differ.
- With no space open, Custom's main area shows the layers icon, No space open and the bound new-space key in ctrl-shift-n form.
- Opening a space returns the main area to its tabs and panes; the right sidebar suspension is unchanged.
- Spaces shows one No spaces yet below all machine headers only when every listed machine is connected and read.
- Spaces shows no empty state while a machine is loading, unlisted, disconnected or reconnecting, nor on the collapsed rail.
- Agents shows No agents yet with its icon and unchanged tooltip; no sidebar empty state carries a hint.
- Personal layout overrides recorded on the former tab block place still apply after it moves into the stack.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "consistent-empty-states",
  "sourcePr": 198,
  "archive": "openspec/changes/archive/2026-12-24-consistent-empty-states/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-24-consistent-empty-states/acceptance.md",
  "finalizedDate": "2026-12-24",
  "specBaseSha": "ef2b517c42da1b22c3380498fd9cb17508adefb1",
  "acceptanceScenarios": [
    "Compact and roomy empty states share icon, title and hint colours and weights; only sizes and spacing differ.",
    "With no space open, Custom's main area shows the layers icon, No space open and the bound new-space key in ctrl-shift-n form.",
    "Opening a space returns the main area to its tabs and panes; the right sidebar suspension is unchanged.",
    "Spaces shows one No spaces yet below all machine headers only when every listed machine is connected and read.",
    "Spaces shows no empty state while a machine is loading, unlisted, disconnected or reconnecting, nor on the collapsed rail.",
    "Agents shows No agents yet with its icon and unchanged tooltip; no sidebar empty state carries a hint.",
    "Personal layout overrides recorded on the former tab block place still apply after it moves into the stack."
  ],
  "archiveDigest": "21e8dc968dfec8037f88872383ec789cd3ac353525fa9191ac551bbb844bb66f",
  "specDigest": "827c2ffe040d2df13f1f4f3b7f24f5e90cf402967a41824ca5e6d3f4c61c1dca",
  "tasksDigest": "d7e20cadbd51f6f05d98bc7b8612cdcd908b58cc95218f98c2129586d20325c6",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
