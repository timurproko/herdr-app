# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- Browser exposes a standard collapsible Settings section with a right-aligned Default search engine dropdown and five fixed choices.
- Google is the default, and an explicitly chosen engine persists across Settings reopening, plugin toggles and app restart.
- Already-open Browser tabs read the latest choice on their next search without navigating or reloading when the setting changes.
- Search queries are fully encoded; existing direct URL, domain, localhost-port and unsupported-address handling is unchanged.
- Missing, malformed and unknown engine choices fall back to Google without rewriting unrelated plugin or display preferences.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "browser-search-engine",
  "sourcePr": 175,
  "archive": "openspec/changes/archive/2026-12-04-browser-search-engine/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-04-browser-search-engine/acceptance.md",
  "finalizedDate": "2026-12-04",
  "specBaseSha": "8eeef7ed29097e4e5eab25d6f7cd4e048382899d",
  "acceptanceScenarios": [
    "Browser exposes a standard collapsible Settings section with a right-aligned Default search engine dropdown and five fixed choices.",
    "Google is the default, and an explicitly chosen engine persists across Settings reopening, plugin toggles and app restart.",
    "Already-open Browser tabs read the latest choice on their next search without navigating or reloading when the setting changes.",
    "Search queries are fully encoded; existing direct URL, domain, localhost-port and unsupported-address handling is unchanged.",
    "Missing, malformed and unknown engine choices fall back to Google without rewriting unrelated plugin or display preferences."
  ],
  "archiveDigest": "cc9f998dc9d73a3659c0eb7638c3c6915ba0b2931c92edc558558e718ff321f7",
  "specDigest": "a3dc7d9ef87c849d1ed20300df3c9891e04280ce60f39c18513d38aef8218bec",
  "tasksDigest": "7669fc1a80ac107f422a0976696777686cfb282b0ad6d58033f71c0cc7856c01",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
