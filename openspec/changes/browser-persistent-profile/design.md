# Design

## Context

The coordinator rejected the first plan's unnecessary ownership/migration redesign and authorized this evidence-driven reduced scope plus implementation. Existing source uses one `data/browser/profile`, ordinary default-context page targets, no incognito context and no profile deletion on tab/service close. Release closes the last target, stops the companion/browser and removes only runtime state/frames. Deployment maps runtime/mod files, not browser data. Quality/zoom use capture/emulation and bounded display preferences, not profile selection/removal.

Disposable actual-companion evidence on Edge 158.0.4370.45:

| Transition | Persistent HttpOnly cookie | Session HttpOnly cookie (no Expires/Max-Age) | localStorage |
| --- | --- | --- | --- |
| New B while A remains | retained | retained | retained |
| A closed, C opened while B remains | retained | retained | retained |
| All tabs closed; actual worker/browser PIDs exit and restart | retained | lost | retained |
| App lifecycle disable/companion restart | retained | lost | retained |

A separate real-browser probe with the normal `--restore-last-session` option retained both cookie kinds after closing the fixture target and clean browser restart. Evidence and shutdown receipts live outside source in this task's private folder. No person's app home or Google was accessed. The exact cause of the person's Google challenge is not proven. For the live-companion new-tab case, no storage loss was reproduced: repeated verification is site policy (potentially cookie expiry, network/IP reputation or headless detection), not a demonstrated missing persistent profile. A session cookie loss on companion restart is a real independently demonstrated gap; Google's particular cookie contents/type were not inspected.

Parked PR 172's design was read at `898ba36a0e2509727247ad0fa9e820a486e00083`; no code/dependency is taken. Keep its useful principle of graceful flush and honest site evidence, not its headed launcher or ownership expansion.

## Goals / Non-Goals

**Goals:** normal session restore in the existing profile, bounded resources, two local Settings privacy controls, deterministic cookie/storage evidence, narrow privacy-operation serialization.

**Non-goals:** general owner/window lease redesign, engine pinning or profile migration, headed launch, frame/pacing/input changes, personal cookies/import, site contact/challenge solving or claims that storage fixes headless/network reputation.

## Decisions

### Session restore instead of an idle app-lifetime browser

Add Chromium's ordinary `--restore-last-session` for retained mode. Keep last-tab shutdown and 45-second abandonment lease, avoiding idle browser CPU/RAM and a second app-liveness protocol. Keep existing private pipe/real identity. At startup close restored page targets before page acquisition, so old pages are not exposed as new Herdr tabs or captured; normal browser restore may briefly load crash-restored pages before closure. Do not replay old UI navigation or input. Tests cover new session identity, clean restart, cookie types and localStorage. Browser-managed cookie expiry/deletion and crash-durability limits remain; this is not injected cookies or a manufactured clearance.

Set ordinary 128 MiB disk/32 MiB media cache budgets. They are browser cache hints, not a hard cap on site storage/whole profile. Preserve all durable data across deployment revision and Quality/zoom changes; document source audit and fixture proof separately from real native app proof.

### Local profile policy and minimal privacy control

Retain `data/browser/profile` unchanged; no copying, migration or new engine policy. Add a versioned GUI-local policy record under `data/browser/`, default `keep: true`, with a revision for stale Settings actions. Off launches a new `data/browser/sessions/<owner>` directory per companion session, shared by its pages, without session restore. Only after proven owned exit remove that disposable directory. Off does not read/write the dormant persistent profile; switching on restores saved state. Clear removes both dedicated persistent data and any current/proven-owned disposable session. It preserves search/display choices, plugin enablement and the keep-data mode. No profile data is portable or routed to selected remote machines.

Reuse existing owner/companion safety and add only a short exclusive control transaction around start versus mode/clear. Startup and acquisition refuse while maintenance holds the transaction. A confirmed control command captures policy revision, asks the authenticated exact companion to stop, waits for its existing ownership cleanup/proven process exit and only then resets the fixed owned directory or commits mode. Uncertain live ownership refuses without killing by name, deleting Chromium locks or forcing a second owner. Unknown policy, unsafe path/redirection or interrupted cleanup is an error, never a successful clear. Ordinary delete is not secure erase. Only metadata IO may retry; destructive actions/input never automatically replay.

A browser is not started merely to check/change policy or clear. The control response commits acknowledged policy only. The next explicit Browser open uses that policy. Browser views receive retirement and require an explicit reconnect; no terminals/other panes/desktop are restarted. Mode change confirmation explains session interruption and dormant saved data. Clear confirmation explains sign-out and interruption of Browser pages across this app home, including another window; the broad multi-window lease rewrite remains out of scope.

### Shared Settings controls, not Browser-specific drawing

Use the existing advanced Settings block. Keep Default search engine unchanged. Add one live toggle whose checked state comes from the worker check and commits only after acknowledgement, plus a generic `settingsActions` declaration for a confirmed Clear browsing data operation. Extend generic confirmation support for live setters using existing `runFixes` machinery, busy/stale-context guards and shared row/button styling. No saved action-value setting and no Browser wording in the generic renderer. Cancel/Escape does nothing. Remote machine selection never changes this operation's GUI-local route.

### Targeted validation

Preserve the baseline three-data-type/transition table in docs. Add a repeatable real-companion local HTTP fixture using a disposable home: set persistent/session HttpOnly cookies server-side and localStorage in A, read in B, close A/reopen while B remains, close all and observe exact worker/browser exit, restart service, then normal lifecycle restart. Exercise supported Quality/zoom changes and assert the profile path/data remain. A revision/deployment audit must show browser data is not an output/cleanup target; do not claim source audit is native update execution.

Final fixture additionally covers Clear accepted/cancelled UI behavior, off within-session sharing versus next-session loss, switching on retaining dormant data, unknown policy/link refusal and stale revisions. Cookie/site fixture scripts are test-only, not a production evaluation endpoint. Native Settings smoke uses disposable app data only; coordinate screen time directly with frame/footer workers. Record commands, exact browser version, evidence gaps and cleanup; no unattended Google/site testing.

## Risks / Trade-offs

- [Repeated challenge persists despite retained data] → State site acceptance is not promised; real Google cause remains unmeasured, and headless/network/site expiry cannot be fixed by retaining cookies.
- [Normal restore can resume crash targets briefly] → Close startup targets before exposing/capturing any; disclose ordinary restore semantics, keep popup/download restrictions and private pipe.
- [Clear/mode change interrupts Browser pages] → Explicit confirmation, worker-side barrier and exact-owner shutdown; never silently replay browsing.
- [Unknown owner/path/deletion result] → Preserve evidence, refuse success and require fresh status/explicit retry; no broad recovery redesign.
- [Cache limits do not bound logins/offline storage] → Document cache budgets and explicit Clear action rather than evicting site data silently.

## Migration Plan

No profile migration. Deploy through existing mappings; keep all `data/browser/profile` bytes in place. Old companions lacking new privacy/session semantics require existing explicit close-all-tabs/wait/reopen recovery. Policy defaults on for absent supported state and refuses unknown versions. Rollback must close owned Browser work first and disable Browser if old code cannot honor off mode; deleted data cannot be recovered by code rollback. Keep the PR draft and never mark ready or merge.
