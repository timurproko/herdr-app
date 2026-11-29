# Tasks

## 1. Windows private records require verified user-owned protected ACLs without repairing unsafe existing storage

- [ ] 1.1 Port only the credentials verifier and permissions-message hunks from `3ed0329`; check the SID/protected/FullControl/trusted-Allow/no-Deny predicate and retained budget behavior with credentials and deadline tests.
- [ ] 1.2 Add the real Windows ACL helper and normal-token private-storage regression for all six records, directory, empty locks/replacements, rotation, unsafe ACLs, links and tooling; require a normal-token pass and unchanged ACLs on refusal, with focused deny/inherit-only coverage.
- [ ] 1.3 Update private-storage and error guidance in `docs/TRELLO.md`, embedded `help.cjs` and the private-regression paragraph in `docs/TESTING.md`; check offline help with `tests/trello-contract.test.mjs` and retain SSH guidance exactly as main.

## 2. Trello-only runtime and owned launcher transactions protect output, locks, records and backups through update and rollback

- [ ] 2.1 Port the selected launcher/output, installer and single build-import-rewrite hunks from `3ed0329`; use the real output ACL regression to check protected runtime/help, created directories, launcher/compiler output, records, journals/backups and empty replacements during install/update/rollback.
- [ ] 2.2 Port only the two identified deployment/remote fixture adaptations, add the normal-token output regression and run targeted deployment/remote checks; assert unchanged private bytes/shared ancestor ACLs and refusal without target repair or backup publication for unsafe/hard-linked output.
- [ ] 2.3 Document output protections and the legacy/full-deploy compatibility limit in `docs/TRELLO.md` and only the normal-token output regression in `docs/TESTING.md`; check packaged help/import resolution through deployment/contract fixtures.
- [ ] 2.4 Compare bootstrap, transport, actions and unavailable-host tests to the planning base and run the unchanged unavailable-host regression; require main's elevated-SSH refusal unchanged, no identity-proof/pipe transport or two-token fixture imported, and strict OpenSpec validation passing.
