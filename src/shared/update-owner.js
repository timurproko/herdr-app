import { checking, shared, setShared } from './host.js';

// A new chrome instance cannot consume a request addressed to a past app run.
// IDs name live receivers, not commands or restartable jobs.
const RECEIVERS = 'custom.update-receivers';
const SETTINGS = 'custom.update-settings-windows';
export const updateToken = () => `${Date.now()}-${Math.random()}`;
export const updateReceivers = () => shared(RECEIVERS) ?? [];
export function mountUpdateReceiver(owner) {
  if (checking()) return;
  owner.updateReceiver = updateToken();
  setShared(RECEIVERS, [...updateReceivers().slice(-15), owner.updateReceiver]);
}
export function unmountUpdateReceiver(owner) {
  if (!owner.updateReceiver) return;
  setShared(RECEIVERS, updateReceivers().filter(id => id !== owner.updateReceiver));
  owner.updateReceiver = null;
}
export const receivesUpdate = (owner, request) => Boolean(owner.updateReceiver && request?.receivers?.includes(owner.updateReceiver));

const liveSettings = now => Object.fromEntries(Object.entries(shared(SETTINGS) ?? {}).filter(([, until]) => until > now));
export const updateSettingsOpen = () => Object.keys(liveSettings(Date.now())).length > 0;
export function witnessUpdateSettings(owner) {
  if (owner.pluginUpdatesClosed || checking()) return;
  const now = Date.now();
  if (owner.updateSettingsUntil > now + 10000) return;
  owner.updateSettingsId ??= updateToken();
  owner.updateSettingsUntil = now + 15000;
  setShared(SETTINGS, { ...liveSettings(now), [owner.updateSettingsId]: owner.updateSettingsUntil });
}
export function closeUpdateSettings(owner) {
  if (!owner.updateSettingsId) return;
  const live = liveSettings(Date.now());
  delete live[owner.updateSettingsId];
  setShared(SETTINGS, live);
  owner.updateSettingsId = null;
}
