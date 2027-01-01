# Tab-move App 0.1.21 and Core 0.1.23 review

## Decision

Reviewed App **0.1.21** and Core **0.1.23** for the private tab-move document adapter
(`src/integration/herdr/documents/tab-move-v1.cjs`). Runtime eligibility is still the
capability contract (App 0.1.15+, Core 0.1.19+, generation 1, required methods and a
recognized v1 layout). The reviewed lists are evidence only and grant no new permission.

One change was needed. App 0.1.21 adds optional layout keys to a pane node: `options`
and `link_handlers` (root only) and `corners`. The adapter's pane-field allowlist did not
know them, so a move of a tab carrying any of them would have been refused as an
unsupported layout. A move carries the whole tab object unchanged and never reads these
values, so they are now allowed. A regression test moves a tab that carries all three.

## Immutable evidence

- App 0.1.16 to 0.1.21: [compare](https://github.com/herdrdev/herdr-app/compare/034f8b85f7e6bb71f8ff55cb4a80c548b2578c0f...4e6c8b3b3a146925aeae9069d4c06d328c2c44a1)
- Core 0.1.22 to 0.1.23: [compare](https://github.com/herdrdev/herdr-core/compare/6e2984629fcd600b0165f69b2e5b0bda5985ec1c...d21484342a1431b018f41e753b328ad049983649)

## Findings

- **Document shape (App):** `Document::capture` and the pane tree shape are unchanged.
  The only `mirror.rs` change is the zoom restore rule in `View`, which is local view
  state and not part of the document. The `layout.rs` additions are the three optional
  keys above, the `Divider` type that replaces `Line` for `divider` (the adapter checks
  keys, not divider contents), and `ClonedFrom` and `Corners` validation.
- **Identity and routing (App):** `window.rs` changes gate when document operations run
  (`require_document`, `flush_documents`) and track legacy child lifetime per machine.
  They sit above the adapter, which performs its own `hello`, identity and expiry checks
  and does not depend on them.
- **Generation, methods and CAS (Core):** the `hello` generation stays 1. The
  `doc.get`, `doc.set`, `terminal.get`, `terminal.list` and `terminal.label` methods are
  unchanged, and the document store (`api/doc`, persistence) has no source change. The
  `hello` reply gains an additive `tail_offsets` field, which the adapter ignores.
- **`keep` semantics (Core):** `run --keep` now resumes a lost terminal with its OSC 7577
  command when one exists. The adapter does not send `keep`, and no source in this
  repository sets it.
- **Windows state writes (Core):** `write_atomic` now writes through one handle and syncs
  it. The file's create, truncate and rename steps are the same as before.
- **Host API (`window()` is nullable):** `window()` can now return `null` before the
  window exists. One consumer read `window().active` without a guard, in
  `src/features/spaces/main.js`; it now uses `window()?.active`. The other consumers
  already guard the read.

## Limits

No live Core or session test ran. The synthetic fixtures do not prove two-client
continuity or native CAS durability. The installed App 0.1.21 binary was not inspected.
