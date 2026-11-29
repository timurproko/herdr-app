# Design

## Context

Planning base: `origin/main` at `c838883c305c8f3da8711a8c9f7a13f3b743f0f6` (latest fetched before publishing this plan).
Fetched source: `origin/feature/trello-ssh-setup` at `3ed0329fbf2fe9a28fce09be950543f3a444df1a` (PR #117).
See `proposal.md` for motivation. Storage and grants stay per execution machine: a configured remote machine must work while the main PC is off. No central credential broker is introduced.

Main already has the six-record private store, budgeted ACL checks, protected empty private locks/replacements, Trello-only installer and owned launcher transaction. The storage source files at `3ed0329^` match main, except unrelated build facade injection advances on main. No elevated-SSH prerequisite is needed for the ACL extraction.

Main's bootstrap instead invokes `hc connect` for hello and has no `endpoint`, `coreConnection`, `windowsPipe` or Node named-pipe open. Those direct-RPC facilities were introduced by `c69560c` for the identity proof excluded from this task.

## Goals / Non-Goals

**Goals:** Extract independently useful storage/output guards with normal-token coverage; keep main's behavior outside that boundary.

**Non-Goals:** Elevated same-user SSH, new Core RPC/identity probes, eligibility or refusal-copy changes, two-token proof, generic deployment ACL migration, production installation or changes to PR #117.

## Decisions

### Select hunks, not entire commits

Do not cherry-pick #117 or its merge commits. Apply the following `3ed0329` hunks to main, preserving newer main code:

| File | Selected hunks |
| --- | --- |
| `src/plugins/trello/credentials.cjs` | `windowsSecurity` option and read-back predicate: current SID owner, protected inheritance by default, effective user FullControl, no deny ACEs, trusted-principal-only Allow grants. The narrowly scoped existing-parent allowance belongs to the output helper, not private store reads. |
| `src/plugins/trello/errors.cjs` | `STORE_PERMISSIONS` wording for unsafe ownership/protected access. |
| `tools/trello-launchers.mjs` | Canonical credentials import; checked output/directory/write/remove helpers; protected compiler workspace/source/output; protected launcher lock and replacements; checked launcher update/removal/rollback; retain POSIX executable behavior. |
| `tools/build.mjs` | Only rewrite the packaged launcher's credentials import from `src/plugins/trello` to `lib/trello`. Keep main's exec-admission/exec-clock facade injection and other build behavior. |
| `src/services/private-actions/trello-install.cjs` | Load the canonical CJS ACL verifier from the authenticated payload into the data-URL launcher module; use checked/protected writers for runtime/help, ownership/full-manifest updates, uniquely named backup journal, rollback and failure cleanup. Preserve hashes, lock order and before-commit guards. |
| `tests/support/trello-windows-acl.mjs` | New real ACL inspection/tampering helpers and observation of empty protected replacement files; no success stubs or audit-privilege requirement. |
| `tests/trello-private-acl.test.mjs` | New normal-token six-record, directory, empty-lock/replacement, rotation, unsafe-ACL, tooling and link regression. Add a focused deny-ACE/inherit-only rejection assertion if needed to cover the entire predicate. |
| `tests/trello-output-acl.test.mjs` | New normal-token real installer/update/rollback audit of runtime/help, directories, launchers, lock, records/backups and protected replacements; unchanged private bytes/shared ACLs; unsafe and hard-linked target refusal. Remove references implying a bundled two-token fixture. |
| `tests/trello-deployment.test.mjs` | Only canonical credentials import and the legacy launcher fixture assertion that unsafe inherited ACLs refuse, followed by explicit test-only protection before continuing the existing upgrade/rollback scenario. |
| `tests/trello-remote.test.mjs` | Only the full-manifest fixture's explicit Windows ACL preparation. Retain main's bootstrap/getHello fixture and all main refusal expectations. |
| `docs/TRELLO.md` | Storage contract, six records, empty protected temporary files, output transaction and legacy-ACL-refusal paragraphs, plus permissions error-table wording. Omit elevated implementation/proof claims and leave all SSH guidance as on main. |
| `docs/TESTING.md` | Only the two normal-token ACL regression descriptions; no elevated two-phase fixture documentation. |

Matching new adaptations, not imported SSH code:

- `src/plugins/trello/help.cjs`: align the embedded offline security summary with strict ACL requirements and refusal rather than automatic repair. The build already packages `docs/TRELLO.md` as the offline reference.
- This change's `.openspec.yaml`, proposal, design, tasks and `specs/trello-agent-access/spec.md`; do not copy or edit `trello-same-user-ssh` artifacts.

All other hunks from `3ed0329` stay out: `docs/PLUGIN-UI.md`, `tests/features/trello-elevated-storage.mjs`, its `docs/TESTING.md` instructions, elevated paragraphs in `docs/TRELLO.md` and edits to the original change's tasks.

### The pipe fix cannot be extracted against main's implementation

`511629b` adds Identification-level `NamedPipeClientStream` SQOS and removes Node/libuv as the Windows connector for the direct RPC transport from `c69560c`. Main has neither that connector nor its unsafe Node fallback: it spawns external `hc connect`. None of `511629b`'s pipe implementation or `tests/trello-pipe-security.test.mjs` applies to existing main code without adding the excluded transport.

Therefore no code or test hunk from `511629b` goes into this PR. Its entire connector/security regression stays with #117, including the requirement that any later direct Windows pipe transport set Identification before opening and have no Node fallback. This PR does not claim to audit or change the external hc binary. Replacing main's hc transport merely to import this fix would broaden scope and is rejected.

### Everything else stays in #117

- `bac7f24`: original `trello-same-user-ssh` proposal/design/spec/tasks; the later rebase must narrow these, not bring them here.
- `c69560c`: public identity proof, existing-Core endpoint/RPC, SID/profile/home checks, Core execution/token checks and associated bootstrap/transport/test/doc changes.
- `0c5882d`: unsafe Core metadata and identity-probe regression changes.
- `511629b`: pipe security plus identity/elevation refusal routing and copy; `actions.js`, transport, core-identity and unavailable-host test changes all stay there.
- `9fce020` and `fbab780`: merge commits; use current main rather than carrying their trees or obsolete build behavior.
- `0212246`: public-handshake fixture changes in global-access/remote tests; not needed with main's unchanged bootstrap.
- Remaining #117 diff: SSH-shell/core-identity/unavailable/global-access fixture changes, all elevated lifecycle outcomes and the two-token fixture.

### Share one fail-closed verifier without securing unrelated state

Keep current-user SID checks and real read-back rather than trusting ACL-setting success. Protect new empty files before contents, atomically publish only expected owned bytes, then verify final ACLs. Read-only verification never repairs an existing target. Shared existing ancestors retain inheritance and ACL bytes, but still need trusted ownership/effective access. Do not recursively chmod the user profile or shared Herdr home.

The output extraction covers the Trello-only installer and owned launcher writer. `3ed0329` does **not** convert generic `tools/deploy.mjs`, `tools/rollback.mjs` or generic `tools/files.mjs` runtime/manifest/backup writes to this ACL writer. Do not silently add that broader deployment refactor, and do not claim that older/full-deploy output automatically satisfies the stricter Trello-only checks. The compatibility limitation must be explicit in docs and handoff.

## Risks / Trade-offs

- [Legacy output now refuses] → Keep bytes and ACLs untouched; document local inspection and no automatic repair/migration.
- [Normal-token evidence mistaken for elevated support] → Preserve bootstrap, transport, action/refusal copy and elevated-SSH specs exactly as main; no two-token fixture or completion claim.
- [Pipe fix depends on excluded code] → Keep it in #117 with an explicit non-applicability explanation; do not invent new RPC or modify hc.
- [Main has advanced independently] → Port only identified hunks, not whole files or merge commits; retain main's runtime packaging and admission helpers.
- [ACL subprocess cost] → Retain existing bounded permission checks; do not cache authority or weaken verification.

## Targeted validation after approval

Use fake inputs and a disposable `TRELLO_TEST_ROOT` beneath the crew task folder, outside the checkout. Run Windows storage fixtures from a normal non-elevated token and record actual context. No real Core, SSH machine, Trello account or production app is used.

- `node --test src/plugins/trello/credentials.test.mjs src/plugins/trello/deadline.test.mjs`
- `node tests/trello-private-acl.test.mjs`
- `node tests/trello-output-acl.test.mjs`
- `node tests/trello-deployment.test.mjs`
- `node tests/trello-remote.test.mjs`
- `node --experimental-vm-modules tests/trello-unavailable.test.mjs` (unchanged elevated refusal/copy; required VM harness flag)
- `node tests/trello-contract.test.mjs` (offline documentation/help)
- `openspec validate trello-storage-hardening --strict` and `delivery check-body`.

Windows-only skips on other OSes are not Windows ACL proof. Run no full local suite, native app instance, elevated fixture or live SSH/Core test. Stop any disposable subprocess/server started by targeted tests before reporting.

## Migration Plan

Plan-only draft now; implementation waits for explicit approval. Ship selected hardening with no credential migration or privilege changes. Rollback retains owned-byte and later-edit protection and never repairs unsafe ACLs.

After this PR merges, the owner of #117 can rebase it onto main and remove the extracted storage work from its proposal/outcomes. Suggested revised description (not an edit to #117):

> Build on the separately landed Windows storage/output hardening to finish verified same-user elevated Windows direct-SSH Trello setup. This PR contains only the existing-Core identity/bootstrap proof, Identification-only pipe transport with no Node fallback, actual elevated-writer/normal-reader lifecycle verification, and eventual Requirements/account/boards/access integration. Elevated SSH remains refused until that lifecycle is proven and its remaining outcomes are implemented; ordinary token ACL results do not satisfy it.

Its remaining unchecked outcomes should cover (1) pinned same-user normal-Core identity/readiness, including protected pipe opens, (2) real two-token installed lifecycle proof, and (3) enabling the existing Settings lifecycle only after those prerequisites. The hardening is a landed dependency, not unfinished or newly delivered work in #117. This task does not edit, rebase or publish that branch.
