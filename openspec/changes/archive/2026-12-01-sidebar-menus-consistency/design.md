# Design

## Context

See `proposal.md` for motivation. `agents/main.js` currently keeps one ephemeral folded Set for groups and sub-agents; its sort menu and Spaces' icon menu are separate `openOverlay` views. Git's `disclosureButton` already uses `ui.dropdown` (native Popover), `panel-kit.optionsMenu`, captured single-use callbacks and a dedicated focus handle. PR 145 fixed coordinator menu identity by matching frame and event keys; preserve that guard. PR 138's `RepositoryDisclosure` rejects lower save revisions and accepts newer cross-view changes.

## Goals / Non-Goals

**Goals:** Reuse the production Git pattern and its tested save ordering without a second popup-position or pointer-toggle implementation; preserve group identities and existing action guards.

**Non-Goals:** Machine-group merging, coordinator loading fixes, read scheduling changes, native patches, live installation, new menu options beyond the brief, or changing Git scope values and authority.

## Decisions

1. **Share the existing implementation, not a visual copy.** Reuse `panel-kit.optionsMenu` for all three menus and `ui.dropdown` for one native Popover owner per trigger. Extract the narrow options-trigger/open-state shell from Git to the shared kit if required for direct reuse; keep Git context identity and action callbacks feature-owned. Package shared helpers/assets through canonical mappings. Separate per-feature overlays or handwritten coordinates were rejected because they retain the same-trigger and anchoring defects.
2. **Native owns pointer toggling.** Remove overlay-opening click/mouse-down handlers from Spaces/Agents triggers rather than adding an inversion handler alongside Popover. Use right-aligned below anchoring and the existing shared placement helper for bottom-edge flipping; let native window accommodation handle clipping. Reuse focus handling, Escape/outside dismissal, row navigation and one-shot selection. Row selection closes Spaces too, superseding its old multi-toggle stays-open behavior as requested; plugin action freshness remains intact.
3. **Generalize revisioned disclosure minimally.** Factor Git's collapsed-default/exception/save-revision policy into a shared helper with configurable storage keys and identity normalization; keep Git's current keys, canonicalization, legacy import and behavior unchanged. Agents gets its own client-local key, preserves case-sensitive existing group identities and separates group state from sub-agent folds. Default expanded, bulk choices clear exceptions, individual group choices persist independently. Do not copy a second persistence algorithm or treat raw group IDs as repository names.
4. **Capture desired state once.** Agents bulk rows capture Collapse/Expand at opening, consume once, and recheck actionable groups at activation. Opening performs no fold or write. Omit the bulk row without groups; use existing disabled styling for unavailable presentation. Reconcile revisioned saved state before group publication; do not mutate grouping/order policy. Both Priority and Space groups, including Pinned, use the same disclosure default; sub-agent folds remain outside bulk actions.
5. **Keep Git captions local.** Change the section and two displayed labels only, retaining the tasks/all values, default, checks, icons and callbacks. Do not edit aggregate/page-loading controller logic or weaken PR 145's exact-source guard.

## Risks / Trade-offs

- [Shared-file overlap] → Agents' integration touches fold checks near `agents-merge-machine-groups`; keep group construction/order unchanged and bind disclosure to the groups that renderer supplies. Git's menu rows share `main.js` with PR 149, but loading helpers and controllers remain untouched. Reconcile actual conflicts explicitly rather than restoring older files wholesale.
- [Native regression hidden by mocks] → After approval, extend the existing disposable native fixture approach with production Spaces/Agents/Git renderers and synthetic topology/transport only. Use actual pointer presses and keyboard events at 100% and 130%; record popover/trigger geometry and screenshots for below placement, near-bottom flip, same-trigger close, outside/Escape close, focus return and every row action. Exercise ordinary and coordinator Git, both Agents grouping modes, empty/disabled bulk state and post-refresh saved folds.
- [Storage extraction regresses Git] → Retain snapshot-order, single-use, bootstrap-disable and exact-identity tests; add Agents stale-snapshot, recreation and newer cross-view ABA cases. Persistence refusal retains in-memory choice; no new error UI.
- [Spaces action lifecycle changes] → Keep existing built-in/plugin toggle semantics and disabled-plugin guards, explicitly assert selection now closes and the next open reflects the saved check.

## Migration Plan

No host/Core document or Git scope migration. Preserve Git storage bytes/keys and unsupported-data behavior; Agents' absent new record means expanded groups. Update affected README/testing guidance during implementation. Native proof uses an isolated App/Core home with no credentials, terminals or live deployment; keep screenshots, scratch and shutdown receipts in the crew task folder and stop every started process before reporting. Rollback uses source/deployment tooling, not installed-file editing.
