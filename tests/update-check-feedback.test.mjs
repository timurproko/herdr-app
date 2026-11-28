import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
let clock = 0, tick, notifications = 0;
class Clock extends Date { static now() { return clock; } }
const element = () => { const node = { kids: [] }; let proxy; return proxy = new Proxy(node, { get: (n,k) => k in n ? n[k] : k === 'child' ? value => { n.kids.push(value); return proxy; } : () => proxy }); };
const api = await loadMod({ globals: { Date: Clock }, modules: {
  'gpui-base': { h_flex: element }, 'ui.js': { U: { field: 28 } },
}, entry: "export * from './update-check-feedback.js';" });
const owner = { button(_t, _id, label, _click, options) { return { label, ...options, w_full() { return this; } }; } };
let checking = false, result = 100;
const cx = { notify() { notifications++; }, timer: { every(ms, callback) { assert.equal(ms, 300); tick = callback; } } };
api.initUpdateCheckFeedback(owner, cx, [
  { key: 'native', observation: () => ({ checking, result, success: Boolean(result) }) },
  { key: 'custom', checking: () => checking }, { key: 'plugins', checking: () => checking },
]);
const button = key => api.updateCheckSlot(owner, {}, { id: key, key, checking, checked: Boolean(result), onClick() {} }).kids[0];
// Passive cached success never arms a confirmation.
tick(cx); assert.equal(notifications, 0); assert.equal(button('native').label, 'Check now');
const native = api.beginUpdateCheck(owner, 'native', result);
tick(cx); assert.equal(api.recentlyAsked(owner, 'native'), false, 'cached pre-command success is not completion');
checking = true; tick(cx); clock += 5000; tick(cx);
assert.equal(button('native').label, 'Checking…');
checking = false; result = 101; tick(cx);
assert.equal(native.completed, clock); assert.equal(button('native').label, '✓ Up to date'); assert.equal(button('native').enabled, false);
clock += 2999; assert.equal(button('native').label, '✓ Up to date');
clock++; assert.equal(button('native').label, 'Check now'); tick(cx); assert.equal(owner.native, null);
// Custom and Plugins finish from their actual async completion, not from a click
// timestamp or the last 300ms tick. A slow completion needs no intervening timer.
for (const key of ['custom', 'plugins']) {
  const request = api.beginUpdateCheck(owner, key);
  clock += 6000; api.completeUpdateCheck(owner, key, request, true);
  assert.equal(request.completed, clock);
  assert.equal(button(key).label, '✓ Up to date');
  clock += 2999; assert.equal(button(key).label, '✓ Up to date');
  clock++; assert.equal(button(key).label, 'Check now'); tick(cx); assert.equal(owner[key], null);
  const failed = api.beginUpdateCheck(owner, key); api.completeUpdateCheck(owner, key, failed, false);
  assert.equal(button(key).label, 'Check now');
  const old = api.beginUpdateCheck(owner, key), replacement = api.beginUpdateCheck(owner, key);
  api.completeUpdateCheck(owner, key, old, true); assert.equal(replacement.completed, null, 'obsolete callback cannot confirm a replacement');
  api.completeUpdateCheck(owner, key, replacement, false); api.completeUpdateCheck(owner, key, replacement, true);
  assert.equal(owner[key], null, 'failed request cannot be resurrected');
  const confirmed = api.beginUpdateCheck(owner, key); api.completeUpdateCheck(owner, key, confirmed, true);
  api.completeUpdateCheck(owner, key, confirmed, false); api.completeUpdateCheck(owner, key, confirmed, true);
  assert.equal(owner[key], null, 'a failed recheck cancels existing confirmation and later success cannot resurrect it');
}
// Native API documents null after a failed check; even a previous success cannot
// leak through, including when native start/finish falls between timer ticks.
api.beginUpdateCheck(owner, 'native', result); result = null; tick(cx);
assert.equal(owner.native, null); assert.equal(button('native').label, 'Check now');
result = 102; api.beginUpdateCheck(owner, 'native', 101); tick(cx);
assert.equal(button('native').label, '✓ Up to date', 'a new result can confirm a fast check without a witnessed busy frame');
owner.native = null; api.beginUpdateCheck(owner, 'native', result); checking = true; tick(cx); checking = false; tick(cx);
assert.equal(button('native').label, '✓ Up to date', 'witnessed native completion also handles same-second checked timestamps');
owner.native = null; api.beginUpdateCheck(owner, 'native', result); clock += 30000; tick(cx);
assert.equal(owner.native, null, 'unacknowledged native request cannot hold the UI forever');
const expired = api.beginUpdateCheck(owner, 'plugins'); checking = true; tick(cx); checking = false; tick(cx);
assert.equal(owner.plugins, null, 'expired or retired authoritative work cancels pending feedback');
api.completeUpdateCheck(owner, 'plugins', expired, true); assert.equal(owner.plugins, null);
console.log('PASS: shared completion-based feedback, three-second boundary, fast/slow checks, native transitions, background/failed/obsolete and abandoned checks');
