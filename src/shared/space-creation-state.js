// Payloads remain policy-local. Only opaque, expiring progress crosses mods.
import { shared, setShared, notify, spaces, machines, run } from './host.js';
const KEY = 'custom.spaces.create';
export const SPACE_CREATION_LEDGER = 'custom.spaces.creation-progress';
export const SPACE_CREATION_PREFIX = 'space-start:';
export const SPACE_CREATION_LIFETIME = 45000;
export function spaceCreations() {
  try { const value=JSON.parse(sessionStorage.getItem(KEY)??'[]'); return Array.isArray(value)?value.filter(j=>j && typeof j.token==='string' && j.until>Date.now()):[]; }
  catch { return []; }
}
export function saveSpaceCreations(jobs) { sessionStorage.setItem(KEY,JSON.stringify(jobs)); }
export function creationProgress() {
  const value=shared(SPACE_CREATION_LEDGER);
  return value?.version===1 && Array.isArray(value.requests) ? {...value,requests:value.requests.slice(0,32).map(j=>({...j}))} : {version:1,receiver:null,requests:[]};
}
export function saveCreationProgress(value) { setShared(SPACE_CREATION_LEDGER,value); }
export function spaceCreationNotice(body) { notify({title:'Could not open space',body,level:'error'}); }
// Request tags whose space had not appeared when its request gave up. The tag names that
// space's first tab until the tab bar sees it and renames it away.
const LATE_TAGS = 'custom.late-space-tags';
const taggedTab = l => machines().some(m => m.name === l.machine && m.layout === 'ready')
  ? spaces().filter(s => (s.machine ?? null) === l.machine).flatMap(s => s.tabs).find(t => t.name === l.tag) : undefined;
export function rememberLateSpaceTag(machine, tag) {
  setShared(LATE_TAGS, [...(shared(LATE_TAGS) ?? []).filter(l => l.tag !== tag), { machine, tag }].slice(-20));
}
// A space that appears after its request ended keeps no internal name and receives nothing else.
export function clearLateSpaceTags(cx) {
  if (!(shared(LATE_TAGS) ?? []).some(taggedTab)) return;
  cx.spawn(async cx => {
    await cx.sleep(0);
    setShared(LATE_TAGS, (shared(LATE_TAGS) ?? []).filter(l => {
      const tab = taggedTab(l);
      if (tab) run('tab.rename', { id: tab.id, name: '' });
      return !tab;
    }));
  });
}
export function creatingSpace(space) {
  return creationProgress().requests.some(j=>j.phase==='starting' && j.until>Date.now() && space.tabs?.some(t=>t.name===j.token));
}
