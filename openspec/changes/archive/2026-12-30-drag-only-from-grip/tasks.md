## 1. Held press

- [x] 1.1 Drop a press or cancel a gesture in `src/ui/reorder.js` when a move reports no held left button, and on a click action
- [x] 1.2 Cover click-then-move, press-release without movement, a release lost during a drag and a guarded hover between press and move in windowless tests, with the release taken by the click as in the host

## 2. Intelligence rows

- [x] 2.1 Start a worker row drag from its grip only in `model-lists.js`
- [x] 2.2 Test that a Model field click opens the picker with no drag state and a grip drag beyond the threshold reorders

## 3. Card grips

- [x] 3.1 Begin card drags from `cardGrip` only, with `anywhere` for gripless Plugins cards
- [x] 3.2 Test card grip click, drag and body press; update `docs/REORDER.md` and README
