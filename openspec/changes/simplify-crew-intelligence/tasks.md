# Tasks

## 1. Rename the page and its entry

- [x] 1.1 Set the visible and accessible row name to Intelligence and the title to Crew Intelligence. Update page references in launch guidance and docs. Cover both navigation paths, unchanged IDs and return to Plugins in `tests/settings-back-button.test.mjs`.

## 2. Simplify the Coordinator heading

- [x] 2.1 Remove the Next start tag, How it works action, orphaned help dialog and copy. Assert the heading remains without either control at both widths in `tests/crew-models.test.mjs`.

## 3. Keep actionable coordinator feedback

- [x] 3.1 Remove the running row, dot and unused display composition. Render fallback guidance only when needed. Update README and exercise live, usable, legacy, pending, skipped and blocked cases in the Crew models fixture, retaining account privacy checks.

## 4. Remove the Agent display column

- [x] 4.1 Update worker display rows, headings, widths and cell bindings together. Check wide and narrow rows, actual account, floor, effort and quota values, and preserved harness selection through add and edit in the Crew models fixture.

## 5. Align Account text

- [x] 5.1 Use shared table text-cell alignment rather than offsets. Assert the start alignment of provider and named account labels and that clicking still opens the editor in the windowless fixture.

## 6. Remove the worker hint row

- [x] 6.1 Remove the hint, How Crew picks link, orphaned picking dialog and copy. Check the toolbar leads directly to lists, without a placeholder, and retain group hints, Jump to and reorder coverage in the Crew models fixture.

## 7. Match Plugins content spacing

- [x] 7.1 Share the Plugins insets with the Intelligence page. Compare both edges in Settings fixtures at wide and narrow widths, including toolbar and cards, and check Jump to and parent scroll restoration.

## 8. Remove the Quota left display column

- [x] 8.1 Remove its heading, width, status cells and Next marker. Assert the five remaining fields line up in both layouts and retain the Crew models fixture’s quota discovery, floor and effective-order checks.

## 9. Contain modal scrolling

- [x] 9.1 Reuse the Settings scroll frame and visible scrollbar in the shared model dialog and contain wheel input without intercepting native list scrolling. Add a windowless long-catalog test for scrollbar binding, modal wheel containment including boundaries and backdrop, and unchanged background position on dismissal.

## 10. Present Not in use as a tier card

- [x] 10.1 Reuse the tier card and heading row around Not in use, its hint and chips. Compare card styling and exercise unused-model selection and paging in a windowless fixture.

## 11. Reorder worker blocks

- [x] 11.1 Present On demand, Hard, Normal, Simple and finally Not in use. Cover rule placement, Jump to, keyboard and drag destinations and preserved policy keys in targeted Crew models and apply fixtures.

## 12. Remove rule creation

- [x] 12.1 Remove the Add rule button, unused creation path and its space. Check absence and existing numbered-rule editing and deletion with saved-rule fixtures.

## 13. Share the Add model picker

- [x] 13.1 Open the shared Add model dialog from Coordinator and tiers. Cover title, search, cancellation, custom IDs, scroll binding, launch-only selection and legacy/Auto modes with windowless tests.

## 14. Shorten the coordinator field label

- [ ] 14.1 Set the coordinator field label and accessible name to Model and assert both in the rendered fixture.

## 15. Remove Original setup

- [ ] 15.1 Retire Original setup, its exclusive dialogs and unused paths. Cover absence, Reset, guarded Apply and no writes to stored backups or receipts in windowless tests and update documentation.

## 16. Remove the worker toolbar

- [ ] 16.1 Retire Accounts, Overrides, Jump to and exclusive dialogs. Cover the heading, passive quota evidence and preservation of saved overrides and account selectors in fixtures and update documentation.

## 17. Show header-only empty tiers

- [ ] 17.1 Remove empty tier filler and use the header as a drop destination. Assert header-only layout, Add model and drag behavior in wide and narrow fixtures.

## 18. Match compact select styling

- [ ] 18.1 Use the worker Effort compact select variant for Model, Account and Effort. Compare trigger attributes and above-field labels in windowless tests.

## 19. Rename the worker section

- [ ] 19.1 Use Workers as the heading and accessible name, update the README and assert both labels in the rendered fixture.
