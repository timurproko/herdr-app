# Tasks

## 1. Guarded legacy ACL migration on each execution host

- [ ] 1.1 Add metadata-only preflight and guarded tightening for current-user-owned Trello directories/records and owned installer outputs; real Windows ACL fixtures assert protected inheritance, explicit effective user FullControl and unchanged fake contents after inherited/broad-grant migration.
- [ ] 1.2 Share migration across private setup, launcher transactions and Trello-only installation; targeted installer/private-store fixtures demonstrate execution-host-local migration without desktop credentials, while existing elevated-SSH and identity refusal tests still pass.
- [ ] 1.3 Preserve foreign-owner, deny, reparse, hard-link, unsafe-chain, checkout, deadline, content-hash and later-edit refusals; real Windows fixture snapshots assert no mutation or secret access for refused and mixed safe/unsafe candidates, reporting any unavailable alternate-owner privilege explicitly.
- [ ] 1.4 Update docs/TRELLO.md and installed guidance to describe automatic eligible migration and unchanged unsafe-path refusals; targeted help tests check that obsolete unconditional legacy refusal advice is removed.

## 2. Application updates survive optional Trello storage refusal

- [ ] 2.1 Preflight and isolate the Trello portion from full deployment, preserving skipped runtime/launcher bytes and ownership records and excluding them from generic writes, cleanup and backup; targeted deployment regressions assert unrelated payload updates succeed.
- [ ] 2.2 Add real Windows full-update fixtures for inherited/broad user-owned storage and foreign-owner, deny, reparse, hard-link and unsafe-chain cases; assert strict migrated ACLs for safe cases and successful app update with unchanged skipped Trello state for refused cases.
- [ ] 2.3 Keep unrelated deployment failures, normal launcher conflict safeguards, shell-only behavior and rollback ownership intact; targeted deployment/rollback cases and update documentation demonstrate the boundary without blanket catch-and-retry.

## 3. Short actionable Settings feedback

- [ ] 3.1 Carry structured Trello skipped status through deployment/update results into one short Settings line without marking the whole update failed or Trello ready; targeted update-worker/model tests cover success with skip and late failure without replay.
- [ ] 3.2 Remove recovery/log-path paragraphs from actual Settings update errors while preserving private diagnostic logging; update-row and update-check regressions assert short safe messages, and docs describe where detailed diagnostics remain available.
