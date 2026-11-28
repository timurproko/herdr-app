// Ephemeral cross-mod queue. Closing/restarting the app never replays creation.
import { spaces, machines, notify } from './host.js';
import { spaceDirectory } from './directory.js';
import { spaceCreations, saveSpaceCreations } from './space-creation-state.js';
export { spaceCreations, saveSpaceCreations } from './space-creation-state.js';
export function requestSpaceStart(args = {}) {
  const origin=spaces().find(s=>s.active), machine=args.machine === undefined ? origin?.machine??null : args.machine||null;
  if (!machines().some(m=>m.name===machine && m.layout==='ready')) return false;
  const folder=(args.folder ?? ((origin?.machine??null)===machine && origin ? spaceDirectory(origin).cwd??origin.folder : null))??null;
  try {
    const jobs=spaceCreations();
    if (jobs.some(j=>['queued','starting'].includes(j.phase)&&j.machine===machine&&j.folder===folder)) return false;
    if (jobs.length>=16) return false;
    const token=`__custom-start-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    saveSpaceCreations([...jobs,{token,phase:'queued',machine,folder:folder??null,origin:origin?.id??null,
      originTab:origin?.tabs.find(t=>t.active)?.id??null,until:Date.now()+45000}]);
    globalThis.window?.refresh?.();
    return true;
  } catch {
    notify({title:'Could not open Start',body:'App-session storage is unavailable; no space was created.',level:'error'});
    return false;
  }
}
