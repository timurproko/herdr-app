# Tasks

## 1. Coordinator model choices

- [x] 1.1 Remove the two mode results and their selection handlers. Document the saved captions in README and check that loading either mode or cancelling leaves the launch draft unchanged.
- [x] 1.2 Exercise the real page and modal together in the strict single-use harness in `tests/crew-models.test.mjs`: the first arrow selects a model, neither mode is offered, and only acceptance changes the launch draft.

## 2. Catalog-only model search

- [x] 2.1 Remove custom ID entry in all picker modes. Group eligible models by provider, show No matching models for empty results and document the reversal in README.
- [x] 2.2 Cover `astra` with four matches, `openai-codex/gpt-6.2` beside its longer match, an unmatched plain word, empty and exact queries and blocked coordinator IDs through the strict picker harness. Check both rendered results and acceptance.

## 3. Worker replacement and editing

- [x] 3.1 Route tier and rule Model activation through Add model. In strict page-plus-modal renders check preselection, including paged and unlisted rows, changed-only Accept and Enter, saved unlisted model handling, cancellation, stale events and drag suppression.
- [x] 3.2 Use indexed draft replacement with fresh-add choice resolution. Check unchanged neighbors, order, effort, floor, valid account retention, invalid account fallback, duplicate refusal, usage and ordinary Add behavior with targeted Crew fixtures.
- [x] 3.3 Reuse the Edit rule pencil after Effort as the sole Edit model trigger. Document both row actions in README. In strict wide and narrow renders check one pencil per row, unchanged editor fields, independent removal, inline Effort and rule editing.

## 4. Multi-select worker adds

- [x] 4.1 Add standard checkboxes, Accept (N) and pinned otherwise-hidden checked rows only to tier and rule adds. In strict renders check row and checkbox clicks, arrow focus, Space, zero-count gating, two Astra checks plus Opus across searches, paging, unchecking and cancellation. Check both single-choice callers still have no checkboxes.
- [x] 4.2 Resolve the ordered checks in one list edit and document the interaction in README. Exercise Enter and Accept, list defaults, pinned choices, duplicate and all-duplicate selections, empty searches, one draft change for tiers and rules and no write before Apply.

## 5. Worker column spacing

- [x] 5.1 Share the table gap and trailing action geometry across headers, wide rows and narrow wrapped lines. In strict tier and rule renders compare Model including × to Account separation with Floor to Effort, including long labels and aligned pencils.
- [x] 5.2 Run `node --experimental-vm-modules tests/crew-models.test.mjs` for picker and row regressions.

## 6. Quiet Apply success

- [x] 6.1 Omit the success notice only after a confirmed Apply and check the authoritative reread for both changed:true and changed:false. In `node --experimental-vm-modules tests/crew-models-apply.test.mjs` render with strict ownership checks and assert a clean page without a footer or success line; keep stale, refused, uncertain and failed reread feedback covered.

## 7. Provider account captions

- [x] 7.1 Show existing selected-machine Usage Codex local parts and Copilot GitHub logins, without collecting or binding logins. Document the fallback and cover known, ambiguous, missing, disabled, stale, wrong-machine and Claude Auto in strict tier and rule renders, checking no extra requests or address leaks.

## 8. Rule editor

- [x] 8.1 Place the pencil beside the rule title. Check wide and narrow renders and the shared footer with left secondary red-text Delete only on the last rule, right secondary Cancel and primary Apply, unchanged confirmation and draft-only edits.

## 9. Coordinator card

- [x] 9.1 Reuse the worker tier card for Coordinator fields and fallback order. In strict wide and narrow renders compare card styles, inset, heading placement and heading-to-card spacing to Workers.

## 10. Immediate Intelligence layout and faster reads

- [x] 10.1 Reuse the validated inspection and overlap independent reads. Check adapter process counts, passive commands and matching revisions and report before/after timings with a slow fake client.
- [x] 10.2 Render disabled placeholders or the machine's last confirmed display immediately. Document the behavior and check cold, cached, failed and fresh states, stale controls and no stale Apply through strict page renders.
- [x] 10.3 Deliver a windowless screenshot preview showing loading, both widths, spacing and pencils, the Coordinator card, Edit model, Coordinator and replacement picker states, Edit rule, synthetic Codex and GitHub captions, multi-select with checks across searches and the clean post-Apply page. Paste the supplied zoom snippet before `</body>` and check click-to-enlarge without opening a visible window.
