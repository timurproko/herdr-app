# Design

## Context

See proposal.md for motivation. `claudeReport()` builds `Fable · Weekly` from a `weekly_scoped` limit's `scope.model.display_name`; when the provider omits the model ID, that display name also supplies the window ID. Separately, `claudeResets()` derives `Overage_included reset` from `seven_day_overage_included`. Settings alone passes that raw reset name through `resetChoiceLabel()`, currently yielding Included overage reset; the dialog renders `g.name` directly.

A successful read-only GET to the collector's fixed official Claude usage endpoint on this machine showed one scoped weekly model with display_name Fable, rendered as `model:fable` / `Fable · Weekly`. Two model-specific grants had labels mentioning Fable and cleared exactly `five_hour` and `seven_day_overage_included`; the full grant also cleared `seven_day`. This establishes the display alias. No tokens, emails, account IDs, raw responses or reset claims are included in these artifacts. The inspection did not refresh credentials or write stores.

## Goals / Non-Goals

**Goals:** Keep all reset display normalization in the existing plugin model; apply it consistently to visible labels and dialog button accessibility labels; exercise aliases, unknown names and existing consent in focused regressions.

**Non-Goals:** Do not repair the difference between `model:overage_included` reset coverage and the `model:fable` display window ID. Changing coverage would alter automatic spending behavior and is expressly out of scope. Do not alter settings grouping, dimensions, truncation, reset actions, provider collection or persisted selections.

## Decisions

1. Extend `resetChoiceLabel()` so the verified Overage_included spelling and existing Included overage presentation alias resolve to Fable reset, while retaining Full reset and readable unknown fallback. Reuse that same function in `Usage.resetLine()` for its displayed name and accessibility label. Avoid a second dialog-specific mapping.
2. Leave `bridge.cjs`, raw report names and `resetTypes()` facts unchanged. Collector-side renaming can change fallback `unknown:<name>` type IDs and grouping; a display-only boundary avoids that risk and handles already-cached reports too.
3. Add model assertions for unchanged literal semantic IDs and selection keys, report immutability, preserved saved selections and unchanged candidate applicability. Extend the existing rendered-dialog regression to compare actual dialog labels and accessible names against Settings choices for Fable, Full and unfamiliar underscore-containing types, including multiple grants. Rebuild customization output before packaged regressions; use inert fixtures only.
4. Update only naming prose in README and testing guidance as needed. Do not edit the generic Settings renderer or layouts touched by PR 132. During later finalization, retain any concurrently landed grouping wording and change only the reset-name scenarios in the existing requirement.

## Risks / Trade-offs

- [Provider may repurpose the alias] → The mapping is grounded in the live response and documented here; a future semantic provider change needs separate evidence and review, not inference from the word overage.
- [A readable model name could be mistaken for new automatic-reset authority] → Keep all coverage, type IDs, consent keys, candidate checks and timing unchanged, with explicit negative applicability tests.
- [Another PR changes the same Settings requirement] → Keep code edits outside the Settings renderer and preserve concurrent layout/spec changes when reconciling the naming delta.

## Migration Plan

No preference migration or provider operation is needed. After approval, publish ordinary source/package changes through the normal project path. Reverting presentation code restores prior labels without rewriting saved selections or spending records. Native deployment and live reset tests are not part of this task.
