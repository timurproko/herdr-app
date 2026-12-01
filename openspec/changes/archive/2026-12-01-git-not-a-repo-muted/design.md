# Design

## Context

See `proposal.md` for motivation. Both supplied screenshots were read: the target is exactly the plain muted top-left “No open pull requests” text, not a red message with its colour overridden.

`main.js` already owns the shared `bodyMessage()` element with a 28px header-aligned row, `U.meta` text and native wrapping. `renderPullList()` uses that element for empty states but sets its error flag from any nonempty error string. `ordinaryReadNotices()` explicitly excludes “Not a git repository” from the footer, so that string instead reaches the body with error treatment. “No GitHub repository” currently follows the generic red read-footer path. `notice-footer.js`, unified in PR 142, owns the shared info-card/footer shell, not a semantic classifier.

## Goals / Non-Goals

**Goals:** Resolve absence at the feedback-classification boundary shared with notice projection, then use the existing empty element without error presentation. Preserve real-failure severity and existing recovery.

**Non-Goals:** No new colours, elements, messages, buttons, options, retry schedules or coordinator fallback. No native changes, live deployment, broad error rewriting or global message-style change.

## Decisions

1. **Classify only the exact authoritative absence states.** Share a small pure classification near the notice-footer helper, consumed by body/footer projection. “Not a git repository” and “No GitHub repository” are empty information, not read failures. Do not infer absence from arbitrary “not found” or permission text. This avoids a one-off colour exception in `bodyMessage()` and avoids reclassifying real failures.
2. **Use the same empty-state element and defaults.** Route both absence messages to the ordinary `git-empty` body element used for “No open pull requests”, without the error flag, footer, info icon or card. Keep the existing strings. No different sentence form is needed. Loading keeps its separate existing blue dot/text treatment.
3. **Leave read classification/admission intact.** A repository with no GitHub remote can still be rechecked through its existing actionable-read recovery; presentation classification must not change its retry kind, authority or cache lifetime. Coordinator confirmed missing-PR suppression and access diagnosis remain untouched.
4. **Exercise production render paths, not just a helper.** Extend the two requested regression files with actual root/pull error and immutable entry-projection cases. Compare absence with ordinary empty text at 100%/130%, including colour, text size, weight, text anchor, row height and padding, with no footer. Assert genuine failures still use the real footer and red treatment. A direct helper call without the original error flag would not reproduce this bug.

## Error-colour Audit

| State / source | Classification and disposition |
| --- | --- |
| Not a git repository (`repository-controller.js` → body) | Ordinary absence; change to standard body empty state. |
| No GitHub repository (`pulls.js`, repository kind → footer) | Same ordinary absence; change to standard body empty state. |
| Sign in first / repository-qualified account sign-in refusal | Real authentication failure; retain red footer. |
| GitHub CLI (gh) is not installed | Real missing prerequisite; retain red footer. |
| Repository or pull request not accessible / repository-qualified account access refusal | Real permission failure; retain red footer. |
| Repository or pull request not found / canonical repository not found | Real unresolved requested resource; retain red footer. Exact authoritative missing task PRs already suppress themselves and remain silent. |
| Could not read repository or branch; Repository read interrupted | Real local read failure; retain applicable red footer. |
| Could not read linked pull request; Pull request read interrupted | Real association/read failure; retain applicable red footer. |
| Repository machine unavailable; reconnect or refresh to retry | Real unavailable source; retain red footer. |
| Page read errors and combined “Could not read some pull requests” summaries | Real partial/request failure; retain scoped red footer and last-good rows. |
| Rate limit, server/network failures, invalid responses and abnormal execution | Genuine failed reads, not absence. Current policy often suppresses immediate text and retries quietly; preserve that policy, not introduce red notices. Existing delayed “GitHub is not responding. Retrying.” stays neutral. |
| Merge-conflict marker, failed CI, Changes requested verdict | Real attention states in PR metadata; retain their existing red. |
| Closed PR state icon | Intentional lifecycle colour, not an empty/error message; retain unchanged. |
| Ghost/retained error render branches | Presentation of the same scoped failure facts; preserve treatment, do not add special colours. |

“Row unavailable; refresh to retry” already uses muted fallback text; setup/enrollment cards, empty tabs, No folder and Loading are not red errors and remain unchanged.

## Risks / Trade-offs

- **Accidentally hiding auth/access errors** → Exact absence classification only, with positive failure assertions in both ordinary and coordinator footer paths.
- **A colour-only regression passes while the wrong element remains** → Assert the `git-empty` path and absence of `git-read-footer`, then compare full styling and geometry with a normal empty tab.
- **Native pixels differ from synthetic geometry** → Tests prove production render trees and logical layout, not desktop pixels; any later native proof must use a disposable app home and write pictures outside the checkout.

## Migration Plan

After plan approval, implement and run only focused tests, publish the branch and update the draft PR outcomes. No persisted data or migration is involved; reverting the source commit restores previous presentation. No app or server has been started for planning.
