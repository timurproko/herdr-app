// Transient native mod commands cross policy boundaries; sessionStorage does not.
import { spaces, machines, run } from './host.js';
import { spaceDirectory } from './directory.js';
import { spacePreferences } from './space-preferences.js';
import { creationProgress, saveCreationProgress, spaceCreationNotice, SPACE_CREATION_PREFIX, SPACE_CREATION_LIFETIME } from './space-creation-state.js';
export { spaceCreations, saveSpaceCreations } from './space-creation-state.js';
const refuse=body=>{spaceCreationNotice(body);return false;};
// An opaque duplicate-admission key, never a persisted folder or executable job.
function requestKey(value) { let hash=2166136261;for(let i=0;i<value.length;i++)hash=Math.imul(hash^value.charCodeAt(i),16777619);return (hash>>>0).toString(36); }
// `tag` (`__custom-start-…`) lets a caller in Tabs recognize the space its own request opened:
// it keys the Start page request, and otherwise names the new space's first tab.
export function requestSpaceStart(args = {}, tag) {
  let token;
  try {
    const origin=spaces().find(s=>s.active), machine=args.machine === undefined ? origin?.machine??null : args.machine||null;
    if (!machines().some(m=>m.name===machine && m.layout==='ready')) return refuse('This machine is not ready.');
    const folder=(args.folder ?? ((origin?.machine??null)===machine && origin ? spaceDirectory(origin).cwd??origin.folder : null))??null;
    // Native creation without argv is the historical terminal path. Do not send
    // it through the temporary shell/Start swap or require its receiver/queue.
    if (!spacePreferences().showStartPage) {
      run('space.new', { machine:machine??'', ...(folder?{folder}:{}), ...(tag?{tab:tag}:{}) });
      return true;
    }
    const state=creationProgress(), now=Date.now();
    if (!(state.receiver?.until>now)) return refuse('Space controls are not ready. Try again shortly.');
    const key=requestKey(JSON.stringify([machine,folder]));
    const pending=state.requests.filter(j=>j.until>now && ['queued','starting'].includes(j.phase));
    if (pending.some(j=>j.key===key)) return refuse('A space is already being opened.');
    if (pending.length>=16) return refuse('Too many spaces are opening. Try again shortly.');
    token=tag??`__custom-start-${now.toString(36)}-${Math.random().toString(36).slice(2)}`;
    const job={token,receiver:state.receiver.id,machine,folder,origin:origin?.id??null,
      originTab:origin?.tabs.find(t=>t.active)?.id??null,until:now+SPACE_CREATION_LIFETIME};
    const command=SPACE_CREATION_PREFIX+JSON.stringify(job);
    if(command.length>16384) return refuse('The space folder is too long.');
    // Leave expired pending tokens for the lifecycle to explain, not silently prune.
    saveCreationProgress({...state,requests:[...state.requests.filter(j=>['queued','starting'].includes(j.phase)),{token,receiver:job.receiver,key,phase:'queued',until:job.until}]});
    run(`custom-tabs.${command}`);
    return true;
  } catch {
    if(token) {
      try {const state=creationProgress();saveCreationProgress({...state,requests:state.requests.filter(j=>j.token!==token)});} catch {}
    }
    return refuse('Could not request a space. Try again shortly.');
  }
}
