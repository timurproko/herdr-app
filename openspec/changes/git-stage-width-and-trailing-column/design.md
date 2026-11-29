# Design

## Context

See proposal.md for motivation and the two spec deltas for behavior. This is a plan only, grounded in main head 8d17794. No implementation source has been changed. The parallel git-controller-split task owns controller restructuring; this change owns narrow row/header presentation edits and shared visual helpers.

### Verified stage-width cause

`src/plugins/git/mod/main.js:1050–1090` explicitly probes Build 8888888888888888, Review, Approved and Changes requested with 6px padding. Its `v_flex().flex_none().items_start()` measures intrinsic content inside an invisible zero-sized clipped wrapper. The resulting width is stored in `stageBoxWidths`, an eight-entry cache keyed **only by zoom**, and the probe disappears after the first measurement at that zoom. Both `stageChip` and `verdictChip` apply that common minimum. The stage element is flex-none: the observed width is not a fill/flex expansion, nor a running maximum of previously displayed labels. It is an intentionally oversized fixed probe; the cache can additionally become stale after an interface-font change.

Existing tests deliberately enforce the sixteen-digit policy. `openspec/specs/plugin-integrations/spec.md` also currently requires it, so this is an explicit spec change, not merely deletion of a mistaken test.

Native before evidence from the unmodified production renderer in `tests/features/pr-stage-native.mjs --run --sizing`:

| Zoom | Ordinary and coordinator stage/verdict width | Height |
| --- | --- | --- |
| 100% | 160 native layout pixels | 18 |
| 130% | 208 native layout pixels | 23.5 (native rounding) |

Build, Build 2, Build 10, Build 99, Review, Approved and the absent-in-normal-use sixteen-digit caption all use exactly that width. This was reproduced without real agents/GitHub. Receipts under the crew task's before-100 and before-130 directories record no native errors and both App/Core stopped. These are native size callbacks, not widths guessed from the 2x screenshots.

### Verdict location and frequency: approval choice

`pulls.js:600` maps only GitHub APPROVED and CHANGES_REQUESTED to `pr.review`. `row-presentation.js:14` turns these into Approved or Changes requested. `renderPullRow` inserts **one optional review item per PR**, after tasks/checks and before the right-aligned GitHub labels/stage group, in the **left** metadata run. The same renderer serves ordinary/coordinator Open/Closed, pinned and ghost rows. A verdict can coexist with one stage; Changes requested is never returned by `stageDescriptor` or MANAGED_STAGES. `pullLine` already yields the whole review item before clipping the label group. The native fixture has one Changes requested verdict per synthetic view, not a count of actual user PRs.

**Proposed choice for explicit approval:** retain full natural-width verdict text only on its own row, excluded from the shared stage size; keep the existing single-element verdict, action and overflow priority. The alternative is shortening the verdict caption and exposing its full text in a tooltip. The proposed delta describes the natural-width option; do not implement until the person selects it or approves that option explicitly. No live repository inventory is needed to settle this choice.

### Header-type row inventory and current differences

Offsets below are logical pixels from the relevant panel's **inner** right edge; include the panel border separately in measurements. Nested list padding is included. Glyph centres, not SVG ink extents, are the comparison.

