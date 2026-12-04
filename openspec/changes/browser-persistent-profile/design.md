# Design

## Context

See proposal.md for motivation. The task describes lost cookies, but the inspected main-based source does **not** create ephemeral or per-tab profiles:

- `worker()` always launches with `--user-data-dir=<appHome>/data/browser/profile`. There is one service/owner record per app home, not per tab or Herdr session.
- `acquire()` creates ordinary page targets with `newWindow:true`, no `Target.createBrowserContext`, incognito flag or per-tab user-data directory. These pages use Chromium's default shared storage context.
- `release()` closes a target and its transient frame files. `cleanup()` closes the browser and removes service/owner records only after exit. Neither removes the profile. `docs/BROWSER.md` already promises private cookies/history persistence.
- Startup has an exclusive `owner.json`, matching live-PID reuse and conservative refusal when the recorded browser could still be alive. Shutdown grants only two seconds before escalation. There is no explicit disk-cache cap, profile mode, clear operation or persistent-cookie/local-storage regression.
- `lifecycle.js` sends one entire pane list and a global enabled boolean per mounted chrome. Its service receiver removes every tab absent from the latest list; this cannot safely assume separate windows have identical snapshots. The single global renewal also cannot expire abandoned windows independently.
- Browser's existing Settings contains the merged Default search engine dropdown. The generic Settings renderer has confirmation machinery for prerequisite actions, but no ordinary Settings-section operational-action declaration.

Read parked PR 172's design at `898ba36a0e2509727247ad0fa9e820a486e00083`: useful ideas are graceful profile flushing, distinguishing owner/process identity, preserving profiles on uncertain cleanup and local site-set cookie proof. This change imports no headed launcher, helper binary or dependency from it.

## Goals / Non-Goals

**Goals:** explicit durable-versus-disposable policy, one owner and shared profile per app home, safe multi-window lifetime, confirmed privacy actions, local deterministic persistence proof and bounded disposable/cache work.

**Non-goals:** changing the frame pipeline, pacing, rendering, input or browser identity; headed launch; personal Edge/Chrome profile access or cookie import; automated challenges; guaranteeing that a site honors its cookies or session lifetime; a hard quota that silently evicts logins/site storage.

## Decisions

### 1. Keep the existing persistent directory; add a separate disposable mode

Retain `data/browser/profile` in place. Do not copy or migrate Chromium cookie databases. Add narrow versioned profile-policy/ownership metadata under `data/browser/`, containing mode, revision, owner and engine identity, never cookie bytes or URL inventory. Validate canonical app-home ancestry and reject links/reparse redirection before access. Upgrade adopts only the exact existing service-defined directory under exclusive ownership; unknown layouts/metadata fail closed without recursive cleanup. New directories carry ownership markers.

Default **Keep cookies and site data** is on. The authoritative operational policy is GUI-local worker state, not the Settings machine picker or portable browsing data. A generic live toggle reflects acknowledged worker policy. Off uses a new random owned `data/browser/sessions/<owner>/` directory per companion session. All concurrently open Browser pages share that disposable profile, including across Herdr windows; tab close/open while another tab remains can share ordinary session state. Last global tab close, disable or lease shutdown removes it only after the browser is proven stopped. The next session starts empty. Off never opens or changes the dormant persistent profile; switching back on restores its saved state until explicit clear.

The brief calls off the current ephemeral behavior; documentation will explicitly correct that characterization. Existing production is persistent. Off is a newly provided non-retaining mode, not a bug-compatible per-tab split. Session cookies remain subject to normal browser rules; persistent fixture cookies use Max-Age and site localStorage, not fabricated clearance.

Record the chosen engine family to avoid silently alternating Edge and Chrome over the same Chromium databases. Respect the stored engine when it is available; if unavailable or a downgrade is unsafe, refuse with actionable guidance rather than silently substitute/reset/copy data. Normal same-engine browser/Herdr updates preserve the directory. Engine switching is not an implicit migration feature.

### 2. One owner with window-scoped lifetime and a policy epoch

Continue one private-pipe browser process and authenticated page-scoped bridge per canonical app home. Add independent opaque client/window registrations and expiring leases; each sync reconciles only that client's pages. The union of non-expired client memberships owns all pages. Bind reconnect/page operations to the same exact client identity, pane and policy epoch, rejecting other-client releases and stale callbacks. Keep the existing eight-page aggregate bound. One window closing cannot release another's tabs or stop the shared browser. An expired window loses only its pages; global last-page shutdown retains persistent data.

Use an exclusive startup/maintenance ownership boundary for starts, clear and policy changes, not a second unsynchronized file lock that can race the service lock. Publish versioned metadata atomically with bounded retry only for unchanged metadata, never navigation or input. Distinguish starting/ready/stopping states and retain evidence until the exact owned worker/browser are proven gone. Verify process identity where supported; malformed records, PID reuse/permission ambiguity or live browser ownership refuse replacement. Never delete Chromium singleton locks to force startup, kill by executable name or attach to a foreign debugging endpoint.

Graceful shutdown first asks `Browser.close` and waits a documented bounded flush grace (up to ten seconds), then escalates only to the exact owned child if needed. Forced termination cannot promise the last write persisted. A dead worker with a potentially live browser remains a refusal, not permission to kill or reset it. When both are proven dead, retain persistent data and allow Chromium's normal crash recovery. Recover only marker-proven disposable remnants after dead ownership; preserve uncertain/unknown data.

Bump the companion protocol for client/policy/control semantics. Existing incompatible workers keep explicit close-all-Browser-tabs/wait/reopen recovery. Never adopt their live profile or forcibly replace them during an update. A deployed runtime never reaches back into the source checkout.

### 3. Confirmed settings actions are operations, not saved action values

