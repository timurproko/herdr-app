// Cross-mod app-session state, never durable shared values or replay jobs.
const KEY = 'custom.spaces.create';
export function spaceCreations() {
  try { const value=JSON.parse(sessionStorage.getItem(KEY)??'[]'); return Array.isArray(value)?value.filter(j=>j && typeof j.token==='string' && j.until>Date.now()):[]; }
  catch { return []; }
}
export function saveSpaceCreations(jobs) { sessionStorage.setItem(KEY,JSON.stringify(jobs)); }
export function creatingSpace(space) {
  return spaceCreations().some(j=>j.phase==='starting' && (j.space===space.id || space.tabs?.some(t=>t.name===j.token)));
}
