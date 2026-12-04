# Proposal

## Why

Browser can remain unusable after an update or interrupted companion start even when Node and Edge/Chrome are installed. Startup currently discards the underlying failure and repeats a Requirements message instead of recovering safely.

## What Changes

- Recover proven stale Herdr Browser startup/control locks and safely reuse the existing private profile without deleting cookies or bookmarks.
- Retire only provably owned orphaned or outdated companions; retry bounded startup with backoff and a cookie-preserving normal-start fallback if restore blocks launch.
- Return sanitized cause codes and show one actual-cause message with Retry only after recovery is exhausted.
- Cover supported failure states with disposable fixtures and expose the actual cause on the affected GUI's next attempt; its real state is unreachable from pc2 and is not a prerequisite.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: safe automatic startup/update recovery and cause-specific final feedback.

## Impact

Browser service, profile ownership, launcher, startup UI and focused regression tests; `docs/BROWSER.md`. No native binary, personal browser, site bypass, bookmark/menu or title-model changes. Coordination with PR 184 keeps bookmark navigation and Requirements rendering with that worker.
