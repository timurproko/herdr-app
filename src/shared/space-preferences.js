// User preferences only; no space IDs, terminals or lifecycle state are persisted here.
import { shared, setShared } from './host.js';
export const SPACE_PREFERENCES = 'custom.spaces.preferences';
export function spacePreferences() {
  const value = shared(SPACE_PREFERENCES);
  // Keep the version-1 wire bit: older mods and portable snapshots read it too.
  const closeOnLastTab = value?.closeOnLastTab !== false;
  return { version: 1, confirmLastTab: value?.confirmLastTab === true, showStartPage: !closeOnLastTab, closeOnLastTab, connectFleetToCoordinator: value?.connectFleetToCoordinator === true };
}
export function updateSpacePreferences(change) {
  const { showStartPage, ...next } = spacePreferences();
  for (const key of ['confirmLastTab', 'closeOnLastTab', 'connectFleetToCoordinator']) if (typeof change[key] === 'boolean') next[key] = change[key];
  if (typeof change.showStartPage === 'boolean') next.closeOnLastTab = !change.showStartPage;
  if (next.connectFleetToCoordinator !== spacePreferences().connectFleetToCoordinator) {
    setShared('custom.fleet.generation', (shared('custom.fleet.generation') ?? 0) + 1);
    setShared('custom.fleet.links', null);
    setShared('custom.fleet.reads', {});
  }
  // Keep last-verified identity for instant on; off only revokes visibility/authority.
  setShared(SPACE_PREFERENCES, next);
}
