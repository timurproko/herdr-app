# Tasks

Coordinator approved implementation with the emergency isolation/feedback outcome first, then migration in the same PR.

## 1. Application updates survive optional Trello refusal with short feedback

- [x] 1.1 Preflight and isolate the Trello portion from full deployment, preserving skipped runtime/launcher bytes and ownership records and excluding them from generic writes, cleanup and backup; targeted full-deployment fixtures assert unrelated payload updates succeed and unrelated personal conflicts still fail.
- [x] 1.2 Add real Windows full-update fixtures for inherited/broad ACL migration and refused deny ACEs, junctions, hard links and unsafe chains, plus launcher/runtime conflicts, existing locks and a late refusal; snapshots assert unchanged refused state and no install replay. The current normal token cannot assign a foreign owner; this real-fixture gap is explicit rather than mocked as real proof.
- [x] 1.3 Carry structured Trello skipped status through deployment/update results into one short Settings line without marking the update failed or Trello ready; deploy-failure and update model/worker fixtures cover receipt propagation and retain unknown-outcome distinctions without replay.
- [x] 1.4 Remove rollback/log-path paragraphs from Settings failure text while preserving private diagnostics, and document the optional skip boundary; update-row and update-check regressions assert concise errors and retained diagnostic paths in state.

## 2. Guarded legacy ACL migration on each execution host

- [x] 2.1 Add metadata-only preflight and guarded tightening for current-user-owned Trello directories/records and owned installer outputs; real Windows ACL fixtures assert protected inheritance, effective explicit user FullControl and unchanged fake contents after inherited/broad-grant migration, including full updates.
- [x] 2.2 Share migration across private setup, launcher transactions and Trello-only installation; targeted installer/private-store fixtures demonstrate execution-host-local migration without desktop credentials, while elevated-SSH and identity refusal tests still pass.
- [x] 2.3 Preserve foreign-owner, deny, reparse, hard-link, unsafe-chain, checkout, deadline, content-hash and later-edit refusals; Windows fixture snapshots assert no mutation or secret access for refused and mixed safe/unsafe candidates, with unavailable alternate-owner privilege reported explicitly.
- [x] 2.4 Update docs/TRELLO.md and installed guidance for automatic eligible migration and unchanged unsafe-path refusals; targeted help/deployment/rollback tests cover the new behavior and preserve strict rollback ACLs without restoring broad grants.
