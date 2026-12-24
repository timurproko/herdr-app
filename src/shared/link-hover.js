// Linked hover between the Git and Agents panels: hovering a pull request row
// tints its live agents, and hovering an agent tints its pull request row.
// One shared record crosses the two mods. It is written only on pointer enter
// and leave (never on move) and only when it changes, so each panel re-renders
// once per enter or leave. Matching stays in Git's AgentLinks; this module only
// carries the result and refuses records that could leave a stuck highlight.
// Namespace imports: a mod copy or fixture without one of these functions reads
// no record and writes none, so its panel renders exactly as without the feature.
import * as host from './host.js';
import * as plugins from './plugins.js';

const shared = key => host.shared(key);
const setShared = (key, value) => host.setShared(key, value);
const layout = () => host.layout();

export const LINK_HOVER_KEY = 'custom.link.hover';
// A backstop for a writer that stopped without clearing; live writers refresh
// `at` well inside it while the pointer stays.
export const LINK_HOVER_MAX_AGE = 120000;
export const LINK_HOVER_REFRESH = 45000;
const MAX_ADDRESSES = 32;

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The Git panel is on and showing its own tab: the same test as Git's shown().
export function gitPanelShown(root) {
  try { root ??= layout(); } catch { return false; }
  if (!plugins.sidebarPanelEnabled?.('changes')) return false;
  const panel = find(root, 'panel'), body = find(root, 'panel-body');
  return Boolean(panel && !panel.hidden && (!body || body.active === 'changes'));
}

// The sidebar that holds the Agents list is present and not hidden.
export function agentsShown(root) {
  try { root ??= layout(); } catch { return false; }
  const sidebar = find(root, 'sidebar');
  return Boolean(sidebar && !sidebar.hidden);
}

const address = value => typeof value === 'string' && value.length > 0 && value.length <= 256;

function valid(record) {
  if (!record || typeof record !== 'object' || record.version !== 1 || typeof record.token !== 'string' || !Number.isFinite(record.at)) return null;
  if (record.source === 'git') {
    if (!Array.isArray(record.addresses) || record.addresses.length > MAX_ADDRESSES || !record.addresses.every(address)) return null;
    return record;
  }
  if (record.source === 'agents') return address(record.address) ? record : null;
  return null;
}

function current() {
  try { return valid(shared(LINK_HOVER_KEY)); } catch { return null; }
}

// The other panel's live record, or null. A reader never sees its own source,
// a record from a panel that is no longer shown, or one past the backstop age.
export function readLinkHover(reader, { now = Date.now(), root } = {}) {
  const record = current();
  if (!record || record.source === reader) return null;
  if (now - record.at > LINK_HOVER_MAX_AGE || record.at - now > LINK_HOVER_REFRESH) return null;
  try {
    const tree = root ?? layout();
    if (record.source === 'git' ? !gitPanelShown(tree) : !agentsShown(tree)) return null;
  } catch { return null; }
  return record;
}

const same = (a, b) => a.source === b.source && a.token === b.token &&
  (a.source === 'git' ? JSON.stringify(a.addresses) === JSON.stringify(b.addresses) : a.address === b.address);

// Publish this writer's hover. An unchanged record is left alone until it needs
// its age refreshed, so pointer moves and ordinary renders write nothing.
export function writeLinkHover(token, value, now = Date.now()) {
  const next = value.source === 'git'
    ? { version: 1, source: 'git', token, addresses: [...new Set(value.addresses)].filter(address).sort().slice(0, MAX_ADDRESSES) }
    : { version: 1, source: 'agents', token, address: value.address };
  const prior = current();
  if (prior && same(prior, next) && now - prior.at < LINK_HOVER_REFRESH) return false;
  try { setShared(LINK_HOVER_KEY, { ...next, at: now }); return true; } catch { return false; }
}

// Clear the record if this writer owns it (by token), or, on a fresh start, any
// record of this source: a new mod copy cannot be hovering anything yet.
export function clearLinkHover({ token = null, source = null } = {}) {
  let raw;
  try { raw = shared(LINK_HOVER_KEY); } catch { return false; }
  if (raw == null) return false;
  // Readers already ignore a malformed value; only this writer's own record goes.
  const record = valid(raw);
  if (!record || (token ? record.token !== token : record.source !== source)) return false;
  try { setShared(LINK_HOVER_KEY, null); return true; } catch { return false; }
}

// A per-instance token so one panel never clears the other panel's record.
export function linkHoverToken(source) {
  return `${source}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 10)}`;
}
