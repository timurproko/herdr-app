# Design

## Context

See proposal.md for motivation. `browser.cjs` discards every exception; the view discards failed-start stderr again. `withControl` exclusively creates `control.json` but never recovers an interrupted start. Startup refuses live worker/browser PIDs without checking their process provenance. Worker stdio is ignored and no startup failure record survives. Protocol/profile-version checks miss compatible-protocol source revisions. Profile ownership validation for destructive privacy actions must stay stricter than nondestructive startup adoption.

Read-only inspection on this worker found no `data/browser` beneath the default app home, no Roaming Browser app home and no running desktop app or profile-bound companion. The screenshot's remote pc2 context is consistent with the affected GUI being elsewhere; its actual host/home remains unverified. A fresh-profile native launch succeeding in another worker is not reproduction of the person's failure. The person later confirmed that quitting/relaunching Herdr immediately restored Browser and preserved the bookmark, while closing all Browser tabs and waiting did not. A disposable live App reproduced main/PR180's refusal of a pre-180 worker without profile-version metadata; updating only the runtime with this fix replaced that worker and retained a loopback persistent cookie/bookmark without an App restart. Its specific refusal differed from the person's generic message, so this is not proof of their exact underlying exception. The coordinator explicitly confirmed this is pc2 and waived waiting for the affected GUI's unreachable real state. Implement diagnostics first so its next attempt reveals the cause; regression fixtures must not be presented as that machine's diagnosis.

## Goals / Non-Goals

Goals: bounded automatic recovery of Herdr-owned startup state; preservation of saved data; actionable final feedback; no uncertain input replay.

Non-goals: desktop/Core restart, personal-browser access, cookie inspection/import, profile reset, bookmark/menu/title changes, stealth or challenge bypass. Do not repair the person's real state during diagnosis.

## Decisions

1. **Diagnostics before recovery.** Ship sanitized actual-stage failure propagation and Retry first, then recover verified ownership states in disposable fixtures. Store proof outside the checkout in the task folder. Do not wait for unreachable real state or claim a hypothetical stale lock is the observed cause. The next actual-GUI attempt must provide a copyable short code/step diagnostic without raw stderr, paths, credentials or browsing data.
2. **Serialize and revalidate.** Use exclusive startup serialization with bounded contention waiting. A dead start-control owner may be recovered only after schema, identity, unchanged-record and process checks; preserve interrupted privacy transactions. Avoid treating invalid or inaccessible PIDs as dead. Recheck before any lock removal or process action to prevent replacement/PID-reuse races.
3. **Provenance-bound process cleanup.** Combine canonical executable/profile paths, launch flags, recorded owner identity and process creation evidence. Never kill by executable name or PID alone. Retire a responsive outdated service through authenticated control; stop an orphan only with complete evidence it is this home's Herdr-started companion. Unknown/foreign owners get a precise final refusal, not unsafe adoption. Keep destructive clear-data ownership rules unchanged.
4. **Preserve profile, bound launch.** Adopt legacy Herdr-owned metadata in place only after canonical nonlinked private-path and process checks. Remove only known, proven-stale lock artifacts, never recursively delete the profile. Retry transient startup failures with capped backoff under one shared startup deadline. If session restore prevents readiness, prove the first child stopped before one normal-start fallback using the same profile. Persistent cookies/site data remain; session-cookie retention cannot be promised after fallback. Bookmarks are separate and unchanged.
5. **Negotiate revision and diagnose safely.** Add a source-revision fingerprint to private service metadata, alongside protocol/profile versions. A compatible wire version alone does not permit stale implementation reuse. Persist only bounded allowlisted failure stage/cause/process facts, not raw stderr, browsing URLs, cookies, tokens or history. Successful startup clears only its matching failure episode. An additive `launch` result uses `status: ready|unavailable|unknown`, `reasonCode` and sanitized `message`; lack of verified launch evidence is unknown, never ready. Requirements rendering stays with PR 184; a dependency-presence check alone cannot certify launch.
6. **One final error, functional Retry.** Carry sanitized cause codes through the CLI into the view. Keep the existing quiet loading line during recovery. On exhaustion show one plain cause message and Retry bound to the current pane, generation and requested address; plugin disablement/retirement cancels follow-ups. Never replay dispatched navigation/input. The view and service deadlines must agree rather than allowing cleanup/retry to outlive a retired startup.

## Risks / Trade-offs

- Process metadata can be inaccessible or ambiguous → refuse destructive cleanup and identify that cause; do not broaden privilege.
- Session restore fallback can lose session-only cookies → preserve durable profile bytes and disclose this limit; never promise universal login retention.
- Multiple tabs may contend during upgrade → shared serialization, coalesced readiness and stale-generation rejection; no restart loops.
- Chromium lock formats vary across OS versions → recover only recognized verifiable states and keep unknown artifacts.
- The actual GUI is not reachable through the currently known local paths → report the diagnostic blocker rather than claiming root cause or a guaranteed in-app workaround.

## Migration Plan

Preserve `data/browser/profile`, bookmarks and retention policy. Add compatible ownership/revision fields through the generated runtime publication path only after implementation approval. Tests use disposable homes outside the checkout and stop every owned instance. Rollback reverts source/runtime changes, never browsing data. Document close-all-tabs/wait/reopen as an initial nondestructive workaround, not a guaranteed remedy for an unidentified stale control lock.
