# Proposal

## Why

Git already receives each assigned GitHub label's colour, but its managed stage chip ignores that colour and recognises only three stages. The shared workflow now distinguishes review approval from merge readiness, so Git must display Ready and follow repository label recolours without a release.

## What Changes

- Recognise Build, Review, Approved and Ready using the documented case-insensitive managed names and historical aliases, with one deterministic conservative winner when assignments conflict.
- Derive readable, theme-aware stage text from the selected assigned label's colour, keeping the exact existing quiet dark chip fill and using a neutral fallback rather than a per-stage colour table.
- Keep labels authoritative regardless of CI/reviewDecision; retain the existing verified live ship/fix Build fallback only when no managed stage is assigned.
- Preserve plain captions, optional Build rounds, guarded agent navigation, fixed box sizing, 74px rows, reduced stage trailing gap and existing caches/read admission.
- Extend fixture regressions and the disposable native proof to four stages plus a recolour at 100% and 130%; document refresh and rename limits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Four label-derived stages and colour-driven chip presentation, Ready's guarded build-owner action, unchanged row geometry and label-refresh ownership.

## Impact

Primary source: `src/plugins/git/mod/pulls.js`, `main.js` and `label-colors.js`; existing page/target readers already request names and colours and need no added request. Relevant fixture tests, `tests/features/pr-stage-native.mjs`, README and testing guidance change during implementation. No GitHub label writes, manifest-fetch service, workflow adoption, permissions, native patches, production deployment or changes to Crew/MyWorkflows are included. This PR starts as planning artifacts only; implementation waits for approval.
