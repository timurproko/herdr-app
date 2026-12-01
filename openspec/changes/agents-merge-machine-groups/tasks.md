# Tasks

## 1. One Agents Space group per displayed name across machines

- [ ] 1.1 Key Space groups by displayed name only in `src/features/agents/main.js`, keeping same-machine folder resolution, member order, counts, aggregated folded status and row machine labels.
- [ ] 1.2 Replace the separate-machine assertions in `tests/agents-grouping.test.mjs` with merged-group assertions: two machines' same-named spaces merge, total count, aggregated folded dot, `pc2` row label retained, differently cased names separate, Priority mode unchanged.

## 2. Merged groups follow the existing order with one fold state

- [ ] 2.1 Sort each group by the minimum machine rank and Spaces position over its members, so a merged name sits in its earliest member's block.
- [ ] 2.2 Extend `tests/agents-grouping.test.mjs` for merged-group position, one fold state hiding every machine's members and surviving member arrival/removal, and unchanged selection navigation.
- [ ] 2.3 Update the "Agents grouped by space" section of `README.md` and run the targeted Agents grouping and header fixtures.
