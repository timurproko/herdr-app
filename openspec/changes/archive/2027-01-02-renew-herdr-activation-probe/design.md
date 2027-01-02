# Design

## Context

`verifyActivation` checks that the run named by `HERDR_UPGRADE_PROBE_RUN_ID` is a successful manual no-write probe on the default branch, then compares a fingerprint of the migration workflow and tool files at that run's commit with the current default-branch head. The fingerprint covers `tools/contracts/`, the stock baseline tool and the tab-move document adapter, which every accepted migration updates. After the Herdr 0.1.21 migration merged, the fingerprints differed and the scheduled gate failed, skipping evaluation and publication.

## Decisions

- The named run keeps its role and every check on it: it must be a successful manual probe of this workflow on the default branch with a recorded probe step. It proves the maintainer activated publication.
- When its fingerprint no longer matches, the newest of the 30 most recent successful runs of this workflow on the default branch, newer than the named run, whose fingerprint matches and whose `Hosted no-write probe` job recorded a successful probe, renews it. Manual probes and scheduled renewal runs both count.
- When none exists, the gate outputs `renew=true` instead of failing. The evaluation job then runs as `Hosted no-write probe` with `--probe` and records its result, and the publish job does not run. That run is the renewal the next run finds.
- Only a run without refresh or version overrides renews, because only it probes the default-branch head. Other runs fail with a message naming how to renew.
- Renewal and publication stay in separate runs, as with the manual probe: a run writes only after a finished successful probe of the same files.

## Risks

- The first run after such a merge publishes nothing, so a proposal can arrive one run later. A manual probe run on the default branch right after the merge avoids that wait.
- A probe that fails, for example because a feed is unreachable, fails its run visibly and the next run tries again.
- The search reads at most one run list, one job list per candidate run and one tree per distinct commit, all with the existing read token.
