# Proposal

## Why

Disposable Edge 158 evidence confirms that Browser already shares and retains persistent cookies and localStorage, but closing its last tab stops Chromium and loses session cookies. Preserve ordinary browser-session cookies with normal session-restore semantics and provide explicit retention/clear controls, without claiming to fix site-imposed verification.

## What Changes

- Keep the existing `data/browser/profile` in place, enabling normal Chromium session restore so a clean last-tab/service restart can retain session cookies as well as persistent cookies/site storage.
- Retain current bounded process/tab/lease shutdown rather than keep an idle browser alive; cap ordinary disk/media cache and discard startup-restored page targets before exposing pages.
- Add default-on **Keep cookies and site data** and confirmed **Clear browsing data** in Browser's existing Settings disclosure beside Default search engine. Off uses a disposable session-shared profile, never the saved profile.
- Serialize only privacy operations versus startup/acquisition, stop the exact existing companion before changing mode/clearing, and reject stale/uncertain operations without replay.
- Document baseline and final local-server evidence for persistent cookies, session cookies and localStorage; preserve GUI-local behavior in remote spaces.
- Drop the rejected general ownership/window-lease/engine/migration redesign. Existing persistent data requires no migration, headed PR 172 remains independent, and frame/Quality/input behavior is unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: ordinary session-cookie continuity and local retention/clear controls with truthful persistence limits.

## Impact

Browser service launch/shutdown and a narrow profile-control helper, Browser plugin declaration/control adapter, generic Settings operational-action/confirmation support, packaging mappings and focused local fixture/UI tests. No personal-profile access, native binaries, headless/fingerprint changes, challenge solving, Google automation or automatic desktop restart.
