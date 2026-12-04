# Design

## Context

See `proposal.md` for motivation and the seven requested outcomes. The branch starts at `8eeef7ed29097e4e5eab25d6f7cd4e048382899d` (Browser round two).

Observed source facts:
- `src/plugins/browser/mod/main.js::displayMenu` supplies a custom surface with `.w(280).p(4).gap(2)`, raw `menuHeading` calls, and a hardcoded placement height. Spaces uses `panel-kit.optionsMenu`, shared width limits, and section headings with 30-unit height and 8-unit horizontal/top inset plus 4-unit bottom inset.
- `src/ui/ui.js::menuRow` currently emits label, trailing element, then hint. Supplying the selected check as trailing therefore puts DPI/cap text beyond the check.
- `DisplayPreferences` has Medium fallback paths in fresh records, reads and writes. Version-2 explicit choices and version-1 compatibility migration already have revision arbitration and must not be reset wholesale.
- The empty-tab text originates in the catch around `BrowserService.publishFrame`, not a deliberate empty-state message. Acquisition starts screencast on `about:blank` before the view sends its first resize; `Frames.put` validates metadata/raster bounds and writes an owned frame/manifest. The screenshot alone does not establish which validation or IO condition threw. Do not claim that a particular condition has been reproduced yet.
- Browser currently renders FPS in a 64-unit toolbar slot. WorkspaceStatus builds ordered items beginning with machine, then branch/account/preview, using `StatusReveal`. Treating the numeric FPS as that helper's change identity would cause repeated reveal animations.

## Goals / Non-Goals

**Goals:** Fix the empty-tab cause in capture/publication, make menu geometry genuinely shared, preserve saved intent, and expose only the active Browser's measured throughput in ordinary status chrome.

**Non-Goals:** No headed browser or site challenge bypass, tier/encoding/performance redesign, new desktop/native patch, production-home mutation, new polling service, full local suite, or unrelated menu restyling. Existing page errors and explicit external opening retain their semantics.

## Decisions

### 1. Diagnose and fix frame production, not rendering suppression

Before changing the capture path, reproduce a no-URL open against the existing worker in a disposable native host. Capture the precise exception privately at `Frames.put`/`publishFrame`, together with bounded metadata and resize timing, without logging page payloads, cookies or capability tokens. Distinguish invalid/transitional initial metadata, viewport-generation races, and frame/manifest IO errors. Turn the observed sequence into a service/storage regression.

Correct the proven producer/lifecycle precondition at acquisition, resize admission or frame validation, whichever the reproduction identifies. Initial blank-tab capture need not manufacture a display failure; do not make a blanket URL-based error suppression or remove the notice/error page. Preserve CDP ACKs, bounded queues, last-good buffers, owned-cache safeguards and genuine page failure recovery. This targeted diagnosis is necessary because the existing catch deliberately erases the exception; guessing from its UI text would not establish an exact original-exception diagnosis.

Implementation evidence: repeated native baseline opens at both zooms, including saved High, did not reproduce the original intermittent writer exception. The unconditional empty-document producer was directly observed and removed; the regression injects the same writer-failure path to establish blank admission versus requested-page error/recovery. The coordinator explicitly accepted this evidence limitation and adjusted task 1.1 on 2026-12-04; no original OS exception is claimed reproduced.

The coordinator added an empty-tab background requirement during implementation: root and page both use the same live `theme().background` pane/content token at first paint, connecting and ready-empty state, in light and dark. Deferring the unrequested blank screencast prevents a browser-painted blank raster from replacing that theme background. No state-specific colour or hard-coded production RGB is added; loaded documents retain their own image content. Cover the token invariant in both-theme render tests and compare native startup/empty pictures.

### 2. Browser uses the shared options composition

Extend the existing shared options composition to accept a non-selectable standard control row (Zoom) alongside ordinary selectable rows/sections. Move the current section-heading enclosure and row/surface geometry into reusable shared composition rather than copying the Spaces call chain into Browser. Keep `menuHeading`'s other callers compatible; no global reinterpretation of unrelated headings.

Browser supplies Zoom/Quality/Other content and actions to that composition. Other precedes Show FPS and Open in system browser. Reuse shared `MENU`, `U.row`, `U.rowGap`, `menuSurface`, `menuWidth` and `menuFootprint` rather than Browser-only padding, gaps, fixed width or 290-unit height. Keep the existing standard Zoom button treatment, fixed 44-unit percentage, keyboard controls, callback identity checks, native Popover dismissal and focus return.

### 3. Exact Quality-row presentation and stable width

The row looks like this (brackets illustrate columns and are not displayed):

```text
[High  DPI unverified] [flexible space] [✓]
[Max   1.00x cap     ] [flexible space] [ ]
```

Label followed by a shared gap and muted hint forms one left-side content run; there is no new dot, dash or other separator. The selected check occupies the final shared small-icon slot at the right inset. Every Quality row reserves that same trailing slot even when unchecked. Nothing is rendered after it. Show FPS uses the same trailing check alignment.

Add a reusable label-side detail/checked-row option to the shared row helper instead of changing the meaning of existing right-aligned shortcut hints. Existing callers retain their shortcut ordering by default. Share check-slot metrics; Browser owns only hint strings and selection facts.

Content-fit sizing uses shared min/max menu bounds, not `.w(280)` or sidebar width. Reserve the complete bounded possible hint/check footprint through shared natural-width measurement/reservation, and retain the resolved width for one opening. Live cap/DPI text, hover, check state and Zoom updates cannot resize an open menu. Clear that width on dismissal; a new opening may size again for its content. Do not pin an arbitrary generously oversized width. Native proof must measure width before/after live changes, not just compare static render trees.

