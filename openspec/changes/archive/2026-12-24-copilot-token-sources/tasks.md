# Tasks

## 1. Each machine reads Copilot CLI, Infinitary and a1/pi token sums as separate packed workers, unknown instead of zero

- [x] 1.1 Change `tokens.cjs` to uncached input (input minus cache read and write) and return `unknown` for NULL or numeric `created_at` at or after the window; keep its attribution.
- [x] 1.2 Add `tokens-infinitary.cjs`: schema check, `usage_events` by the `at` index, `usage_days` only for days before the oldest retained event in the same zone, registry `login` or the single-login rule, never `auth.json`.
- [x] 1.3 Add `tokens-sessions.cjs` for a1 and pi: mtime skip, line prefilter, per-file cache of 15-minute sums with offset reuse, 4 GiB / 20 s budget answering `indexing` when cut short, temp engine folders skipped.
- [x] 1.4 List both new workers in `compressedNodeWorkers` and the bundle; add worker tests with made-up stores and session files (sums, period edges, pruned days, attribution cases, unknown formats, cache reuse, budget) and keep every packed worker under the cap.

## 2. Every collection reads the token sources of all connected machines and keeps each machine's last read

- [x] 2.1 In `store.js`, run the three workers on this computer and every connected non-temporary machine in one job the quota job never waits for, each with its own timeout and written as it arrives to `custom.usage.<machineKey>.copilot-tokens` per worker, only on success and only if no newer read is stored, with a lease against duplicate reads; drop `cache.copilotTokens`.
- [x] 2.2 Add store tests: picker on this computer with calls on another computer, a hanging machine not delaying quotas or other machines, a newer read never replaced by an older one, a failed or offline machine keeping its read, midnight rollover, and quota reuse untouched.

## 3. The Copilot card and pins show the account total over machines with a split per machine and tool

- [x] 3.1 In `model.js`, sum current-period reads per login over machines into one view with per-machine and per-tool parts, missing and offline machines with age, left-out sources, and Unknown when credits show use but no source has records or when an incomplete total is 0.
- [x] 3.2 In `main.js` token rows only, show no scope line above complete rows and one short status line otherwise, values with a plus when incomplete, one-line value hovers and the line naming another login; switch pins in `summaryHistory`/`summaryWindows` and the widget hover to the total.
- [x] 3.3 Add model and card tests, including existing token pins resolving unchanged; update README and `docs/PLUGIN-UI.md`.