Browser Settings displays Default search engine, **Keep cookies and site data** (initially on), and **Clear browsing data** using the shared kit. Extend generic declaration/renderer support narrowly for Settings operational actions and confirmed live-setting changes; do not put Browser wording/branches into generic rendering or declare clear as a saved preference. Reuse shared row geometry, confirmation, busy and retired-context guards. Update the declaration contract documentation/tests.

Both clear and a mode change explain that they close all Browser tabs across this app home, including other Herdr windows, and do not touch the system browser. Confirmation is explicit; Cancel/Escape does nothing. Turning off says saved persistent data remains dormant and can be removed with Clear browsing data. A live switch does not visibly commit until the worker confirms its policy. Changing Settings machine selection never routes these operations remotely.

A confirmed operation captures the policy revision and service identity; a single maintenance transaction blocks new acquisitions, revokes old page/client epochs, retires Browser panes through existing native commands, stops the exact companion, waits for proven exit and then clears or changes policy. A stopped service is not started merely to clear. New pages cannot race into the old profile or repopulate it during deletion. No terminal, other plugin pane or desktop process is restarted. The next explicit Browser open starts a fresh page; navigation/input are not replayed.

Clear removes cookies, site storage, logins, history and cache from this dedicated persistent profile and any active/proven-owned disposable session. It preserves search engine, Zoom/Quality, plugin enablement and the keep-data mode. Reset the whole owned profile rather than trying to enumerate every origin/database through CDP, which can miss storage and leave open pages able to rewrite it. After exit, rename into a marker-proven tombstone under the same private data root before bounded cleanup; validate ancestry and links, refuse foreign layout, and preserve unknown sibling files. Interrupted cleanup leaves an explicit incomplete-clear result and owned tombstone for recovery, not false success. Clearing is ordinary deletion, not a forensic secure-erase promise.

Timeouts/partial outcomes are reported without action replay. Fresh status can establish the applied revision or pending cleanup before an explicit retry. Reject stale confirmation on policy revision, plugin generation or captured service identity changes. Generic UI may abandon presentation on close; worker-side commit/cleanup still has its own bounded lifetime.

### 4. Bound cache without destroying desired durable data

Launch with Chromium's ordinary `--disk-cache-size=134217728` and `--media-cache-size=33554432` limits (128 MiB disk cache, 32 MiB media cache). These are cache budgets/hints, not a strict total profile cap. Cookies, localStorage, IndexedDB, service-worker/offline data and Chromium implementation caches can grow beyond them. Do not delete site storage behind the person's back to enforce a hard quota. Document the distinction and Clear browsing data as the explicit reset. Test emitted arguments, owned disposable cleanup and existing frame bounds; do not alter frame storage or throughput.

### 5. Deterministic proof before any site claim

Add a real-browser private-pipe fixture with a disposable app home and loopback HTTP server. The server sets a persistent HttpOnly cookie and exposes request-cookie observations; a local fixture page writes/reads localStorage. Exercise A to B while A remains, closing A then opening C, last-tab shutdown/new service, and a complete worker/process restart with the same app home. Assert both data types survive in on mode. Fixture-only fixed evaluation may observe storage in tests, not become a production arbitrary-eval endpoint.

Exercise confirmed clear (cancel leaves state, accept removes data, mode/preferences survive), off mode (shared within one session, absent next service, dormant saved profile untouched), on again, crash/stale-lock refusal, concurrent start, multi-window client expiry/closure, late acquire versus clear, interrupted deletion, unsafe paths/links and existing-layout adoption. Add focused Settings tests for exact placement/labels, confirmation, busy handling and remote-selector independence. Include targeted existing startup/service/lifecycle/upgrade tests only; never run the full suite locally.

After approval, coordinate native foreground time directly with the frame worker before a disposable Settings/native two-window smoke. Keep screenshots/receipts in the task folder, stop every started app/browser/server and report unavailable native checks honestly. No challenge-solving test or external site success gate; a site can challenge even a correctly retained profile. Direct messages to the frame worker and Git footer worker state that no native screen time is needed in this plan-only round.

## Risks / Trade-offs

- [Already persistent baseline means reported challenge may persist] → First establish cookie/local-storage behavior with deterministic evidence; state headless/network/site policy limitations, never label this a CAPTCHA fix.
- [Clear or mode change interrupts open browsing across windows] → Explicit confirmation names that scope; close Browser panes only, publish new epoch, never silently replay.
- [Crash or forced stop loses unflushed data] → Longer bounded graceful flush and normal Chromium recovery; distinguish clean restart proof from crash durability.
- [Uncertain owner blocks recovery] → Prefer an actionable refusal over killing another browser or corrupting a profile; preserve evidence and data.
- [Cache limits are not whole-profile quotas] → Document implementation-managed budgets and explicit clear; never evict logins to hide disk growth.
- [Profile contains sensitive material readable by the same OS account] → Private app-home placement/permissions, no export/logging/import, same-user trust boundary and normal deletion limits documented.

## Migration Plan

After plan approval, implement the outcome groups in order with focused tests/docs. Preserve the existing profile path and browser data on upgrade; no browsing migration runs at module import or deployment. Default absent policy to on only after validating the recognized layout. Old live workers require their normal bounded close/wait/reopen recovery before the new protocol can own that profile.

Package any helper through customization mappings and use the existing guarded publication/deployment path; no installed-file edits or automatic desktop restart. Rollback requires closing Browser tabs and confirming owned shutdown first. Preserve persistent data and new policy metadata. If rollback cannot honor off mode, disable Browser rather than silently reopening the saved profile under old code; unknown-version policy is a refusal, not a reset. Deleted browsing data cannot be restored by rolling back code.
