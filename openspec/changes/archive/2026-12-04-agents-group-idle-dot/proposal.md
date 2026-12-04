# Proposal

## Why

Collapsed idle-only Agents groups currently have no status indicator, so a group such as core hides the grey Idle dot visible on its agent row. The requested behavior extends PR 169's single-indicator precedence to include Idle last.

## What Changes

- Use Needs you > Working > Done > Idle for collapsed Space and Pinned groups; unknown-only and empty membership contribute nothing.
- Reuse the existing row Idle dot and single status slot without changing count/chevron geometry, Working pulse, expanded headers or compact rows.
- Keep Priority headers indicator-free, as the existing specification requires.
- Update focused regression tests, the disposable native fixture, README and testing guidance.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: collapsed Agents group status precedence gains the grey Idle fallback while retaining the existing single-slot contract.

## Impact

`src/features/agents/main.js`, `tests/agents-grouping.test.mjs`, `tests/agents-dot-column.test.mjs`, `tests/features/agents-dot-native.mjs`, README and `docs/TESTING.md`. Existing shared status helpers and geometry remain authoritative; no host API, dependencies, preferences or native application changes.
