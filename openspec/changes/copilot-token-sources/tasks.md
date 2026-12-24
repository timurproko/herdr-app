# Tasks

## 1. Each machine reads Copilot CLI, Infinitary and a1/pi token sums as separate packed workers, unknown instead of zero

- [ ] 1.1 Change `tokens.cjs` to uncached input (input minus cache read and write) and return `unknown` for NULL or numeric `created_at` at or after the window; keep its attribution.
- [ ] 1.2 Add `tokens-infinitary.cjs`: schema check, `usage_events` by the `at` index, `usage_days` only for days before the oldest retained event in the same zone, registry `login` or the single-login rule, never `auth.json`.
- [ ] 1.3 Add `tokens-sessions.cjs` for a1 and pi: mtime skip, line prefilter, per-file cache of 15-minute sums with offset reuse, 512 MB / 20 s budget answering `unknown` when cut short, temp engine folders skipped.
- [ ] 1.4 List both new workers in `compressedNodeWorkers` and the bundle; add worker tests with made-up stores and session files (sums, period edges, pruned days, attribution cases, unknown formats, cache reuse, budget) and keep every packed worker under the cap.

## 2. Every collection reads the token sources of all connected machines and keeps each machine's last read

- [ ] 2.1 In `store.js`, run the three workers on this computer and every connected non-temporary machine in parallel on each collection, writing `custom.usage.<machineKey>.copilot-tokens` only on that machine's success; drop `cache.copilotTokens`.
- [ ] 2.2 Add store tests: picker on this computer with calls on another computer, a failed or offline machine keeping its read, midnight rollover, and quota reuse untouched.

## 3. The Copilot card and pins show the account total over machines with a split per machine and tool

- [ ] 3.1 In `model.js`, sum current-period reads per login over machines into one view with per-machine and per-tool parts, missing and offline machines with age, left-out sources, and Unknown when credits show use but no source has records.
- [ ] 3.2 In `main.js` token rows only, show the new scope line, value hovers and the line naming another login; switch pins in `summaryHistory`/`summaryWindows` and the widget hover to the total.
- [ ] 3.3 Add model and card tests, including existing token pins resolving unchanged; update README and `docs/PLUGIN-UI.md`.
