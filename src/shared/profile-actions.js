// The + menu and Start submit jobs. Only Tabs prepares and dispatches them.
import { spaces, run, shared, setShared } from './host.js';
import { composeProfiles } from './profiles.js';
import { spaceStartFolder } from './directory.js';
const queue='custom.profile-launches';
const pending=j=>j.expiresAt>Date.now() && ['queued','starting'].includes(j.phase);
const blocksCoordinator=(job,spaceId)=>job.kind==='coordinator'||job.role==='firstmate'||job.space===spaceId;
export function pendingSpaceProfile(spaceId,machine,coordinator=false){
  return (shared(queue)??[]).find(j=>j.machine===machine && pending(j) &&
    (coordinator?blocksCoordinator(j,spaceId):j.space===spaceId));
}
export function coordinatorKey(e){
  const m=e.modifiers??{};
  return e.key==='c' && !m.control && !m.platform && !m.alt && !m.shift && !m.function &&
    !e.repeat && !e.is_held && !e.held && !e.is_repeat && !e.is_composing;
}
function enqueue(space,machine,request){
  const jobs=(shared(queue)??[]).filter(j=>j.expiresAt>Date.now());
  const active=jobs.filter(pending), spaceId=space?.id??null;
  const originTab=space?.tabs.find(t=>t.active)?.id??null;
  if(active.length>=20)return;
  if(request.kind==='coordinator'){
    if(active.some(j=>j.machine===machine&&blocksCoordinator(j,spaceId)))return;
  }else if(request.role&&active.some(j=>j.role===request.role&&j.machine===machine))return;
  else if(active.some(j=>j.machine===machine&&j.space===spaceId&&j.originTab===originTab&&j.profile===request.profile&&
    (j.role??null)===request.role))return;
  const terminal=composeProfiles(machine,[]).find(p=>p.key==='terminal');
  setShared(queue,[...jobs,{
    token:`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,phase:'queued',expiresAt:Date.now()+60000,
    machine,space:spaceId,originTab,shell:terminal?.run??[],...request,
  }]);
}
export function launchCoordinator(spaceId,machine){
  const space=spaces().find(s=>s.active&&s.id===spaceId&&(s.machine??null)===machine);
  const request={kind:'coordinator',name:'Coordinator'};
  if(space)enqueue(space,machine,request);
  // With no space open, the tab bar opens one first and starts Coordinator there.
  else if(!spaceId&&!spaces().some(s=>s.active))enqueue(null,machine,{...request,newSpace:true});
}
export function launchSpaceProfile(profile,spaceId,machine){
  const space=spaces().find(s=>s.active&&s.id===spaceId&&(s.machine??null)===machine);
  if((spaceId?!space:spaces().some(s=>s.active))||profile.available!==true)return;
  const folder=space?spaceStartFolder(space):null;
  if(profile.key==='terminal'){
    run('tab.new',{...(folder?{folder}:{}),...(space?{space:space.id}:{}),...(profile.run?{argv:profile.run}:{})});
    return;
  }
  enqueue(space,machine,{name:profile.name,profile:profile.key,role:profile.role??null,cwd:folder??null,
    argv:profile.command?[profile.command,...(profile.configuredArgs??profile.run?.slice(1)??[])]:profile.run});
}
