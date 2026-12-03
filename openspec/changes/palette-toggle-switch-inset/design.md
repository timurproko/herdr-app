# Design

## Context

See `proposal.md` for motivation. `workspace-status/main.js` opens `custom-palette` through `mod.open`, and its manifest declares a top popup. Keyboard binding policy targets that same mod. `Palette.close()` closes the current overlay, but source inspection alone does not establish the native outside-dismissal ordering; reproduce that ordering in a disposable host before choosing the smallest event guard.

The sidebar header's search icon explicitly opens `custom-picker`, whose input searches tabs, spaces and agents. It is not currently a command-palette opener and will not be redirected.

`Settings.row()` wraps arbitrary widgets with no right inset. The generic plugin renderer uses this method for page fields and `settings-kit.fieldRow()` for nested fields. End disclosures already use a 28px chevron slot, 14px glyph and half an 8px inset. Plugins cards have 14px padding and their own hanging section grid; PR 158 also reserves `END_COLUMN` for body actions versus section chevrons.

## Goals / Non-Goals

**Goals:** One activation produces one palette transition; shared Settings composition owns widget clearance; existing Plugins alignment and row divider widths survive.

**Non-Goals:** Native palette replacement, native binary or stock-file edits, changing search destinations, new settings, changing control sizes, altering plugin actions/consent, production deployment, live terminal or credential access.

## Decisions

### Palette: resolve toggle intent before outside dismissal can erase it

Retain the public overlay/mod route and the configured shortcut. Reproduce pointer-down → outside dismissal → trigger click and the reverse ordering in focused tests. Capture the activation's existing-open intent before dismissal and consume it once, or prevent that opener press from taking the outside-dismissal path where supported. Share any required bridge across actual command openers; reject stale overlay identities and clear state on teardown so Escape, external dismissal, reload and later independent clicks still work.

Do not use a time-based debounce or delayed reopening: those can swallow legitimate later clicks or produce flicker. Do not rely solely on visibility at click time, which is the suspected race. The native host's observed event order determines the minimal supported guard, not a new global input listener. Preserve native fallback and key-binding ownership/repair.

### Settings: reproduce the existing Plugins right-column rule everywhere

The person's clarification and `Clipboard.png` make Plugins > VS Code Remote authoritative: the plugin enable switch, both nested field switches and Reuse/New share one right edge; the section chevrons sit inside the same column. `Clipboard__1_.png` shows Usage's switches and Used/Remaining wrongly flush with divider ends. Do not invent a glyph-edge or switch-centre rule.

Promote the existing Plugins card/row geometry into shared Settings column metrics. Its card padding is 14 logical pixels (`U.control / 2`); its hanging disclosure uses the existing 8px bleed and 4px end padding. Thus the widget edge is 14px inside its containing surface, while the 28px chevron target's right edge is 10px inside (widget edge minus `U.gap / 2`), putting its centre 24px inside. These relationships, including existing enclosure borders, are the reference, not new independent constants. Ordinary page rows and page disclosures must reproduce the same relative right-column geometry against their divider/content boundary. A containing card that already supplies the inset must not receive it twice.

Own the metrics, widget slot and structural page/card compensation in the shared Settings kit and compose them through `Settings.row()`, nested field rows and disclosure rows. Keep original divider widths by reserving the widget inset inside the row, not shortening its rule. Preserve Plugins' existing card boundary, `END_COLUMN`, action/status grid and Add/Remove axes. Apply the same structural rule to every Settings section; no Usage-only margin, page-name exception or toggle-only padding.

Rejected alternatives: a Usage-only margin misses other pages; modifying toggle internals misses dropdowns/choices and moves unrelated switches; a blanket extra inset regresses Plugins; centre-only alignment does not supply the requested right clearance. The earlier proposed 11px glyph-edge inset is superseded by the person's explicit Plugins-reference clarification.

### Targeted verification and native proof

Use production-module/render-tree tests in the existing VM harness style. Cover all eleven Settings sections and page/card nesting at 100%/130% and a narrow supported width, varying shared metrics to catch copied constants. Include switch, segmented choice, dropdown and button slots, full divider widths and Plugins section/header/body rails.

Extend the existing opt-in disposable native fixture approach, not the normal test suite. Build customization output, use a verified installed/release Herdr executable, isolated App/Core homes and synthetic data with no real terminals or credentials. Capture baseline and changed Usage, Plugins > VS Code Remote, Look and Spaces at both zooms. Usage frames must show switches, Used/Remaining and Claude/Codex chevrons together; Plugins must show the plugin switch, nested switches, Reuse/New and section chevrons together. Look must show a segmented control or dropdown as the additional non-Usage control example. Also capture palette open → same-trigger closed → independent reopen, repeated shortcut, outside/Escape dismissal and sidebar picker destination. Real pointer/key input and frame/overlay observations must show no close/reopen flash; static screenshots alone are insufficient to establish that. Save pictures and shutdown receipts under `C:/Users/tprokopiev/.crew/tasks/palette-toggle-switch-inset`, never commit them. Stop every started App/Core/server in finally and confirm shutdown before reporting.

## Risks / Trade-offs

- Native popup dismissal may consume the trigger's pointer-down before its handler sees it → reproduce actual input order and use supported event capture/overlay ownership, with no arbitrary timer workaround.
- Persisted or stale cross-mod visibility could affect a later opening → bind transient intent to the current overlay/activation and invalidate on teardown/reload; do not persist toggle authority as a preference.
- A blanket inset would shift Plugins twice → explicit structural context and regression assertions preserve PR 158's existing positions.
- Mock geometry can miss GPUI wrapping or scrollbar behavior → compare actual before/after native pictures and record bounds at both zooms.
- The sidebar icon is a different search feature → preserve it and document its actual destination instead of changing navigation implicitly.

## Migration Plan

No settings/data migration or native patch opt-in. After approval, implement and publish outcomes in order, updating tasks and PR ticks as each lands. Build/deploy only into disposable verification homes. Rollback is reverting owned source and rebuilding; personal settings and native commands remain unchanged. Keep the PR draft and do not merge. No implementation or native process is started during this plan-only handoff.
