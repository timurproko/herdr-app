// Custom's own "No space open" state. Herdr draws its placeholder inside the tab
// block, which no mod can restyle, so the Custom layout keeps the tab block and
// this empty block in one stack and shows the empty block only while no space is
// shown. Every owner (Tabs and the empty block itself) runs the same idempotent
// projection, so the terminal area returns even if one of them is not mounted.
import { div } from 'gpui-kit';
import * as host from './host.js';
import { emptyState, shortcutHint } from './ui.js';

export const CONTENT_STACK = 'main-stack', CONTENT_TAB = 'main', CONTENT_EMPTY = 'main-empty';
export const SPACES_ICON = 'mods/custom-workspace-chrome/layers.svg';
const PANE = Object.freeze({radius: 8});

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) { const hit = find(child, id); if (hit) return hit; }
  return null;
}
const custom = () => String(host.shared?.('layout') ?? '').toLowerCase() === 'custom';

const localReady = () => (host.machines?.() ?? []).find(m => m.name == null)?.layout === 'ready';
// The child the stack should show: the tab block whenever a space is shown. The
// empty block is chosen only once this computer's layout has been read, so a
// starting app never flashes it before its spaces arrive. Null: not ours to drive.
// Reads lazily: layouts other than Custom, or without the stack, cost one lookup.
export function contentChild(state = {}) {
  if (!(state.isCustom ?? custom())) return null;
  const stack = find(state.root ?? host.layout?.(), CONTENT_STACK);
  if (!stack || !(stack.children ?? []).some(c => c.id === CONTENT_EMPTY)) return null;
  const current = stack.active ?? stack.children?.[0]?.id ?? CONTENT_TAB;
  if (state.shown ?? host.spaces().some(s => s.active)) return {current, desired: CONTENT_TAB};
  return {current, desired: (state.ready ?? localReady()) ? CONTENT_EMPTY : current};
}

// One select per wanted change; a pending acknowledgement is not re-sent until it
// lands or the wanted child changes again. Like the sidebar projection, the
// command runs after a yield, never inside the render that noticed the change.
let pending = null;
function send(choice, run) {
  pending = {child: choice.desired, until: Date.now() + 1500};
  try { run('layout.select', {stack: CONTENT_STACK, child: choice.desired}); return true; } catch { pending = null; return false; }
}
// A host that cannot answer leaves the stack alone; it never breaks the caller's render.
const safeChild = state => { try { return contentChild(state); } catch { return null; } };
export function syncContentEmpty(cx, {state = {}, runCommand = host.run} = {}) {
  const choice = safeChild(state);
  if (!choice || choice.current === choice.desired) { pending = null; return false; }
  if (pending?.child === choice.desired && pending.until > Date.now()) return false;
  pending = {child: choice.desired, until: Date.now() + 1500};
  if (!cx?.spawn) return send(choice, runCommand);
  cx.spawn(async () => {
    await cx.sleep(0);
    // Fresh state after the yield: a space may have opened meanwhile.
    const now = safeChild(state);
    if (now && now.current !== now.desired && now.desired === choice.desired) send(now, runCommand); else pending = null;
  });
  return true;
}

// The new-space key as bound in Custom (routed to Tabs), else Herdr's own.
export function newSpaceKeys(list = host.keys?.() ?? []) {
  return list.find(k => k.section === 'layout:Custom' && k.action === 'custom-tabs.new-space')?.keys
    ?? list.find(k => k.section === 'global' && k.action === 'space.new')?.keys ?? null;
}

// Drawn like a pane card so the main area keeps its shape when a space opens.
export function contentEmptyView(t, hint = shortcutHint(newSpaceKeys(), 'create a space')) {
  return div().id('content-empty').size_full().bg(t.background).border_1().border_color(t.border).rounded(PANE.radius)
    .child(emptyState(t, {id: 'content-empty-state', size: 'roomy', icon: SPACES_ICON, title: 'No space open', hint}));
}
