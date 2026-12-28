import { h_flex } from 'gpui-base';
import { U } from './ui.js';

import { pendingUpdateCheck, recentlyAsked, observeUpdateCheck } from './update-check-state.js';
export { beginUpdateCheck, completeUpdateCheck, recentlyAsked, pendingUpdateCheck, observeUpdateCheck } from './update-check-state.js';
export function initUpdateCheckFeedback(owner, cx, channels, onTick = () => {}) {
  // Seed the last-active edge on mount, even if the lease ends before the
  // first timer callback. Expiry still needs exactly one final redraw.
  const watched = new Set(channels.filter(channel => channel.watching?.() === true).map(channel => channel.key));
  onTick();
  cx.timer.every(300, cx => {
    onTick();
    let active = false;
    for (const { key, checking, watching, observation } of channels) {
      // Reuse this cadence for expiring shared work, including one final redraw
      // when its owner disappeared. It does not arm recent-check confirmation.
      const pending = watching?.() === true;
      if (pending || watched.has(key)) active = true;
      if (pending) watched.add(key); else watched.delete(key);
      if (!owner[key]) continue;
      active = true;
      if (observation) observeUpdateCheck(owner, key, observation());
      else if (pendingUpdateCheck(owner, key)) {
        if (checking && !checking()) owner[key] = null;
      } else if (!recentlyAsked(owner, key)) owner[key] = null;
    }
    if (active) cx.notify();
  });
}

// The one action slot of a Settings row: U.rowAction wide, whatever its label or state.
// `tooltip` also becomes the accessibility label when a short label needs its full wording.
export function updateCheckSlot(owner, theme, { id, slotId = `${id}-slot`, key, checking, checked, label = 'Check now', enabled = true, primary = false, tooltip = null, onClick }) {
  const confirmed = recentlyAsked(owner, key) && checked && !checking;
  let button = owner.button(theme, id, checking ? 'Checking…' : confirmed ? '✓ Up to date' : label, onClick,
    { enabled: enabled && !checking && !confirmed, primary: primary && enabled && !checking && !confirmed }).w_full();
  if (tooltip) button = button.tooltip(tooltip).accessibility_label(tooltip);
  return h_flex().id(slotId).w(U.rowAction).h(U.field).flex_none().items_center().justify_center().child(button);
}