### 4. High fallback without overriding saved intent

Change all no-choice UI preference fallbacks to High, including fresh records, supported missing-quality records, and unrelated Show FPS/Zoom writes. Preserve valid explicit version-2 remembered/per-tab choices and authoritative revision selection. Keep the previous version-1 mapping for explicit legacy choices (Low stays Low; old Medium/High/Max map to Medium); a missing legacy Quality is absence, not an explicit Medium choice. Preserve unknown versions/fields without overwrite. Existing valid saved Medium cannot reliably be distinguished from an implicit Medium persisted by an older release, so keep it rather than inventing intent or bulk-migrating it.

No capture-tier constants change: selected High still has the existing PNG/native-pixel contract.

### 5. FPS projection into the existing status bar

Browser remains the owner of `FrameRate` and the client-wide Show FPS preference. Add a narrow bounded client-local runtime projection/reader (packaged explicitly for Browser and WorkspaceStatus) containing only pane/tab identity, instance/generation, measured rate and freshness. No URL/title/history/transport-token or portable export. The instance token is an opaque local ownership key, not a transport capability. The coordinator also approved preferring optional `fps.displayText()` / `displayLabel()` methods supplied by the parallel throughput-policy change: bounded visible text/accessibility fields override the numeric fallback, without reading or projecting publication diagnostics in that mode. This branch does not edit the parallel change's `fps.js`. Use existing Browser frame/safety lifecycle to publish changed rate and idle decay; no per-frame cross-mod write or new repeating FPS timer. Retire only the owning instance's fact on close/disable/replacement; reject expired, persisted-from-an-old-session or superseded facts.

WorkspaceStatus resolves the active native tab in the current window/space, independently of terminal selection and the last focused background Browser. Match its exact Browser pane/current generation before showing a rate. For a mixed-pane tab use its focused Browser pane, or its sole unambiguous Browser pane; ambiguous candidates show no borrowed rate.

Insert the item immediately after machine and before branch/account/preview. Reuse the status bar's muted text, metadata font, small icon slot, baseline and item gaps. Use a fitting small outline activity/speed glyph, with a fixed-width number/suffix slot (the existing 64-unit numeric allowance is retained) so `0.0 fps`, `9.9 fps` and multi-digit values cannot move following items. Remove the toolbar readout and its conditional spacing entirely. Feed `StatusReveal` a stable source/visibility identity, not the changing numeric value, so rate updates do not hide/reveal the item or siblings. Hide and reclaim the whole item/gap when Show FPS is off, Browser is disabled, or the active tab is not Browser. Existing published-distinct-frame semantics and idle decay remain unchanged.

## Risks / Trade-offs

- Root cause not yet reproduced → make producer exception/sequence capture the first implementation step; do not ship a cosmetic suppression as a fix.
- Shared row changes can reorder shortcuts in unrelated menus → opt-in label-side detail contract and focused shared/Spaces/Agents/Git menu regressions.
- Intrinsic layout can silently expand despite a content-fit API → actual native bounds at both zooms, including hint and Zoom updates while open.
- Existing saved Medium lacks historical explicitness metadata → conservatively preserve all valid saved choices; do not infer a preference reset.
- Shared backing may persist runtime FPS bytes → freshness and current native instance/enable-generation validation prevent stale restoration; no browsing data is projected.
- StatusReveal may treat ticks as content changes → stable identity and repeated numeric-update tests with unchanged sibling geometry/visibility.
- Native proof can disrupt live sessions → isolated app/Core home, own browser/profile/local fixture, PID-targeted interaction, shutdown receipts, no production deployment.

## Validation and evidence after approval

Select affected entries from `ciTestPlan('win32')`; build only customization packages for packaged tests. Use CI's VM flag, source/packaged cwd and isolated home/temp environment, with all disposable output in `C:/Users/tprokopiev/.crew/tasks/browser-menu-polish` rather than the checkout. Do not invoke the full CI runner or `npm test`.

Planned slice: Browser service/buffer/start/display/quality/upgrade/chrome/zoom/fps-toggle/loading/external/ack-lane/review tests; plugin-local Browser FPS/lifecycle/tab tests when their consumers change; `panel-kit`, `sidebar-options`, `menu-popover`, `choice-menu`, `status-reveal`, `plugin-ui-contract`, `runtime-contract`, `architecture`, and packaged `scripts/workspace-status.test.mjs`. Add focused new regressions to the same CI-discovered test locations. Run only the entries actually affected by the final diff, recording each command/result.

Use the existing opt-in `tests/features/browser-polish-native.mjs` as the native proof foundation, with checksum-verified Herdr executable, `--controls --no-matrix`, app zoom 1 and 1.3, and baseline `8eeef7ed29097e4e5eab25d6f7cd4e048382899d`. Extend the narrow proof path if necessary for actual status composition, hint/check geometry and delayed blank-tab capture. Capture before/after empty tab and menu at both zooms (eight required pictures), plus enabled active-Browser FPS and its absent non-Browser/off state, matching dimensions/theme and recording OS DPI separately. Exercise same-icon/outside/Escape dismissal, row actions, stable width during Zoom/hint changes, empty-to-real-page navigation and a genuine failure. Retain the native screenshots and shutdown receipts outside the working copy. Stop every disposable App/Core/browser/server before reporting.

## Migration Plan

After approval implement the four PR outcomes in order, updating their matching task groups as each lands. Update Browser/testing docs for the new default, menu and FPS location. No version bump or reset of existing valid preference data is required. Rollback restores the prior source/packages without deleting saved choices or private profile data. This plan publication changes no runtime code and starts no disposable processes.
