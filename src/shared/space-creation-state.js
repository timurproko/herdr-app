// Payloads remain policy-local. Only opaque, expiring progress crosses mods.
import { shared, setShared, notify } from './host.js';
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
export function creatingSpace(space) {
  return creationProgress().requests.some(j=>j.phase==='starting' && j.until>Date.now() && space.tabs?.some(t=>t.name===j.token));
}
