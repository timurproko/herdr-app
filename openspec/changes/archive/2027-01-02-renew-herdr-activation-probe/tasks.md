# Tasks

## 1. Accept a renewed activation probe

- [x] 1.1 `verifyActivation` keeps every check on the named manual probe and, when its migration files differ, accepts the newest successful no-write probe run of the same files on the default branch; fake GitHub tests cover evaluations, other files and older runs being refused and a renewal being accepted.

## 2. Renew a stale probe in the scheduled run

- [x] 2.1 The gate outputs `renew` for a stale probe on a run without refresh or version overrides, and the workflow then runs the hosted no-write probe and skips publication; tests cover the gate output and the refused overrides.
- [x] 2.2 Update docs/HERDR-UPGRADES.md and the herdr-release-migrations delta for probe renewal.
