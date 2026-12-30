# Tasks

## 1. Shared muted refresh message and header progress

- [x] 1.1 Share Git’s existing empty row through panel-kit. Cover exact `Refreshing…` copy, empty-row styling, no indicator and unchanged error treatment in `tests/panel-kit.test.mjs` and Git render fixtures.
- [x] 1.2 Route ordinary, pending-agent and coordinator cold states through that row and the existing header glow. Compare geometry against settled empty results at 100% and 130% zoom and cover verification hints, notices, quiet retries and retained warm rows in targeted windowless Git tests.
- [x] 1.3 Reuse the same line lifecycle for cold and warm work. Exercise completion, failure, overlap, context retirement and static reduced motion in `tests/git-loading-line.test.mjs`.
- [x] 1.4 Update Files panel packaging and consumers. Cover sidebar header progress, muted pending text, headerless viewer text and unchanged file geometry and reads in focused Files tests.
- [x] 1.5 Update README and architecture guidance to match the tested states. Check for superseded dot or blue-label instructions and run only affected windowless fixtures.
