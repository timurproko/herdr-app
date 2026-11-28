# Tasks

## 1. Optional preparation failures preserve valid agent and coordinator launches

- [x] 1.1 Make registry preparation best-effort per provider and discard obsolete results; use injected registry tests to show rejection and settings changes yield no optional launch contribution and do not veto valid startup.
- [x] 1.2 Isolate invalid optional launch payloads without weakening required role or environment validation; controller/worker tests must preserve literal argv, cwd, role labels and coordinator PATH and reject required gate, target and account-isolation failures.
- [x] 1.3 Extend targeted launch regressions for local/remote ordinary profiles and Claude Code Start Crew with refused identity/elevation, unavailable SSH, missing/outdated runtime, ownership/ACL failures, malformed output and timeout; assert the worker is called once, no failed preparation environment is applied and no launch-failure toast is emitted.
- [x] 1.4 Keep successful preparation and disabled never-announced host behavior covered by the existing fake-home tests; update the agent-discovery section of docs/TRELLO.md to describe degraded startup, stale-note limits and unchanged CLI authority.

## 2. Trello preparation retains secure refusals and quiet actionable diagnostics

- [ ] 2.1 Preserve an allowlisted preparation refusal category without raw process output or a fabricated ownership diagnosis; injected hostile error fixtures must yield silence or at most one neutral sanitized note per launch.
- [ ] 2.2 Obtain a sanitized read-only category for the original execution-machine failure where access permits, or explicitly record unavailable evidence; document whether PR #117 owns the underlying SSH remedy without changing its bootstrap, ACL or Settings setup implementation.
- [ ] 2.3 Add or retain focused fake-home assertions that refused ownership, runtime and storage checks cannot grant preparation-provided Trello access, overwrite unknown skills, substitute a local host or alter private authorization; run only the affected launch/discovery security tests.
- [ ] 2.4 Record the supported refusal categories, recovery through existing explicit setup and same-user ambient-access limitation in docs/TRELLO.md; validate this change with openspec validate trello-prep-nonblocking --strict and list targeted test results without claiming live pc2 or provider coverage.
