# Tasks

## 1. Collapsed groups retain one indicator with corrected precedence

- [x] 1.1 Replace distinct-state rendering with a single Needs you > Working > Done selection, preserving silent Idle and Priority headers; verify member-order permutations, all Done, Done+Idle, Blocked mixtures, unknown states and Pinned/remote/nested normalization in agents-grouping.
- [x] 1.2 Restore the original single 16px status slot, 4px gap and name width with no multi-slot wrapper; verify exact one-indicator structure, unchanged Needs you tile, shared Working pulse and count/chevron axes at both zooms in agents-dot-column and header-trailing-column.
- [x] 1.3 Reconcile proposal, design, spec delta, README, testing guidance and PR wording with the person's withdrawal; verify the ten affected ciTestPlan entries pass without the full suite and the trusted read-only re-finalization path validates the updated archive.

## 2. Disposable native fixture covers single-indicator precedence at both zooms

- [x] 2.1 Update the isolated native fixture to assert original one-slot geometry and include Working+Done, all Done, Done+Idle, Needs you, Idle-only, long names, Pinned, remote/merged membership and nested Working; verify baseline/current runs at 100%/130% with native bounds and inspected screenshots.
- [x] 2.2 Record native pulse samples and unchanged name/count/chevron geometry in testing guidance; verify every disposable App/Core stops and the current report identifies the new proof rather than the withdrawn multi-indicator result.