| Surface / renderer | Current trailing layout | Resulting centre / differences |
| --- | --- | --- |
| Git ordinary and coordinator main header, `main.js:1912,2077` | `headerTools` absolute right 8, 24px targets, gap 4 | Centre 20; Refresh/Pin/Close already evenly spaced |
| Files main header, `src/plugins/files/mod/main.js:596` | Same `headerTools` helper and 24px tools | Centre 20; must follow any shared adjustment rather than drift from Git |
| Git Open/Closed strip, both render paths | Strip px(4), 24px disclosure | Centre 16: 4px farther right than main-header Close |
| Git ordinary/coordinator repository headers and retained-origin ghost headers | List inset 7 inside 1px panel border, header pr(3), 24px slot | Centre 22: 2px farther left than Close; 6px from bulk disclosure |
| Git PR stages, labels, fallback robots, pinned and swap rows | Same list inset 7 and PR pr(3); stage ends at content edge; robot target 24 | Stage edge 10 from inner edge, robot centre 22; neither is main-header centre 20 |
| Spaces/Agents top headings | Header pr(6), 28px options target | Centre 20, coincidentally equal to pane/Git Close, but independent constants |
| Spaces machine row | `sidebarScroll` px(8), section trailingInset 0, 24px disclosure; row gap `INLINE_RENAME.actionGap=2`; status/action group gap 3 | Chevron centre 20, plus/count axis one 24px slot + 2px left; not the header tools' 4px gap |
| Spaces connected parent count/chevron | Space px(8) inside list px(8); metadata mr(-8), 24px centred count/disclosure, gap 2 | Chevron centre 20; negative margins and rename constants recreate the machine axis independently |
| Spaces rename Confirm/Cancel and childless Crew/worktree metadata | Editor mr(-8); 24px tools gap 2 shared with tab rename; childless label margin uses glyph half-width; worktree mr(-4) | Cancel axis coincides today, but would not follow a changed header inset; metadata offsets must derive from the same axis without creating missing rails |
| Agents group count/chevron | List px(8), header pr(0), 24px disclosure; meta gap 6 and numeric-slot compensation `7+6-gap+(16-trailingSize)/2` | Chevron centre 20; count layout has its own compensated rail, not one adjacent-column policy |
| Custom terminal/agent/program/Start/file pane headers, split/remote/focused variants | `headerTools` right 8, 24px targets, gap 4; `actionWidth` independently repeats target/gap math | Centre 20; tool reservation must derive from the same definition as positioning |
| Workspace brand/sidebar-toggle header, `workspace-chrome/main.js` | pr(8), 28px target, gap 4; compact centred | Expanded centre 22, independent of Spaces/Agents options centre 20; use the same target-size compensation |
| Shared modal title rows, `ui.js:dialogHeader` | pr(8), 28px Close target, gap 8 (Settings/Usage override to 4), plus caller-provided tools | Centre 22; route through the shared derivation without changing modal body margins, 48px height or hit targets |

Generic sidebar plugin titles use sidebar chrome and inherit its rail; shell title dropdowns do not themselves define a trailing rail. Plain Settings/provider headings without trailing tools, file-tree expander content, menu-item arrows, tab-close buttons inside tabs, sidebar footers/status bars and native OS/window frames are not panel header-type rows. Native stock pane/peek chrome is Herdr-owned and excluded; this plan adds no native patch. Shared dialogHeader consumers include Settings, Usage, Jump, worktree, confirmation, machine-add and panel-kit dialogs; update the helper, not each caller. Existing optional frame users inherit the helper only through their existing packaging/opt-in, with no new native patch opt-in.

## Goals / Non-Goals

**Goals:** compact equal stage buttons; one explicit trailing geometry definition rather than another Git-specific inset; complete-renderer tests which include borders, scroll gutters and target sizes; font/zoom-correct native measurement without per-row probes or timers.

**Non-Goals:** Git controller split, new stages or rounds, changing PR facts, request scheduling, selection/pinning mechanics, Crew operations, sorting/folding persistence, tool semantics, host binaries, live deployment or restarting the working desktop.

## Decisions

