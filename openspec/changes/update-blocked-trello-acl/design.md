# Design

## Context

See proposal.md for motivation. `credentials.cjs` currently verifies existing ACLs read-only and can create a strict ACL for a newly created empty path. Its creation mode unconditionally sets the owner and replaces the DACL; it is **not** a safe existing-path migration API. `Store` checks links and record hard-link counts before reading secrets.

Full deployment calls `planLaunchers` and `withLauncherLock` around the entire payload commit. Those launcher guards validate output directories, files and shared ancestor ACLs; their `STORE_PERMISSIONS` error currently escapes as an install failure. The full deploy path does not directly read the private credential store. Thus the owner's quoted error does not identify whether the rejected ACL is the credential store, a launcher, its ownership record or an output ancestor. The actual desktop and pc2 have not been observed.

Trello-only installation already reuses `tools/trello-launchers.mjs`. Its runtime, backup and record checks must migrate safe legacy output too, not merely credential records. Settings' update model currently appends recovery and log text unconditionally for failed jobs.

## Goals / Non-Goals

**Goals:** Keep the update route available; tighten only verified user-owned Trello paths; reject hostile/unverifiable paths before any Trello mutation or secret read; share behavior across local and execution-host paths.

**Non-Goals:** No changes to Core/SSH identity or elevation checks, token scope, activation, board/write authority, system/profile ACLs, foreign ownership, personal output ownership, native binaries or live services. Skipping preparation does not revoke independently accessible same-user files or loaded skills; do not claim OS-level revocation.

## Decisions

1. **A separate guarded migration path, not blind creation-mode reuse.** Inspect metadata and the complete relevant chain before applying changes. Collect candidate private records/directories and owned Trello outputs, refuse any foreign owner, deny ACE, reparse point, hard link, checkout path or unsafe shared ancestor, then tighten only eligible current-user-owned targets. Use protected inheritance and an explicit effective current-user FullControl grant; retain only trusted SYSTEM/Administrators grants if present. Recheck identity and strict permissions before content access/publication. Never take ownership, recursively repair shared ancestors, read secrets for planning or relax checks to finish within a deadline. Keep read-only verification available for shared boundaries and arbitrary input/download paths so migration cannot become a general permission-reset facility.
2. **Skip only the optional portion, before the generic deployment transaction.** Preflight Trello storage and launcher/output eligibility before unrelated writes. A storage refusal selects a no-Trello deployment plan: preserve existing Trello runtime/launcher ownership entries and bytes rather than dropping them as stale, omit Trello locks/backups/payload writes, and continue the rest. Keep unsafe Trello paths out of generic writers too. Return structured installed/skipped status, never `installed:true` on a skip. Do not catch arbitrary core install errors or replay a partly dispatched install; recheck preflight facts before Trello commit. A shared path unsafe for the whole application remains a genuine non-Trello error rather than being silently bypassed.
3. **One migration implementation on each execution host.** Reuse the guarded predicate/migration from private store operations and launcher/Trello-only installer preparation. On safe user-owned legacy storage, setup/update proceeds without owner commands. An unsafe remote Trello-only operation remains a concise refusal/skipped setup, not a fabricated successful Trello install; no application-wide update is vetoed and no local fallback is introduced.
4. **Short public feedback, detailed private logs.** Propagate one fixed safe skip reason such as `Trello skipped. Check its storage ownership and permissions locally.` through the updater's success result and Settings. Keep real failures short and remove the appended rollback/log paragraph. Preserve useful private logging without secret paths/content entering public messages.
5. **Real Windows fixture proof, not desktop claims.** Extend existing Windows ACL helpers/fixtures under the allowed crew scratch root. Cover inherited and overbroad user-owned directories and all private records, full deployment and the execution-host installer; assert final strict ACLs and unchanged content/authority. For foreign-owner, deny, junction/reparse, hard-link and unsafe-chain cases, snapshot metadata/content in fixtures, assert successful unrelated update plus Trello skip and no changes to the refused portion. Exercise mixed safe/unsafe targets to prove refusal preflight precedes tightening. Use a real alternate owner fixture only with privileges actually available and record explicit unsupported/skipped evidence instead of substituting a mock as proof. Retain targeted elevated-SSH refusal tests.

## Risks / Trade-offs

- [Metadata race between validation and ACL change] → Revalidate ownership/link identity at mutation and publication; do not claim protection from a compromised same-user process. Preflight all known refusal conditions before tightening any candidate.
- [ACL migration failure after some safe tightening] → Never read secrets until strict verification succeeds; record partial/unknown Trello setup honestly, continue unrelated update without replay, and do not restore broader grants.
- [Preserving skipped runtime with newer non-Trello payload] → Retain accurate ownership hashes and mark Trello unavailable/skipped rather than advertising readiness; a fresh explicit Trello action rechecks it.
- [Overbroad repair would change shared paths or erase deliberate denies] → Shared ancestors are verification-only boundaries; denies and foreign owners remain untouched. No recursive `icacls`, `takeown` or owner reassignment.
- [Desktop workaround could target the wrong ACL] → Do not supply a guessed permission reset. The failure code is shared by launcher/output-chain checks and private-store checks; the error contains no failing path. Commands restricted to the documented private credential directory cannot be claimed to unblock this update from source inspection alone.

## Migration Plan

After approval, implement migration, then full-deployment isolation, then concise feedback, each with its own targeted regressions and documentation. Publish through the normal draft PR path. Updates automatically protect eligible legacy paths, preserve rejected Trello portions and update unrelated customization files. Rollback preserves private bytes and stricter ACLs; it must not restore permissive legacy grants. No live desktop/pc2 change or token access is needed for the fixture proof.
