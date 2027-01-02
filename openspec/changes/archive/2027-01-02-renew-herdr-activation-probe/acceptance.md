# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or, only when delivery policy permits it and repository auto-merge is enabled, personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds. The native auto-merge route does not apply to pull requests changing `.delivery/repo.json` or the repository skill catalog.

The maintainer integration decision accepts these scenarios:
- A run whose recorded probe predates the migration files publishes when a newer no-write probe of those files succeeded.
- With no such probe, a scheduled run runs the hosted no-write probe, writes nothing and finishes green.
- The recorded manual probe and the enable variable are still required; renewal never stands in for them.
- A run with refresh or version overrides and a stale probe fails, naming a plain default-branch run as the renewal.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "renew-herdr-activation-probe",
  "sourcePr": 249,
  "archive": "openspec/changes/archive/2027-01-02-renew-herdr-activation-probe/",
  "acceptanceManifest": "openspec/changes/archive/2027-01-02-renew-herdr-activation-probe/acceptance.md",
  "finalizedDate": "2027-01-02",
  "specBaseSha": "d8a8914320d67ae442d5f46ba113a8a8dc3e46c5",
  "acceptanceScenarios": [
    "A run whose recorded probe predates the migration files publishes when a newer no-write probe of those files succeeded.",
    "With no such probe, a scheduled run runs the hosted no-write probe, writes nothing and finishes green.",
    "The recorded manual probe and the enable variable are still required; renewal never stands in for them.",
    "A run with refresh or version overrides and a stale probe fails, naming a plain default-branch run as the renewal."
  ],
  "archiveDigest": "2dff8a1625e159a36c08ef3e5e0bf55455afa1342124cc7564a73dab34422680",
  "specDigest": "809c762ee803371fb4dc303aea4a14ddb0d2530086b10b160f1e73e9003767ce",
  "tasksDigest": "20d732ad516321686c099bfd325f1df7d9dd32d24bf526954a37df90d0f4250a",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
