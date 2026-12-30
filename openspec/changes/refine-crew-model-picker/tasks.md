# Tasks

## 1. Coordinator model choices

- [ ] 1.1 Remove the two mode results and their selection handlers. Document the saved captions in README and check that loading either mode or cancelling leaves the launch draft unchanged.
- [ ] 1.2 Exercise the real page and modal together in the strict single-use harness in `tests/crew-models.test.mjs`: the first arrow selects a model, neither mode is offered, and only acceptance changes the launch draft.

## 2. Custom ID visibility

- [ ] 2.1 Update the shared result filter and README so a matching plain query has no Use row, while an unmatched word or unlisted slash-qualified ID can still be selected.
- [ ] 2.2 Cover `astra` with four matches, `openai-codex/gpt-6.2` beside its longer match, an unmatched plain word, empty and exact queries and blocked coordinator IDs through the strict picker harness. Check both rendered results and acceptance.

## 3. Worker replacement and editing

- [ ] 3.1 Route tier and rule Model activation through Add model. In strict page-plus-modal renders check preselection, including paged and unlisted rows, changed-only Accept and Enter, custom IDs, cancellation, stale events and drag suppression.
- [ ] 3.2 Use indexed draft replacement with fresh-add choice resolution. Check unchanged neighbors, order, effort, floor, valid account retention, invalid account fallback, duplicate refusal, usage and ordinary Add behavior with targeted Crew fixtures.
- [ ] 3.3 Reuse the Edit rule pencil after Effort as the sole Edit model trigger. Document both row actions in README. In strict wide and narrow renders check one pencil per row, unchanged editor fields, independent removal, inline Effort and rule editing.

## 4. Worker column spacing

- [ ] 4.1 Share the table gap and trailing action geometry across headers, wide rows and narrow wrapped lines. In strict tier and rule renders compare Model including × to Account separation with Floor to Effort, including long labels and aligned pencils.
- [ ] 4.2 Run `node --experimental-vm-modules tests/crew-models.test.mjs` and relevant Crew draft checks only. Deliver a windowless screenshot preview showing both widths, spacing and pencils, Edit model, Coordinator and replacement picker states and custom searches. Paste the supplied zoom snippet before `</body>` and check click-to-enlarge without opening a visible window.
