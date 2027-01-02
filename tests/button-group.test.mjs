// Buttons that sit side by side as one choice share one width: the widest label's.
// ui.js has no text measurement, so each button lays its peers' labels out unseen under its
// own label: the button's content is then as wide as the widest label of the group.
import assert from 'node:assert/strict';
import { realUi } from './support/panel-kit.mjs';
import { element, find, nodes, words } from './support/choice-menu.mjs';

const { button, buttonGroup } = realUi(element);
const t = { surface: 'surface', border: 'border', foreground: 'foreground', hover: 'hover', solid: 'solid', solid_foreground: 'on-solid', ansi1: 'red', ansi2: 'green' };
const cx = { stop_propagation() {} };
// Every label a button's width has to fit: its own, then the unseen ones.
const reserved = control => {
  const [label] = control.kids;
  if (typeof label === 'string') return { own: label, unseen: [], fits: [label] };
  const [own, ghost] = label.kids;
  assert.equal(label.kids.length, 2);
  // The label wrapper is a centred column that takes its width from its widest child.
  for (const key of ['flex', 'flex_col', 'items_center', 'flex_none']) assert.ok(label.attrs[key], key);
  assert.ok(!label.attrs.w && !label.attrs.max_w && !label.attrs.overflow_hidden && !label.attrs.truncate);
  assert.ok(own.attrs.whitespace_nowrap && !own.attrs.invisible && !own.attrs.truncate);
  // The unseen labels take no height, are never painted, and keep their full width.
  assert.ok(ghost.attrs.invisible && ghost.attrs.overflow_hidden && ghost.attrs.flex_none);
  assert.equal(ghost.attrs.h[0], 0);
  assert.ok(!ghost.attrs.w && !ghost.attrs.max_w);
  for (const line of ghost.kids) assert.ok(line.attrs.whitespace_nowrap && !line.attrs.truncate);
  const unseen = ghost.kids.flatMap(line => line.kids);
  return { own: own.kids[0], unseen, fits: [own.kids[0], ...unseen] };
};
const sameWidth = controls => {
  const sets = controls.map(control => [...reserved(control).fits].sort());
  for (const set of sets) assert.deepEqual(set, sets[0]);
  // No fixed width may clip what the labels need.
  for (const control of controls) assert.ok(!control.attrs.w && !control.attrs.max_w && !control.attrs.truncate);
  return sets[0];
};

// A lone button is unchanged: its label is its only child.
const lone = button(t, 'lone', 'Done', () => {});
assert.deepEqual(lone.kids, ['Done']);
assert.deepEqual(button(t, 'lone', 'Done', () => {}, { peers: ['Done'] }).kids, ['Done']);
assert.deepEqual(button(t, 'lone', 'Done', () => {}, { peers: [] }).kids, ['Done']);

// The pair of the screenshot: Cancel and Done fit the same labels, so they are equally wide.
const clicks = [];
const pair = buttonGroup(t, [
  { id: 'cancel', label: 'Cancel', onClick: () => clicks.push('cancel') },
  { id: 'done', label: 'Done', onClick: () => clicks.push('done'), primary: true },
]);
assert.deepEqual(sameWidth(pair), ['Cancel', 'Done']);
assert.deepEqual(pair.map(control => reserved(control).own), ['Cancel', 'Done']);
assert.deepEqual(pair.map(control => reserved(control).unseen), [['Done'], ['Cancel']]);
// Order, ids, styling and clicks are the plain button's.
assert.deepEqual(pair.map(control => control.attrs.id[0]), ['cancel', 'done']);
const plain = [button(t, 'cancel', 'Cancel', () => {}), button(t, 'done', 'Done', () => {}, { primary: true })];
pair.forEach((control, i) => {
  for (const key of ['bg', 'border_color', 'text_color', 'h', 'px', 'role', 'font_medium', 'disabled', 'cursor_pointer'])
    assert.deepEqual(control.attrs[key], plain[i].attrs[key], key);
  control.attrs.on_click[0]({}, cx);
});
assert.equal(pair[0].attrs.bg[0], 'surface'); assert.equal(pair[1].attrs.bg[0], 'solid');
assert.deepEqual(clicks, ['cancel', 'done']);
// Only the visible label reads as text.
assert.deepEqual(pair.flatMap(words), ['Cancel', 'Done']);

// A longer label widens every button of the group; nothing is clipped.
const long = buttonGroup(t, [
  { id: 'cancel', label: 'Cancel', onClick() {} },
  { id: 'merge', label: 'Squash and merge pull request', onClick() {}, success: true },
]);
assert.deepEqual(sameWidth(long), ['Cancel', 'Squash and merge pull request']);

// Three actions, a disabled one and a repeated label: still one width, each label once.
const three = buttonGroup(t, [
  { id: 'cancel', label: 'Cancel', onClick() {} },
  { id: 'copy', label: 'Copy here', onClick() {}, enabled: false },
  { id: 'move', label: 'Move here', onClick() {}, primary: true },
]);
assert.deepEqual(sameWidth(three), ['Cancel', 'Copy here', 'Move here']);
assert.equal(three[1].attrs.disabled[0], true);
const twins = buttonGroup(t, [{ id: 'a', label: 'Save', onClick() {} }, { id: 'b', label: 'Save', onClick() {} }]);
assert.deepEqual(twins.map(control => control.kids), [['Save'], ['Save']]);

// A caller's minimum width still applies, as a floor and not a cap.
const floor = buttonGroup(t, [{ id: 'no', label: 'Cancel', onClick() {} }, { id: 'yes', label: 'Close', onClick() {} }])
  .map(control => control.min_w(80));
assert.deepEqual(sameWidth(floor), ['Cancel', 'Close']);
assert.ok(floor.every(control => control.attrs.min_w[0] === 80));
assert.ok(nodes(element().children(floor)).length > 0 && find(element().children(pair), 'done'));
console.log('button-group tests passed');
