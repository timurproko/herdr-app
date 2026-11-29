# Proposal

## Why

PR #117 mixes independently useful Windows storage protections with unfinished elevated same-user SSH work. Extract the storage hardening onto current main without changing which SSH connections are accepted or claiming elevated lifecycle proof.

## What Changes

- Require current-user SID ownership, protected inheritance, effective explicit user FullControl, no deny entries and no Allow grants outside the user, SYSTEM and Administrators for Windows private storage.
- Reuse that verifier for Trello-only runtime transactions and owned launcher writes, including empty locks/replacements, newly created directories, runtime/help, ownership records and rollback journals/backups; refuse unsafe existing targets without repairing them.
- Carry only normal-token ACL regressions and matching storage/help guidance from `3ed0329`, preserving main's elevated-SSH refusal and all existing board/access gates.
- **BREAKING**: Previously tolerated inherited or insufficient target ACLs now refuse even when owned bytes match. There is no automatic ACL migration.
- Leave `511629b`'s Identification-only pipe connector in #117: its direct Core pipe implementation does not exist on main, which delegates its hello to `hc connect`. Do not import the excluded identity-proof bootstrap to make that fix applicable.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: Specify strict Windows private-store ACLs and protected Trello-only installation/launcher output, with refusal rather than legacy ACL repair.

## Impact

The selected hunks affect `src/plugins/trello/{credentials,errors}.cjs`, `src/services/private-actions/trello-install.cjs`, `tools/{trello-launchers,build}.mjs`, normal-token ACL/deployment fixtures and `docs/{TRELLO,TESTING}.md`. Embedded help wording will match the stricter contract. No new dependency, native binary change, production deployment, Core action, SSH eligibility change or two-token fixture is included. See `design.md` for the exact commit/file/hunk split and the proposed later description of #117.
