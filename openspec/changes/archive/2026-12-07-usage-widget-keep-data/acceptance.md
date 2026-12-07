# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- The sidebar Usage widget keeps each pinned quota's last-known percentage through loading, stale, timed-out, failed, empty and paused refreshes.
- A pinned quota shows the --- placeholder only when it has never had a numeric value for that account and window.
- Saved per-machine Usage cache restores last-known widget values before the next collection after the view or app is recreated.
- Retained display history carries no reset grants or read provenance and never makes a report fresh or eligible for automatic reset.
- The Usage dialog keeps its strict freshness, Refresh required recovery and no-fabricated-refill behaviour unchanged.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "usage-widget-keep-data",
  "sourcePr": 189,
  "archive": "openspec/changes/archive/2026-12-07-usage-widget-keep-data/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-07-usage-widget-keep-data/acceptance.md",
  "finalizedDate": "2026-12-07",
  "specBaseSha": "62c33f234a44d72a0ad75eeadd76b5877015743f",
  "acceptanceScenarios": [
    "The sidebar Usage widget keeps each pinned quota's last-known percentage through loading, stale, timed-out, failed, empty and paused refreshes.",
    "A pinned quota shows the --- placeholder only when it has never had a numeric value for that account and window.",
    "Saved per-machine Usage cache restores last-known widget values before the next collection after the view or app is recreated.",
    "Retained display history carries no reset grants or read provenance and never makes a report fresh or eligible for automatic reset.",
    "The Usage dialog keeps its strict freshness, Refresh required recovery and no-fabricated-refill behaviour unchanged."
  ],
  "archiveDigest": "ad3d9ca0e21090dd0fd24a562d0edc23a6c78f04296a6334fe0b4c0feb127c3a",
  "specDigest": "8cb6aa100deb1d6eb098a96e3b6b2812cd7db64b30348ad5585ddf9f07018474",
  "tasksDigest": "61f091282c241ee4280a540e78ed0aa21327d36b755f69b7c5499956102528e7",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
