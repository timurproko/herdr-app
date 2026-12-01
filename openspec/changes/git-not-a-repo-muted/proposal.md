# Proposal

## Why

A folder outside Git is an ordinary empty state, but Git currently presents “Not a git repository” in error red. The person's reference requires the exact plain muted “No open pull requests” body presentation, not a recoloured error notice.

## What Changes

- Classify confirmed non-repository states as ordinary body feedback and render them through the existing empty-state element, with identical colour, size, weight, position and padding.
- Apply the same treatment to “No GitHub repository”, the other plainly equivalent repository-absence state; retain both existing wordings.
- Keep actionable failures in the existing pinned notice footer, preserving their error treatment and recovery semantics; retain existing quiet rate/network retry policy.
- Extend the existing empty-state and panel-error regressions and report an audit of every error-coloured Git state without broadening the UI.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Make ordinary repository absence explicitly share Git's standard muted body empty state while keeping real read failures distinct.

## Impact

Git feedback projection and rendering in `src/plugins/git/mod/main.js`, shared notice classification adjacent to `src/plugins/git/mod/notice-footer.js`, and targeted regressions in `tests/git-empty-state.test.mjs` and `tests/git-panel-errors.test.mjs`. No new colours, messages, controls, dependencies, repository reads, preference changes, native patches or deployment to the live app.
