# Tasks

## 1. Verified empty coordinator scopes stay empty with two-host regression coverage

- [x] 1.1 Preserve a freshly verified coordinator's empty task context without requiring a child, remembered display or canonical task PR; the production-path regression fails before the gate removal and passes afterward with exact empty text and no fallback reads.
- [x] 1.2 Cover simultaneous local/pc2 sources, no-PR scouts, ordinary child selection, Open/Closed empty text, Current/All transitions, pending verification, obsolete replies/actions and explicit holds in the targeted machine-scope fixture.
- [x] 1.3 Document the empty-scope contract, update the former no-fleet fallback assertion, run the affected targeted fleet/Git tests, and preserve the unreproduced cross-host report and required owner snapshot as a separate documented follow-up.

The original investigation tasks 1.1–1.2 are removed from this change's scope with explicit coordinator approval. They are retained as follow-up work in `docs/GIT-SCOPE-FOLLOWUP.md`, not represented as completed investigation or a fixed cross-host leak. No additional runtime changes accompany this scope reconciliation.
