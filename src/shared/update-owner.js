import { appHome, checking, exec, shared, setShared } from './host.js';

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
export const receivesUpdate = (owner, request) => Boolean(owner?.updateReceiver && request?.receivers?.includes(owner.updateReceiver));

// A fresh desktop binds a new control socket for this home; all its windows
// see the same filesystem identity. sessionStorage is scoped to a mod copy.
const appStampSource = `const s = require('node:fs').lstatSync(require('node:path').join(process.argv[1], 'herdr-app.sock'), {bigint: true});
if (!s.isSymbolicLink() && (s.birthtimeNs || s.ctimeNs)) process.stdout.write([s.dev,s.ino,s.birthtimeNs || s.ctimeNs].join(':'));`;
export function identifyUpdateApp(owner) {
  return owner.updateAppLookup ??= (async () => {
    try {
      const reply = await exec('node', ['-e', appStampSource, appHome()], { on: null, timeout: 3000, read: true,
        current: () => !owner.pluginUpdatesClosed });
      const stamp = reply.stdout?.trim();
      if (reply.code === 0 && /^\d{1,24}:\d{1,24}:\d{1,24}$/.test(stamp)) owner.updateAppStamp = stamp;
    } catch {} // No process identity from an unavailable or unsupported socket.
    return owner.updateAppStamp;
  })();
}

// Older windows publish just an expiry. A live Check now origin distinguishes
// native checking from the host's automatic checks; it never implies activity alone.
const liveSettings = now => Object.fromEntries(Object.entries(shared(SETTINGS) ?? {}).filter(([, entry]) => (entry?.until ?? entry) > now));
export const updateSettingsOpen = id => {
  const live = liveSettings(Date.now());
  return id === undefined ? Object.keys(live).length > 0 : Object.hasOwn(live, id);
};
export const nativeCheckRequested = () => Object.values(liveSettings(Date.now())).some(entry => entry.nativeCheck);
export function witnessUpdateSettings(owner, nativeCheck = false) {
  if (owner.pluginUpdatesClosed || checking()) return;
  const now = Date.now();
  if (owner.updateSettingsUntil > now + 10000 && owner.updateNativeCheck === nativeCheck) return;
  owner.updateSettingsId ??= updateToken();
  owner.updateSettingsUntil = now + 15000;
  owner.updateNativeCheck = nativeCheck;
  setShared(SETTINGS, { ...liveSettings(now), [owner.updateSettingsId]: { until: owner.updateSettingsUntil, nativeCheck } });
}
export function closeUpdateSettings(owner) {
  if (!owner.updateSettingsId) return;
  const live = liveSettings(Date.now());
  delete live[owner.updateSettingsId];
  setShared(SETTINGS, live);
  owner.updateSettingsId = null;
}
