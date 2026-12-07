# Design

## Context

See `proposal.md` for motivation. `model.js:summaryWindows` already finds a failed entry's `lastSuccessful` windows, but marks them unavailable through `reportDisplayable`. `mod/main.js:summary` additionally suppresses numbers when machine checking is off or the machine cache has an error. Presentation eligibility expires after the TTL/timer allowance or the 135-second refresh lease. These choices intentionally produce `---`, as existing summary tests assert.

`store.js` retains reports on aggregate transport failure and records `lastSuccessful` for account failures, but a successful full empty report array replaces the inventory entirely. A successful account with an empty/missing window also loses that pin's numeric facts. Per-view `summaryPresentation` remembers only metadata and widths, so it cannot cover view recreation or an empty saved inventory. The existing private `custom.usage.<machine>.cache` is the appropriate storage boundary; Usage caches are not portable preferences.

## Goals / Non-Goals

**Goals:** Keep history available independently of refresh health, survive reconstruction from saved shared cache, and replace only matching numeric facts. Preserve local/remote, provider/account/organization and window identity, Used/Remaining conversion, pin migration and current reset publication ordering.

**Non-Goals:** Changing provider requests, retry cadence, timeouts, dialog live/last-known treatment, account discovery/removal, automatic reset admission, native code, deployed runtime files, portable preferences or the widget's visual design. No new standalone disk persistence, daemon or timer.

## Decisions

### Separate summary history from live inventory

Retain a display-only history alongside reports in the existing per-machine cache. Key it by the stable report/window pin identity and retain enough validated provider/account/organization metadata to avoid identity collisions and preserve labels. Keep finite raw percentage facts rather than rendered strings, so Used/Remaining stays correct. Bound retention to selected pins and prune obsolete pin history on relevant updates, without accumulating unpinned account inventories. Explicit account-identity contradictions must not reuse prior history; use the existing unambiguous `previousId` pin migration rather than guessing.

Seed history from valid existing available reports or `lastSuccessful` snapshots for backward compatibility. During accepted collection completion, update matching history only from valid available numeric windows; missing entries, empty arrays and failures do not delete it. Preserve this history on every cache replacement, including reset-related writes. On cache reads, project current accepted reset publications before selecting a value, so newer confirmed follow-ups win across mod consumers. History stores no credentials, reset grants, `actionRead`, lease or callback authority.

Alternative rejected: retaining missing reports as live inventory would interfere with account discovery, failure reporting and freshness. A view-only map would fail on recreation/restart; a new private file store would duplicate the existing persistence model.

### Give the sidebar its own display selection policy

Have summary selection prefer a matching finite current value, then compatible retained history, including a failed report's last success. Do not weaken `reportFresh` or the dialog's `reportDisplayable`. Remove sidebar-only error/disabled-check suppression of an otherwise known number; the plugin visibility gate still hides disabled Usage. Unknown pins keep their existing `---` layout fallback. Preserve normal expanded value widths, icons, captions, hover rows, accessibility text and compact navigation.

Alternative rejected: extending `reportDisplayable` indefinitely would silently change dialog error treatment and conflate current values with history. No stale message or badge is needed for this request; the dialog remains the recovery surface.

### Reuse existing saved cache without fabricating freshness

Use an additive cache field compatible with version 5, accepting missing/malformed history as empty and avoiding a version bump that would discard saved reports. Restoring it does not refresh timestamps, enable work or restore automatic-spend provenance. A cold UI with a valid saved cache can paint last-known numbers before asynchronous collection; a missing cache remains unknown.

The restart regression serializes private shared cache data and reconstructs an independent model/view context, rather than assuming a surviving view map proves persistence. No real account data is read. This validates cache restoration, not native desktop durability guarantees beyond the host's supported shared-state storage.

## Risks / Trade-offs

- [Old numbers may remain indefinitely during an outage] → This is the requested behavior; preserve existing dialog error and refresh recovery rather than implying success or resetting timestamps.
- [Display history leaks into automatic reset eligibility] → Keep it outside live reports and action provenance; assert stale/restored low quotas cannot trigger spending or show available credits.
- [Partial success or reset publication overwrites another account] → Use exact identities and existing request/enable/reset revision guards; cover mixed outcomes and late replies.
- [Existing tests explicitly expect failure placeholders] → Update only sidebar assertions required by this contract, keeping dialog, timeout recovery and no-fabricated-refill assertions.
- [A cache write path drops history] → Exercise full/provider/account refresh, empty/missing windows, repeated failures, reset follow-ups and recreated consumers with real store code.

## Migration Plan

After plan approval, land one implementation outcome with source, targeted synthetic regressions and the updated architecture paragraph. Seed valid existing caches lazily without a destructive migration. Normal packaging/deployment remains unchanged and is not authorized by this planning task. Rollback restores the former presentation policy; the optional display-history field can be ignored without altering preferences, credentials or provider facts.
