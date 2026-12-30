# Tasks

## 1. Coordinator model choices

- [x] 1.1 Remove the two mode results and their selection handlers. Document the saved captions in README and check that loading either mode or cancelling leaves the launch draft unchanged.
- [x] 1.2 Exercise the real page and modal together in the strict single-use harness in `tests/crew-models.test.mjs`: the first arrow selects a model, neither mode is offered, and only acceptance changes the launch draft.

## 2. Custom ID visibility

- [x] 2.1 Update the shared result filter and README so a matching plain query has no Use row, while an unmatched word or unlisted slash-qualified ID can still be selected.
- [x] 2.2 Cover `astra` with four matches, `openai-codex/gpt-6.2` beside its longer match, an unmatched plain word, empty and exact queries and blocked coordinator IDs through the strict picker harness. Check both rendered results and acceptance.

## 3. Worker replacement and editing

- [ ] 3.1 Route tier and rule Model activation through Add model. In strict page-plus-modal renders check preselection, including paged and unlisted rows, changed-only Accept and Enter, custom IDs, cancellation, stale events and drag suppression.
- [ ] 3.2 Use indexed draft replacement with fresh-add choice resolution. Check unchanged neighbors, order, effort, floor, valid account retention, invalid account fallback, duplicate refusal, usage and ordinary Add behavior with targeted Crew fixtures.
- [ ] 3.3 Reuse the Edit rule pencil after Effort as the sole Edit model trigger. Document both row actions in README. In strict wide and narrow renders check one pencil per row, unchanged editor fields, independent removal, inline Effort and rule editing.

## 4. Multi-select worker adds

- [ ] 4.1 Add standard checkboxes, Accept (N) and pinned otherwise-hidden checked rows only to tier and rule adds. In strict renders check row and checkbox clicks, arrow focus, Space, zero-count gating, two Astra checks plus Opus across searches, paging, unchecking and cancellation. Check both single-choice callers still have no checkboxes.
- [ ] 4.2 Resolve the ordered checks in one list edit and document the interaction in README. Exercise Enter and Accept, list defaults, custom choices, duplicate and all-duplicate selections, invalid input, one draft change for tiers and rules and no write before Apply.

## 5. Worker column spacing

- [ ] 5.1 Share the table gap and trailing action geometry across headers, wide rows and narrow wrapped lines. In strict tier and rule renders compare Model including × to Account separation with Floor to Effort, including long labels and aligned pencils.
- [ ] 5.2 Run `node --experimental-vm-modules tests/crew-models.test.mjs` for picker and row regressions.

## 6. Quiet Apply success

- [ ] 6.1 Omit the success notice only after a confirmed Apply and keep the reread. In `node --experimental-vm-modules tests/crew-models-apply.test.mjs` render with strict ownership checks and assert a clean page without a footer or success line; keep stale, refused, uncertain and failed reread feedback covered.

## 7. Provider account captions

- [ ] 7.1 Project existing selected-machine Usage emails into worker account local parts only, without collecting or binding logins. Document the fallback and cover known, ambiguous, missing, wrong-machine and Claude Auto in strict tier and rule renders, checking no extra requests or address leaks.
- [ ] 7.2 Deliver a windowless screenshot preview showing both widths, spacing and pencils, Edit model, Coordinator and replacement picker states, synthetic provider captions, multi-select with checks across searches and the clean post-Apply page. Paste the supplied zoom snippet before `</body>` and check click-to-enlarge without opening a visible window.
