import assert from 'node:assert/strict';
import { realUi } from './support/panel-kit.mjs';
import { element, find } from './support/choice-menu.mjs';

const { button, textButton, iconButton, refreshButton, rolePillButton, inlineRename, switchControl } = realUi(element);
const cx = { stop_propagation() {} };
let calls = 0;
const onClick = () => calls++;
const tool = { id: 'tool', icon: 'icon.svg', label: 'Action', tooltip: 'Details', onClick };
// Exercise callbacks even if native disabled/focus filtering is bypassed. Button roles
// without a custom key handler dispatch Enter and Space to the same click handler.
function activate({ attrs }) {
  assert.equal(attrs.role[0], 'button');
  attrs.on_click?.[0]({}, cx);
  for (const key of ['enter', 'space']) (attrs.on_key_down ?? attrs.on_click)?.[0]({ key }, cx);
}
for (const [draw, opacity] of [
  [enabled => button({}, 'update', 'Updating…', onClick, { enabled }), 0.4],
  [enabled => button({}, 'install', 'Install', onClick, { enabled, primary: true }), 0.4],
  [enabled => textButton({}, 'add', 'Add', 'plus.svg', onClick, { enabled }), 0.4],
  [enabled => iconButton({}, { ...tool, available: enabled }), 0.35],
  [enabled => iconButton({}, { ...tool, large: true, enabled }), undefined],
  [enabled => rolePillButton({}, { ...tool, enabled }), 0.4],
  [enabled => switchControl({}, 'toggle', false, onClick, { enabled }), 0.4],
  [enabled => refreshButton({}, { ...tool, keyboard: true, busy: !enabled }), 0.4],
  [enabled => refreshButton({}, { ...tool, keyboard: true, busy: !enabled, spinning: false }), undefined],
  [enabled => find(inlineRename({}, { id: 'rename', target: 'row', applyId: 'apply', onApply: onClick, enabled }), 'apply'), undefined],
]) {
  const off = draw(false), { attrs } = off;
  assert.equal(attrs.disabled[0], true);
  assert.ok(attrs.cursor_default);
  assert.equal(attrs.tab_stop[0], false);
  assert.equal(attrs.opacity?.[0], opacity);
  for (const key of ['cursor_pointer', 'hover', 'active', 'focus']) assert.equal(attrs[key], undefined);
  calls = 0;
  activate(off);
  assert.equal(calls, 0);
  const on = draw(true);
  for (const key of ['h', 'w', 'size', 'px', 'rounded']) assert.deepEqual(attrs[key], on.attrs[key]);
  assert.equal(on.attrs.disabled[0], false);
  assert.ok(on.attrs.cursor_pointer);
  assert.notEqual(on.attrs.tab_stop?.[0], false);
  if (attrs.id[0] !== 'toggle') assert.ok(on.attrs.hover);
  activate(on);
  assert.equal(calls, 3);
}
assert.deepEqual(iconButton({}, { ...tool, available: false }).attrs.tooltip, ['Details']);
console.log('PASS: disabled buttons keep arrow, size, opacity and tooltip; no hover, press, Tab, click, Enter or Space; immediate re-enable');
