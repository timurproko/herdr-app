// Only inherit native workspace actions into Custom. Personal bindings win.
import { appHome, checking, keys, readTextFile, writeTextFile, shared, window as hostWindow } from './host.js';
import { normalizeKeystroke } from './palette-binding.js';
const SCOPE = 'layout:Custom';
const ROUTES = Object.assign(Object.create(null),{'layout.toggle:panel':'custom-tabs.toggle-panel','space.new':'custom-tabs.new-space'});
const object = value => value && typeof value === 'object' && !Array.isArray(value);
function action(value) {
  if (typeof value === 'string') {
    if (!value.startsWith('{')) return value;
    try { value=JSON.parse(value); } catch { return null; }
  }
  if (!object(value) || !object(value.args ?? {})) return null;
  const args = value.args ?? {};
  return value.command === 'layout.toggle' && Object.keys(args).length === 1 && args.id === 'panel' ? 'layout.toggle:panel'
    : Object.keys(args).length === 0 ? value.command : null;
}
export function planWorkspaceKeys(raw, bindings = [], platform = 'windows', remove = false) {
  const value = raw == null ? Object.fromEntries([...new Set(bindings.map(b=>b.section))].map(section =>
    [section,Object.fromEntries(bindings.filter(b=>b.section===section && b.keys!=='ctrl-alt-shift-escape').map(b=>[b.keys,typeof b.action==='string' && b.action.startsWith('{') ? JSON.parse(b.action) : b.action]))])) : JSON.parse(raw);
  if (!object(value) || Object.values(value).some(section=>!object(section))) throw Error('Malformed workspace keys');
  const before = JSON.stringify(value), scoped = {...value[SCOPE]};
  if (remove) {
    for (const [key,command] of Object.entries(scoped)) if (Object.values(ROUTES).includes(action(command))) scoped[key]=Object.keys(ROUTES).find(native=>ROUTES[native]===action(command));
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
        const next = planWorkspaceKeys(raw,keys(),hostWindow()?.platform??'windows');
        if (shared('layout') !== 'Custom' || next === raw) return;
        await writeTextFile(file,next,raw); return;
      } catch { if (attempt) owner.workspaceKeysError = true; }
    }
  });
}
