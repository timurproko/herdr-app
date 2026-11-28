// Only inherit native workspace actions into Custom. Personal bindings win.
import { appHome, checking, keys, readTextFile, writeTextFile, shared } from './host.js';
import { normalizeKeystroke } from './palette-binding.js';
const SCOPE = 'layout:Custom';
const ROUTES = {'layout.toggle:panel':'custom-tabs.toggle-panel'};
const object = value => value && typeof value === 'object' && !Array.isArray(value);
function action(value) {
  if (typeof value === 'string') return value;
  if (!object(value) || !object(value.args ?? {})) return null;
  const args = value.args ?? {};
  return value.command === 'layout.toggle' && Object.keys(args).length === 1 && args.id === 'panel' ? 'layout.toggle:panel'
    : Object.keys(args).length === 0 ? value.command : null;
}
export function planWorkspaceKeys(raw, bindings = [], platform = 'windows', remove = false) {
  const value = raw == null ? Object.fromEntries([...new Set(bindings.map(b=>b.section))].map(section =>
    [section,Object.fromEntries(bindings.filter(b=>b.section===section && b.keys!=='ctrl-alt-shift-escape').map(b=>[b.keys,b.action]))])) : JSON.parse(raw);
  if (!object(value) || Object.values(value).some(section=>!object(section))) throw Error('Malformed workspace keys');
  const before = JSON.stringify(value), scoped = {...value[SCOPE]};
  if (remove) {
    for (const [key,command] of Object.entries(scoped)) if (Object.values(ROUTES).includes(action(command))) delete scoped[key];
  } else {
    const candidates = {...value.global,...scoped};
    for (const [key,command] of Object.entries(candidates)) {
      const route = ROUTES[action(command)];
      if (!route || !normalizeKeystroke(key,platform)) continue;
      const equivalent = Object.entries(scoped).filter(([other])=>normalizeKeystroke(other,platform)===normalizeKeystroke(key,platform));
      // Do not shadow personal Custom actions, including equivalent key spellings.
      if (equivalent.some(([,v])=>!ROUTES[action(v)] && !Object.values(ROUTES).includes(action(v)))) continue;
      for (const [other] of equivalent) delete scoped[other];
      scoped[key] = route;
    }
  }
  if (Object.keys(scoped).length || value[SCOPE]) value[SCOPE] = scoped;
  return before === JSON.stringify(value) ? raw : JSON.stringify(value,null,2)+'\n';
}
export function startWorkspaceKeys(owner,cx) {
  if (checking()) return;
  cx.spawn(async cx => {
    await cx.sleep(0);
    for (let attempt=0;attempt<2;attempt++) {
      if (shared('layout') !== 'Custom') return;
      try {
        const file = `${appHome()}/keys.json`, raw = await readTextFile(file);
        const next = planWorkspaceKeys(raw,keys());
        if (shared('layout') !== 'Custom' || next === raw) return;
        await writeTextFile(file,next,raw); return;
      } catch { if (attempt) owner.workspaceKeysError = true; }
    }
  });
}
