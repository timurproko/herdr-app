# Tasks

## 1. Pinned Usage retains known values across refreshes and saved-cache restoration

- [x] 1.1 Add validated, pin-scoped display history to the existing private per-machine Usage cache, preserving it through accepted full/provider/account refresh and reset publication paths; cover empty arrays, missing accounts/windows, null/nonfinite values, repeated failures and exact identity isolation with synthetic store/model assertions.
- [x] 1.2 Update summary selection and rendering to keep known percentages through stale, loading, timeout, failure and disabled-check states, replacing only matching numeric facts; extend real summary-renderer regressions for zero, first-ever unknown pins, Used/Remaining, multiple accounts, compact hover/accessibility, local/remote switches and unchanged geometry/navigation.
- [x] 1.3 Add serialized-cache restoration and obsolete-generation/reset-ordering coverage proving recreated views show prior values before collection and retained low quotas grant no automatic reset or availability authority; retain existing dialog recovery and no-fabricated-refill assertions.
- [x] 1.4 Update the Usage architecture paragraph to describe persistent last-known sidebar display separately from strict collection/dialog freshness, and document fixture-only restoration limits; verify wording against the new spec scenarios and targeted assertions.
- [x] 1.5 Build fresh customization packages with `npm run build`, then run only `node dist/scripts/usage.test.mjs`, `node dist/scripts/usage-summary.test.mjs`, `node dist/scripts/sidebar-usage.test.mjs`, `node --experimental-vm-modules tests/usage-auto-reset.test.mjs` and the affected reset-consumer/ordering fixtures; record actual results without running the full suite or reading live credentials.
