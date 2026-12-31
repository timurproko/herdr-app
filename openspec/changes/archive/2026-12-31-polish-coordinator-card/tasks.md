# Tasks

## 1. Profile icons in both dropdown states

- [x] 1.1 Share the native executable-to-icon lookup with installed CLI discovery and preserve icon and tint through Crew's inventory merge. Cover hidden, duplicate, machine-specific and probe-only entries in `tests/coordinator-profiles.test.mjs`.
- [x] 1.2 Add opt-in icon rendering to the shared Settings dropdown trigger and menu rows. Exercise both icon and text-only choices, trailing checks, labels and keyboard selection with the windowless Settings harness.
- [x] 1.3 Connect Profile to the shared program icon renderer, including packaging, cached selection and generic fallback. Cover all six CLI rows, Copilot with and without an icon, pointer and keyboard changes, and icon-free placeholders in `tests/crew-models.test.mjs`.

## 2. Standard Coordinator field spacing

- [x] 2.1 Let wide Coordinator Model fill the worker pencil space. Update `tests/crew-models.test.mjs` to compare both adjacent gaps, the right edge of the worker pencil, Account and Effort columns, Profile alignment and unchanged narrow wrapping.

## 3. Quiet Intelligence opening

- [x] 3.1 Exclude cached and provisional notices from passive opening without changing publication guards or unrelated editing. Exercise cold and cached frames with both read orders in `tests/crew-models.test.mjs`; assert no warning or intervening gap before Workers on a healthy load.
- [x] 3.2 Replace the delayed-discovery test's expectation of a checking message with quiet pending frames and confirmed failure feedback. Cover persistent problems after settlement and ensure unverified Coordinator edits cannot publish in the windowless Crew tests.
