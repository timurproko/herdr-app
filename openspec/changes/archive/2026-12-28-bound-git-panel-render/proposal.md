## Why

The native render deadline can be hit even with three visible PRs: unchanged coordinator redraws rebind Crew and revisit the full task inventory and repositories. In a windowless replay of #224, the same 97-element Git tree grew from 30 to 2,530 Crew task-state reads when historical tasks and topology were added.

## What Changes

- Keep synchronous reconciliation and one fresh topology capture. Reduce and index Git-relevant Crew facts when the source changes, use a compact frame revision, and skip irrelevant notice checks without losing rows or errors.
- Give an unfinished Git paint independent, coalesced retries after about one, two, then four seconds, without changing the native deadline/banner.

## Capabilities

### Modified Capabilities

- `plugin-integrations`: Bound Git paint work and make interrupted render recovery independent of refresh traffic.

## Impact

Git panel and its Crew presentation inputs only. Develop against a verified local merge of #224; publish only after its merge is confirmed. Leave other panels, native code and refresh authority unchanged. Use windowless evidence only.