1. **Finite stage probe, fixed outer size.** Measure the actual supported names from MANAGED_STAGES and every Build 2–99 caption with the interface font/style used by visible chips. Use exactly maximum text width plus 12 logical pixels, not a character estimate, fill width or previous-caption maximum. Retain one bounded panel-level probe; no per-row intrinsic probes or frame scheduler. Replace stage min-width-only sizing with a constrained fixed size so long rounds cannot grow it. Long captions retain their original data and gain an overflow-only full-caption tooltip. Independent verdict controls use their own natural width if that proposed choice is approved.
2. **Font/style participates in identity.** Use the frame's existing settings snapshot to key measurements by effective interface font family, relevant size/weight/style and zoom. Reprobe at unchanged zoom when that signature changes; bounded caching remains allowed only for exact signatures. Callback publication checks the same signature and current presentation lifecycle. This preserves the current no-native-settings-read-per-row guard. Inspect exact effective settings keys in the existing host declarations/runtime fixture during implementation rather than assuming terminal font settings are UI settings.
3. **One trailing-column definition in `src/ui/ui.js`.** Proposed defaults preserve the already-common main-header axis: slot 24, slot-right inset 8, adjacent gap 4; derive centre inset as 8+24/2=20. Position a differently sized target of width w at centreInset-w/2 (thus a preserved 28px options button has right inset 6). Derive tool-group reservation from count/slot/gap; do not repeat `24*n+4*(n-1)` in pane code. Derive nested row padding from panel-inner-edge coordinates minus enclosing list gutters. Keep the existing 8px outer highlight gutters and radii.
4. **Stage edge deliberately equals icon centre.** The requested stage right edge is on the same vertical axis as Close/disclosure **centres**, not merely on their square targets' right boundary. This supersedes Git's old 3px inner trailing control inset. Apply that anchor to the right-aligned stage/label group while keeping stage-specific clipping inside its fixed box; fallback robot glyphs instead centre on the icon axis. Test these as separate edge-versus-centre assertions so a slot-edge equality cannot falsely pass.
5. **All header consumers, no independent opt-outs.** `headerTools`, `sidebarSectionHeader`, disclosure/numeric helpers and dialogHeader consume the definition; Git's strip, rows and retained headers, Spaces/Agents headings and group metadata, pane action reservation and workspace heading use derived helpers. Preserve native 24px and 28px hit sizes and SVG sizes. Numeric count rails and machine-plus/rename-confirm controls use the adjacent shared column; migrate the common rename action gap (including its tab consumer) so Cancel/Confirm do not split from Chevron/Plus. Keep childless metadata tied to the derived glyph edge without inventing count slots. Modal picker spacing remains content spacing; adjacent icon tool spacing derives from the shared gap.
6. **One reviewable PR, three sequential outcomes.** Stage sizing; shared definition plus right-sidebar consumers; remaining left-sidebar/pane/modal consumers and cross-surface mutation proof. The implementation edits approximately nine presentation modules and their focused tests, not multiple controllers. If that estimate proves wrong after approval, stop for a scope/split decision rather than quietly shipping a Git-only exception.

## Risks / Trade-offs

- [Existing specs/tests encode 16-digit stages and 3px Git control inset] → Supersede those assertions explicitly while retaining independent 74px/title/overflow/target tests; never weaken render-budget guards.
- [Natural-width verdict choice changes the current equal-stage-and-verdict policy] → Obtain the requested explicit decision before applying; leave stage-width independence unchanged in either alternative.
- [Font change at the same zoom reuses native probe element identities] → Key the probe and cached facts by style signature and reject retired callbacks; test wide-to-narrow and narrow-to-wide transitions.
- [24px/28px targets and modal/body gutters differ] → Centre targets using derived offsets, preserve hit bounds and heights, include full parent geometry rather than source-string-only assertions.
- [Compact rail currently centres singleton controls] → Present header controls follow the same inner-edge axis; intentionally absent controls remain absent, and no rail/header height changes. Check narrow widths for fit at both zooms.
- [Stage-edge-to-icon-centre alignment moves the label-group anchor left] → Compact stages free substantially more width; compare before/after task/check/review visibility at narrow widths and keep left-run overflow priorities unchanged.
- [Parallel controller extraction moves presentation methods] → Keep the source diff confined to presentation and coordinate/reapply those methods at their new path; do not bundle the extraction.

## Validation and migration

Keep scratch, pictures and receipts in `C:/Users/tprokopiev/.crew/tasks/git-stage-button-width`. Baseline native measurements already exist; implementation must add paired after evidence and wider-font before/after at both zooms. Use the checksum-verified 0.1.18 fixture executable and synthetic agents/PRs only, recording native box sizes, right-axis coordinates, font identity, errors and confirmed App/Core shutdown in finally. No production desktop or terminal is touched.

Extend targeted `git-stage-box-geometry`, `git-stage-chips`, `pr-stage-native-contract`, `git-right-edge`, `git-row-geometry`, `git-row-render-budget`, `spaces-worktree-layout`, `inline-rename-layout`, `agents-grouping` and `sidebar-plugins` fixtures as applicable. Add one complete-renderer cross-surface test at 100%/130%, including compact/expanded and folded/open variants. Inject a changed shared inset and gap into the real module graph: every named consumer must move by the corresponding derived delta, with no copied oracle constants. Preserve hit sizes and ensure Refresh/Pin/Close spacing stays even. Run only targeted tests, not the full suite.

Update README, architecture/testing guidance and the header ownership inventory with the new rule. Build customization output only; normal reviewed deployment follows separately after merge. There is no stored-data migration. Rollback restores source/helper output; no personal preferences or accepted round metadata are rewritten.
