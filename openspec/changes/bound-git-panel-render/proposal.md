## Why

The native render deadline can be hit even with three visible PRs: unchanged coordinator redraws rebind Crew and revisit the full task inventory and repositories. In a windowless replay of #224, the same 97-element Git tree grew from 30 to 2,530 Crew task-state reads when historical tasks and topology were added.

## What Changes

- Move fleet and repository work off paint; keep the first frame correct on selection, tab, fold, or scope changes.
- Give an unfinished Git paint one independent, coalesced retry, without relying on a new invalidation or changing the native deadline/banner.

## Capabilities

### Modified Capabilities

- `plugin-integrations`: Bound Git paint work and make interrupted render recovery independent of refresh traffic.

## Impact

Git panel and its Crew presentation inputs only. Build on #224 after its merge and the maintainer's approval; leave other panels, native code and refresh authority unchanged. Use windowless evidence only.
