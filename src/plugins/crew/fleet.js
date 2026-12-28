// Crew owns identity and versioned task PR sourcing. Consumers use registry contributions only.
import { shared, setShared, spaces, panes, terminals, machines, checking, activePullTopology, FLEET_DISPLAY_KEY, fleetDisplayChangeAllowed, updateFleetDisplay } from '../api.js';
import { observeWorkerHome } from './worker-space.js';
import { fleetError, fleetGeneration, recordFleetFailure, resolveFleetFailure, fleetVerification, fleetRetry, deferFleetRetry, clearFleetRetry, clearFleetRetries } from './fleet-diagnostics.js';
export const FLEET_KEY = 'custom.fleet.links', DISPLAY_KEY = FLEET_DISPLAY_KEY;
const READS = 'custom.fleet.reads', TTL = 10000, EXPIRY = 30000, READ_LEASE = 45000, PROCESSING_LEASE = 2000, RENEW_MARGIN = 1000;
const readerOwner=`${Date.now()}-${Math.random()}`, activeReads=new Map(), arrivals=new Map(), transports=new Set();
function retireRead(key) {
  const read=activeReads.get(key);activeReads.delete(key);read?.task?.cancel?.();
  if(read?.flight&&!read.flight.started)transports.delete(read.flight);
}
const sourceIdentity = status => JSON.stringify([status?.home,status?.owner,status?.tasks?.map(t=>[t.id,t.state,t.terminal,t.project])]);
// Only reads witnessed by this running mod can authorize actions. Persisted
// timestamps/tokens alone are display history, not cold-start verification.
const verifiedTokens = new Map(), pendingTokens = new Map();
const enabled = () => shared('custom.spaces.preferences')?.connectFleetToCoordinator === true && shared('custom.plugins')?.crew?.enabled === true;
const machineOf = address => address?.includes('/') ? address.split('/')[0] : null;
const qualify = (address, machine) => typeof address !== 'string' || !address || (address.includes('/') && machineOf(address) !== machine) ? null : machine && !address.includes('/') ? `${machine}/${address}` : address;
const model = () => ({groups:spaces(), all:panes(), list:terminals()});
// A role hint can route waiting feedback, never a pair or an action scope.
function coordinatorCandidate(machine, snapshot) {
  const candidates=snapshot.list.filter(t=>t.state==='live' && machineOf(t.address)===machine && t.labels?.['custom.crew.home']==='1')
    .flatMap(t=>{
      const members=snapshot.all.filter(p=>p.terminal===t.address && !p.mod);
      const groups=members.length===1 ? snapshot.groups.filter(s=>(s.machine??null)===machine && s.tabs?.some(tab=>tab.id===members[0].tab)) : [];
      return groups.length===1 ? [{parent:groups[0].id,owner:t.address,ownerTab:members[0].tab,ownerPane:members[0].pane??null}] : [];
    });
  return candidates.length===1 ? candidates[0] : null;
}
const readyLayout = (machine, hosts=machines()) => hosts.some(h=>(h.name??null)===machine && h.layout==='ready');
// Working tasks can race Core exit before Crew confirms completion. Reported
// tasks have completed: their ended/removed terminals cannot block the home,
// but a still-live reported terminal must retain exact native membership.
const incompleteMembership = (status, machine, snapshot) => status.owner.live &&
  [{terminal:status.owner.terminal,state:'owner'},...status.tasks.filter(t=>['working','reported'].includes(t.state))].some(task=>{
    const id=qualify(task.terminal,machine);if(!id)return false;
    const terminal=snapshot.list.find(t=>t.address===id);
    if(!terminal)return task.state!=='reported';
    if(terminal.state!=='live')return task.state==='working';
    const members=snapshot.all.filter(p=>p.terminal===id && !p.mod);
    return !members.length || members.length===1 && !snapshot.groups.some(s=>(s.machine??null)===machine && s.tabs?.some(t=>t.id===members[0].tab));
  });
const canonicalPull = url => {
  if(!text(url,2048)) return false;
  const match=/^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/([1-9]\d*)$/.exec(url);
  return Boolean(match && ![match[1],match[2]].some(part=>part==='.' || part==='..') && Number.isSafeInteger(Number(match[3])));
};
function discoveryResult(value) {
  if(!value || typeof value!=='object' || Array.isArray(value) || !(
    value.status==='known' && canonicalPull(value.url) && ['recorded','github'].includes(value.source) && value.reason===null ||
    value.status==='none' && value.url===null && value.source===null && value.reason===null ||
    value.status==='unavailable' && value.url===null && value.source===null && text(value.reason,128) && /^[a-z][a-z0-9-]*$/.test(value.reason)
  )) throw Error('Invalid Crew PR discovery');
  return {status:value.status,url:value.url,source:value.source,reason:value.reason};
}
export function recordedSource(stdout) {
  if(typeof stdout !== 'string' || stdout.length > 1048576) throw Error('Crew status is too large');
  const value = JSON.parse(stdout);
  const object = item => item!==null && typeof item==='object' && !Array.isArray(item);
  // A malformed identity is a failed read, not evidence that ownership ended.
  // Crew explicitly emits owner:null for release and terminal:null for tasks
  // without a live worker; missing fields must not be coerced into either case.
  if(!object(value) || !text(value.home,2048) ||
    !(value.owner===null || object(value.owner) && text(value.owner.terminal) && typeof value.owner.live==='boolean') ||
    !Array.isArray(value.tasks) || value.tasks.length>4096 || value.tasks.some(t=>!object(t) || !text(t.id,128) ||
      !['preparing','working','reported','stopped','failed','closed'].includes(t.state) ||
      Object.hasOwn(t,'project') && !text(t.project,128) ||
      !(text(t.terminal) || t.terminal===null && !['working','reported'].includes(t.state)))) throw Error('Invalid Crew status');
  // Missing/unknown versions are recorded-only, never confirmed none. A v1
  // result must be complete. A malformed task PR fact is unavailable, never
  // absence or authority, and cannot poison other tasks from a verified home.
  const supported=object(value.prDiscovery) && value.prDiscovery.version===1;
  const tasks=value.tasks.map(t=> {
    let discovery=null;
    if(supported)try {discovery=discoveryResult(t.prDiscovery);}catch {discovery={status:'unavailable',url:null,source:null,reason:'invalid-discovery'};}
    return {id:t.id,terminal:t.terminal,state:t.state,...(typeof t.project==='string'?{project:t.project}:{}),pr:discovery?discovery.url:typeof t.pr==='string'?t.pr:null,
      ...(discovery?{discovery}: {})};
  });
  return {home:value.home,owner:value.owner===null?{terminal:null,live:false}:{terminal:value.owner.terminal,live:value.owner.live},tasks,
    ...(supported?{discovery:{version:1}}:{})};
}
// Placement labels are trusted only after exact live task/native membership.
const projectName = name => text(name,40) && /^(?:[a-z0-9]|\.[a-z0-9])[a-z0-9.-]*$/.test(name) && !name.includes('..') && !name.endsWith('.');
// Crew saves repository basenames separately from placement project keys. The
// same predicate is used by live binding and durable display restoration.
const displayName = name => text(name,4096) && name.trim().length>0 && !['.','..'].includes(name) && !/[/\\]/.test(name);
function placement(labels, task, tag) {
  const base=`fm-crew-${tag}`, version=labels['crew.space.version'], mode=labels['crew.space.mode'];
  if(version===undefined && mode===undefined && labels['crew.space.project']===undefined && labels['crew.space.name']===undefined)
    return {child:base,adoption:tag,mode:'combined',project:null,name:null};
  if(version!=='1' || !['combined','per-project'].includes(mode))return null;
  const project=labels['crew.space.project'],name=labels['crew.space.name'];
  if(!text(project,128))return null;
  // Crew's minimal fleet view omits task.project. Combined placement is
  // project-independent; supplied project evidence must still agree. Never
  // borrow this allowance for a per-project child or a contradictory task.
  const matches=project===task.project || task.project==='crew:self' && project==='crew';
  if(mode==='combined')return name===undefined && (matches || !Object.hasOwn(task,'project')) ? {child:base,adoption:tag,mode,project:null,name:null}:null;
  if(!matches || !displayName(name))return null;
  if(project==='crew:self')return {child:`${base}-self`,adoption:tag,mode,project,name};
  return projectName(project) ? {child:`${base}-project-${project}`,adoption:tag,mode,project,name}:null;
}
export const fleetChildren = value => value?.children ?? (value?.child ? [{child:value.child,adoption:value.adoption,mode:'combined',project:null,name:null}] : []);
// Disclosure follows the coordinator identity, not its changing population.
// This decoder is presentation-only migration for old membership-scoped folds.
function disclosureScope(binding) {
  try {
    const value=JSON.parse(binding);
    if(!Array.isArray(value))return null;
    if(value.length===7 && (value[0]===null || typeof value[0]==='string') && value.slice(1,4).every(v=>typeof v==='string'))return JSON.stringify(value.slice(0,6));
    if(value.length && value.every(v=>Array.isArray(v) && v.length===2 && typeof v[0]==='string')) {
      const scopes=value.map(v=>disclosureScope(v[1]));
      return scopes[0] && scopes.every(scope=>scope===scopes[0])?scopes[0]:null;
    }
  }catch {}
  return null;
}
export const fleetLinks = context => fleetChildren(context).map(child=>({...context,...child,binding:context.binding,
  disclosure:{key:context.pullScope,restore:disclosureScope}}));
const historicalTask = t => ({id:t.id,state:t.state,pr:t.pr,terminal:null,historical:true,...(t.discovery?{discovery:t.discovery}:{})});
const hasHistory = t => typeof t.id==='string' && t.id.length>0 && t.id.length<=128 && (typeof t.pr==='string' && t.pr.length>0 || t.discovery);
const pullLink = t => ({url:t.pr,terminal:t.terminal,task:t.id,historical:t.historical===true,...(t.space?{space:t.space}:{})});

// A status result contains no authoritative GitHub state or completion time.
// Keep unknown historical links (the PR may still be open), but do not revisit
// closed task records to establish live Crew membership or rebuild their links.
function pullIndex(status,machine,live) {
  const active=[],history=[],links=[],byPull=new Map(),repositories=new Set(),missingReported=Object.create(null);
  for(const task of status.tasks) {
    const address=qualify(task.terminal,machine);
    const missing=task.state==='reported'&&!live.has(address);
    if(missing&&address)missingReported[address]=true;
    if(task.state!=='closed'&&!missing)active.push(task);
    else if(hasHistory(task)) {
      const record=historicalTask(task);history.push(record);
      const match=/^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/([1-9]\d*)\/?$/.exec(record.pr??'');
      const number=Number(match?.[3]);
      if(!match||!Number.isSafeInteger(number)||[match[1],match[2]].some(part=>part==='.'||part==='..'))continue;
      const label=`${match[1]}/${match[2]}`,repo=label.toLowerCase(),key=`${repo}#${number}`;
      const link=pullLink(record);
      links.push(link);repositories.add(repo);
      if(!byPull.has(key))byPull.set(key,{repo,number,key,repositoryName:label,url:`https://github.com/${label}/pull/${number}`,targets:[]});
      byPull.get(key).targets.push({terminal:null,task:record.id,historical:true});
    }
  }
  const facts=history.map(t=>({task:t.id,historical:true,...t.discovery}));
  return {active,history,links,byPull:[...byPull],repositories:[...repositories],missingReported,facts,incomplete:history.some(t=>t.discovery?.status==='unavailable')};
}

function nativeIndex({groups,all,list}) {
  const live=new Map(),panes=new Map(),spacesByTab=new Map();
  for(const t of list)if(t.state==='live' && !live.has(t.address))live.set(t.address,t);
  for(const pane of all)if(!pane.mod)panes.set(pane.terminal,panes.has(pane.terminal)?null:pane);
  for(const group of groups) {
    const machine=group.machine??null;
    const tabs=spacesByTab.get(machine)??new Map();spacesByTab.set(machine,tabs);
    for(const id of new Set(group.tabs?.map(tab=>tab.id)))tabs.set(id,tabs.has(id)?null:group);
  }
  return {live,panes,spacesByTab};
}

export function bindFleet(status, machine, snapshot) {
  return bindStatus(status,machine,nativeIndex(snapshot));
}
function bindStatus(status,machine,{live,panes,spacesByTab},prepared) {
  if(!status?.owner?.live || !Array.isArray(status.tasks)) return null;
  const membership = address => {
    const id=qualify(address,machine),terminal=live.get(id),pane=panes.get(id),space=spacesByTab.get(machine)?.get(pane?.tab);
    return terminal && pane && space && machineOf(id)===machine ? {terminal,space:space.id,tab:pane.tab,pane:pane.pane} : null;
  };
  const owner = membership(status.owner.terminal);
  if(!owner) return null;
  const workers=[], fleets=new Map(), tags=new Set();
  const inventory=prepared?.missingReported?prepared:pullIndex(status,machine,live);
  // Old task records do not become workers if an address reappears. Require
  // fresh status for the changed membership rather than binding old aliases.
  for(const address of live.keys())if(Object.hasOwn(inventory.missingReported,address))return null;
  for(const task of inventory.active) {
    const member=membership(task.terminal);
    if(!member) continue;
    const labels=member.terminal.labels??{}, tag=labels['crew.home'];
    if(typeof task.id!=='string' || labels['crew.task']!==task.id || typeof tag!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(tag)) return null;
    const child=placement(labels,task,tag);
    if(!child || member.space.split('/').at(-1)!==child.child || labels['herdr.space']!==child.child || member.space===owner.space) return null;
    const record={...child,child:member.space},prior=fleets.get(member.space);
    if(prior && (prior.adoption!==record.adoption||prior.mode!==record.mode||prior.project!==record.project||prior.name!==record.name))return null;
    fleets.set(member.space,record);tags.add(tag);
    if(['working','reported'].includes(task.state)) workers.push({id:task.id,terminal:member.terminal.address,space:member.space,tab:member.tab,pane:member.pane,state:task.state,pr:task.pr,
      ...(task.discovery?{discovery:task.discovery}:{})});
  }
  if(tags.size>1) return null;
  const children=[...fleets.values()].sort((a,b)=>a.child.localeCompare(b.child)),child=children[0]?.child??null;
  const extra=children.length>1 || children.some(c=>c.mode!=='combined') ? {children}:{};
  const identity=[machine,status.home,owner.terminal.address,owner.space,owner.tab,owner.pane];
  const binding=JSON.stringify([...identity,extra.children??child]), pullScope=JSON.stringify(identity);
  // Completed records belong to this freshly verified status home, not to a
  // former live terminal. Reported tasks can outlive their terminal indefinitely
  // before being closed. They contribute links only, never adoption or focus.
  const reported=inventory.active.filter(t=>t.state==='reported' && !live.has(qualify(t.terminal,machine)) && hasHistory(t)).map(historicalTask);
  const tasks=[...workers,...inventory.history,...reported];
  return {parent:owner.space,child,...extra,machine,binding,pullScope,home:status.home,owner:owner.terminal.address,
    ownerTab:owner.tab??null,ownerPane:owner.pane??null,adoption:[...tags][0]??null,tasks,liveTasks:workers,
    liveLinks:workers.filter(t=>t.pr).map(pullLink),historyLinks:inventory.links,historicalByPull:inventory.byPull,historicalRepositories:inventory.repositories,
    reportedLinks:reported.filter(t=>t.pr).map(pullLink),
    ...(status.discovery?.version===1?{discovery:{version:1,tasks:[...workers.map(t=>({task:t.id,historical:false,...t.discovery})),...inventory.facts,...reported.map(t=>({task:t.id,historical:true,...t.discovery}))]}}:{}),
    incomplete:status.discovery?.version===1?inventory.incomplete||[...workers,...reported].some(t=>t.discovery?.status==='unavailable'):workers.some(t=>t.state==='working')};
}
const identityOf = bound => bound ? Object.fromEntries(['machine','parent','child','home','owner','ownerTab','ownerPane','adoption',...(bound.children?['children']:[])].map(key=>[key,bound[key]])) : null;
const identityParts = identity => [identity.machine,identity.home,identity.owner,identity.parent,identity.ownerTab,identity.ownerPane];
// Native placement is sufficient to defer a potential new row, never to attach
// it or authorize an action. Reuse exact membership/placement validation, with
// the label's project as provisional input until authoritative Crew status.
function enrollmentMembers(identity,snapshot) {
  if(!identity?.adoption)return [];
  const candidate=coordinatorCandidate(identity.machine,snapshot);
  if(!candidate || ['parent','owner','ownerTab','ownerPane'].some(key=>candidate[key]!==identity[key]))return [];
  const known=new Set(fleetChildren(identity).map(c=>c.child)),members=[],base=`fm-crew-${identity.adoption}`;
  for(const group of snapshot.groups) {
    if((group.machine??null)!==identity.machine || group.id===identity.parent || known.has(group.id))continue;
    const id=group.id.split('/').at(-1),project=id===base+'-self'?'crew:self':id.startsWith(base+'-project-')?id.slice((base+'-project-').length):null;
    if(qualify(id,identity.machine)!==group.id || !(id===base || id===base+'-self' || projectName(project)))continue;
    const mode=project?'per-project':'combined',tabs=new Set(group.tabs?.map(tab=>tab.id)??[]),panes=snapshot.all.filter(p=>tabs.has(p.tab));
    if(panes.some(p=>p.mod || p.terminal && machineOf(p.terminal)!==identity.machine))continue;
    const addresses=new Set(panes.map(p=>p.terminal)),people=snapshot.list.filter(t=>addresses.has(t.address) && t.state==='live');
    // Partial positive labels may be published separately. Explicit conflicting
    // fields refuse, but absence cannot promote this canonical slot to a root.
    const differs=(labels,key,value)=>labels[key]!==undefined && labels[key]!==value;
    if(people.some(t=>{const l=t.labels??{};return differs(l,'crew.home',identity.adoption) || differs(l,'herdr.space',id) ||
      differs(l,'crew.space.version','1') || differs(l,'crew.space.mode',mode) || project && differs(l,'crew.space.project',project) ||
      l['crew.task']!==undefined && !text(l['crew.task'],128) || l['crew.space.project']!==undefined && !text(l['crew.space.project'],128) || l['crew.space.name']!==undefined && (mode==='combined' || !displayName(l['crew.space.name']));}))continue;
    const tasks=people.map(t=>({id:t.labels?.['crew.task'],terminal:t.address,state:'working',...(t.labels?.['crew.space.project']!==undefined?{project:t.labels['crew.space.project']}:{})}));
    const complete=people.length && people.every((t,i)=>t.labels?.['crew.home']===identity.adoption && t.labels?.['herdr.space']===id && text(tasks[i].id,128) && placement(t.labels,tasks[i],identity.adoption)?.child===id);
    if(complete) {
      const bound=bindFleet({home:identity.home,owner:{terminal:identity.owner,live:true},tasks},identity.machine,snapshot);
      if(bound && JSON.stringify(identityParts(bound))===JSON.stringify(identityParts(identity)))for(const task of bound.tasks)
        members.push([task.id,task.terminal,task.space,task.tab,task.pane,fleetChildren(bound).find(c=>c.child===task.space)]);
    } else {
      const fields=['crew.home','crew.task','herdr.space','crew.space.version','crew.space.mode','crew.space.project','crew.space.name'];
      members.push([null,null,group.id,[...tabs].sort(),panes.map(p=>[p.tab,p.pane,p.terminal]),{provisional:true,labels:people.map(t=>[t.address,...fields.map(key=>t.labels?.[key])])}]);
    }
  }
  return members.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
// Cold arrival has no saved adoption yet. Reserved automatic IDs are only a
// bounded drawing hint; exact status/native binding remains the sole authority.
function arrivalIdentities(snapshot,remembered=true) {
  const saved=remembered?savedDisplays():[], identities=[...saved];
  for(const machine of new Set(snapshot.groups.map(s=>s.machine??null))) {
    const candidate=coordinatorCandidate(machine,snapshot);
    if(!candidate || saved.some(d=>d.machine===machine && ['parent','owner','ownerTab','ownerPane'].every(k=>d[k]===candidate[k])))continue;
    const entry=shared(FLEET_KEY)?.entries?.[machine??'local'];
    const home=qualify(entry?.status?.owner?.terminal,machine)===candidate.owner?entry.status.home:'';
    const tags=new Set();
    for(const group of snapshot.groups.filter(s=>(s.machine??null)===machine)) {
      const id=group.id.split('/').at(-1);
      if(qualify(id,machine)!==group.id)continue;
      const tabs=new Set(group.tabs?.map(t=>t.id)),addresses=new Set(snapshot.all.filter(p=>tabs.has(p.tab)).map(p=>p.terminal));
      const labelled=snapshot.list.find(t=>addresses.has(t.address) && t.labels?.['crew.home'])?.labels['crew.home'];
      const match=/^fm-crew-([a-zA-Z0-9-]{1,80}?)(?:-project-((?:[a-z0-9]|\.[a-z0-9])[a-z0-9.-]*)|-self)?$/.exec(id);
      const tag=labelled??match?.[1];
      if(typeof tag==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(tag))tags.add(tag);
    }
    for(const adoption of tags)identities.push({...candidate,machine,home,adoption,child:null});
  }
  return identities;
}
const arrivalMembers = (machine,snapshot,identity=null) => identity?.adoption ? enrollmentMembers(identity,snapshot)
  : arrivalIdentities(snapshot,false).filter(i=>i.machine===machine).flatMap(i=>enrollmentMembers(i,snapshot));
function pendingLinks(snapshot,hosts) {
  return arrivalIdentities(snapshot).flatMap(identity=>{
    if(!readyLayout(identity.machine,hosts) || !inMachine(snapshot,identity.parent,identity.machine))return [];
    const members=enrollmentMembers(identity,snapshot),key=identity.machine??'local',entry=shared(FLEET_KEY)?.entries?.[key];
    if(entry?.status?.owner?.live===false && locallyVerified(key,entry,false) && entry.signature===signature(identity.machine,snapshot,null))return [];
    // A completed read of this exact enrollment can authoritatively leave it
    // independent. A failed/obsolete read never acknowledges new membership.
    let acknowledged=new Set();
    if(entry?.status?.home===identity.home && qualify(entry.status?.owner?.terminal,identity.machine)===identity.owner)try {
      const prior=JSON.parse(entry.arrivalSignature);if(Array.isArray(prior))acknowledged=new Set(prior.map(member=>JSON.stringify(member)));
    }catch {}
    // Status without an as-yet-unpublished terminal cannot disprove its slot;
    // only that exact fully identified member receives a negative acknowledgment.
    return [...new Set(members.filter(member=>member[5]?.provisional || entry?.status?.tasks.some(t=>t.id===member[0] && t.state==='preparing' && !t.terminal) || !acknowledged.has(JSON.stringify(member))).map(member=>member[2]))]
      .map(child=>({parent:identity.parent,child,machine:identity.machine,pending:true,
        arrival:JSON.stringify([identity.machine,identity.parent,identity.owner,identity.ownerTab,identity.ownerPane])}));
  });
}
export function fleetPendingLinks() {
  return enabled()?pendingLinks(model(),machines()):[];
}
const taskMembership = bound => `[${(bound?.liveTasks??[]).map(t=>JSON.stringify([t.id,t.terminal,t.space,t.tab,t.pane])).sort((a,b)=>a.localeCompare(b)).join(',')}]`;
const withScopes = identity => ({...identity,pullScope:JSON.stringify(identityParts(identity)),binding:JSON.stringify([...identityParts(identity),identity.children??identity.child])});
const text = (value, max = 512) => typeof value==='string' && value.length>0 && value.length<=max && !/[\u0000-\u001f\u007f]/.test(value);
const inMachine = (snapshot, id, machine) => snapshot.groups.some(s=>s.id===id && (s.machine??null)===machine);
function displayRecord(value) {
  if(!value || typeof value!=='object' || Array.isArray(value) || !(value.machine===null || text(value.machine,128)) ||
    !text(value.parent) || !text(value.child) || value.parent===value.child || !text(value.home,2048) || !text(value.owner) ||
    !(value.ownerTab===null || text(value.ownerTab)) || !(value.ownerPane===null || text(value.ownerPane)) ||
    typeof value.adoption!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(value.adoption) ||
    machineOf(value.owner)!==value.machine) return null;
  const children=fleetChildren(value);
  if(!Array.isArray(children) || !children.length || children.length>4096 || new Set(children.map(c=>c?.child)).size!==children.length || children[0]?.child!==value.child || children.some(c=>{
    if(!c || !text(c.child) || c.child===value.parent || c.adoption!==value.adoption)return true;
    const labels={'crew.space.version':'1','crew.space.mode':c.mode,'crew.space.project':c.project??'legacy',...(c.name!==null?{'crew.space.name':c.name}:{})};
    const expected=placement(labels,{project:c.project??'legacy'},c.adoption);
    return !expected || c.child.split('/').at(-1)!==expected.child || machineOf(c.child)!==value.machine;
  }))return null;
  return withScopes(identityOf(value));
}
function savedDisplays() {
  const value=shared(DISPLAY_KEY);
  if(value?.version!==1 || !value.entries || typeof value.entries!=='object' || Array.isArray(value.entries) || Object.keys(value.entries).length>256) return [];
  const unique=new Map();
  for(const [key,item] of Object.entries(value.entries)) {const record=displayRecord(item);if(record && key===JSON.stringify(record.machine))unique.set(record.machine,record);}
  return [...unique.values()];
}
// Previously validated identity/status roots are discovery hints even while
// attachment is off. They grant no current-mode, fleet-action or setter proof.
export function knownFleetHomes() {
  const homes=savedDisplays().map(({machine,home})=>({machine,home})),saved=shared(FLEET_KEY);
  if(saved?.version!==1 || !saved.entries || typeof saved.entries!=='object' || Array.isArray(saved.entries) || Object.keys(saved.entries).length>256)return homes;
  for(const [key,entry]of Object.entries(saved.entries)) {
    const machine=entry?.machine,status=entry?.verificationStatus??entry?.status,owner=status?.owner;
    if(!(machine===null || text(machine,128)) || key!==(machine??'local') || !text(status?.home,2048) ||
      !owner || typeof owner.live!=='boolean' || !(text(owner.terminal) || owner.terminal===null&&!owner.live) ||
      !Array.isArray(status.tasks) || status.tasks.length>4096)continue;
    homes.push({machine,home:status.home});
  }
  return homes;
}
function nextDisplay(machine, bound, snapshot) {
  if(!bound)return null;
  const prior=savedDisplays().find(d=>d.machine===machine),children=new Map(fleetChildren(bound).map(c=>[c.child,c]));
  if(prior && prior.home===bound.home && prior.owner===bound.owner && prior.parent===bound.parent && (!bound.adoption || prior.adoption===bound.adoption))for(const child of fleetChildren(prior)) {
    if(children.has(child.child) || !inMachine(snapshot,child.child,machine))continue;
    const tabs=new Set(snapshot.groups.find(s=>s.id===child.child)?.tabs?.map(t=>t.id)??[]);
    const members=new Set(snapshot.all.filter(p=>tabs.has(p.tab) && !p.mod).map(p=>p.terminal));
    const conflict=snapshot.list.some(t=>members.has(t.address) && t.state==='live' && (t.labels?.['crew.task'] || t.labels?.['crew.home']) &&
      (t.labels?.['crew.home']!==child.adoption || t.labels?.['herdr.space']!==child.child.split('/').at(-1) ||
       child.mode==='per-project' && (t.labels?.['crew.space.version']!=='1' || t.labels?.['crew.space.mode']!=='per-project' || t.labels?.['crew.space.project']!==child.project || t.labels?.['crew.space.name']!==child.name)));
    if(!conflict)children.set(child.child,child);
  }
  const records=[...children.values()].sort((a,b)=>a.child.localeCompare(b.child));
  if(!records.length)return null;
  const extra=records.length>1 || records[0].mode!=='combined'?{children:records}:{};
  const record=displayRecord({...identityOf(bound),children:undefined,...extra,child:records[0].child,adoption:records[0].adoption});
  if(!record)throw Error('Fleet display identity is not coherent');
  return record;
}
function publishDisplay(machine, bound, evidence) {
  const record=displayRecord(identityOf(bound));
  updateFleetDisplay(machine,record?identityOf(record):null,evidence);
}
function pruneDisplays(snapshot, hosts) {
  const removed=[];
  for(const record of savedDisplays()) {
    const parentPresent=inMachine(snapshot,record.parent,record.machine),children=fleetChildren(record).filter(c=>inMachine(snapshot,c.child,record.machine));
    const missing=!parentPresent || children.length!==fleetChildren(record).length;
    if(!missing || !readyLayout(record.machine,hosts))continue;
    // Prune only absent identities; this does not witness status or renew actions.
    const kept=parentPresent && children.length ? withScopes({...identityOf(record),child:children[0].child,...(record.children?{children}:{})}):null;
    if(updateFleetDisplay(record.machine,kept,{ready:true,missing:true,verified:kept!==null}) && !parentPresent)removed.push(record.machine??'local');
  }
  if(removed.length) {
    const cached=shared(FLEET_KEY), reads={...shared(READS)};
    const cachedEntries={...cached?.entries};
    for(const key of removed){delete cachedEntries[key];delete reads[key];verifiedTokens.delete(key);pendingTokens.delete(key);}
    if(cached?.version===1)setShared(FLEET_KEY,{version:1,entries:cachedEntries});
    setShared(READS,reads);
  }
}
const witnessed = (key, token) => Boolean(token && (verifiedTokens.get(key)===token || pendingTokens.get(key)===token));
// Pair dependencies only. Names, ordering, selection and unrelated topology are
// never binding invalidators, even when they happen on the same machine.
function signature(machine, snapshot, identity) {
  const locations = terminal => snapshot.all.filter(p=>p.terminal===terminal && !p.mod).map(p=>[
    snapshot.groups.filter(s=>(s.machine??null)===machine && s.tabs?.some(t=>t.id===p.tab)).map(s=>s.id).sort(),p.tab,p.pane]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if(!identity) return JSON.stringify([snapshot.list.filter(t=>machineOf(t.address)===machine && (t.labels?.['custom.crew.home']==='1' || t.labels?.['crew.task']))
    .map(t=>[t.address,t.state,t.labels?.['custom.crew.home'],t.labels?.['crew.home'],t.labels?.['herdr.space'],locations(t.address)]).sort((a,b)=>a[0].localeCompare(b[0])),arrivalMembers(machine,snapshot)]);
  const owner=snapshot.list.find(t=>t.address===identity.owner),children=fleetChildren(identity);
  const facts=children.map(c=>{
    const child=snapshot.groups.find(s=>s.id===c.child && (s.machine??null)===machine),tabs=new Set(child?.tabs?.map(t=>t.id)??[]);
    const fleet=new Set(snapshot.all.filter(p=>tabs.has(p.tab) && !p.mod).map(p=>p.terminal));
    const labels=[...new Set(snapshot.list.filter(t=>fleet.has(t.address) && (t.labels?.['crew.home'] || t.labels?.['crew.task']))
      .map(t=>JSON.stringify([t.state,t.labels?.['crew.home'],t.labels?.['herdr.space'],t.labels?.['crew.space.version'],t.labels?.['crew.space.mode'],t.labels?.['crew.space.project'],t.labels?.['crew.space.name']])) )].sort();
    return [c.child,Boolean(child),labels];
  });
  return JSON.stringify([machine,identity.home,identity.parent,inMachine(snapshot,identity.parent,machine),owner?.state,owner?.labels?.['custom.crew.home'],locations(identity.owner),facts,arrivalMembers(machine,snapshot,identity)]);
}
function locallyVerified(key, entry, observe=true) {
  if(observe && entry?.token && pendingTokens.get(key)===entry.token)verifiedTokens.set(key,entry.token);
  return Boolean(entry?.token && (verifiedTokens.get(key)===entry.token || !observe&&pendingTokens.get(key)===entry.token));
}
export function fleetWitnessMachines(space,{observe=false}={}) {
  if(!enabled())return [];
  const state=shared(FLEET_KEY),entries=Object.entries(state?.entries??{});
  if(observe){
    observeVerificationReads(state,Date.now());
    if(state?.version===1)for(const [key,entry]of entries)locallyVerified(key,entry);
  }
  // Already witnessed status needs no topology walk just to request proof.
  // This is a demand hint, not a binding or permission to query GitHub.
  const unobserved=entries.filter(([key,entry])=>{
    const token=entry?.attemptToken??entry?.token;return token&&!witnessed(key,token);
  });
  if(!unobserved.length)return [];
  const snapshot=model(),hosts=machines(),displays=savedDisplays(),group=space===undefined?null:snapshot.groups.find(s=>s.id===space);
  return unobserved.flatMap(([key,entry])=> {
    const machine=entry?.machine??null;
    const candidate=coordinatorCandidate(machine,snapshot),display=displays.find(d=>d.machine===machine);
    const applicable=space===undefined ? candidate || display
      : group && (group.machine??null)===machine && (candidate?.parent===space || [display?.parent,...fleetChildren(display).map(c=>c.child)].includes(space));
    return applicable && readyLayout(machine,hosts)?[key]:[];
  });
}
export function fleetContexts({presentation = false} = {}) {
  if(!enabled())return [];
  return fleetContextValues({presentation,snapshot:model(),hosts:machines(),observe:true});
}
function observeVerificationReads(state,now) {
  // Non-owner copies witness a live verification, never a completed persisted
  // token. Native shared changes redraw them before and after publication.
  const reads=Object.entries(shared(READS)??{});if(!reads.length)return;
  const generation=fleetGeneration();
  for(const [key,read] of reads)
    if(read.until>now && read.generation===generation && read.kind!=='discovery' && read.token!==state?.entries?.[key]?.attemptToken)pendingTokens.set(key,read.token);
}
function fleetContextValues({presentation=false,observe=true,snapshot,hosts,parents}) {
  const state=shared(FLEET_KEY), now=Date.now();
  if(observe)observeVerificationReads(state,now);
  if(presentation) return savedDisplays().flatMap(record=>{
    if(!inMachine(snapshot,record.parent,record.machine))return [];
    const children=fleetChildren(record).filter(c=>inMachine(snapshot,c.child,record.machine));
    return children.length?[withScopes({...identityOf(record),child:children[0].child,...(record.children?{children}:{})})]:[];
  });
  if(state?.version!==1) return [];
  let index;
  return Object.entries(state.entries??{}).flatMap(([key,entry])=> {
    if(parents&&entry.identity?.parent&&!parents.has(entry.identity.parent))return [];
    const age=now-entry.at;
    if(!locallyVerified(key,entry,observe) || !Number.isFinite(age) || age<0 || age>=EXPIRY) return [];
    if(!readyLayout(entry.machine,hosts) || signature(entry.machine,snapshot,entry.identity)!==entry.signature) return [];
    const bound=bindStatus(entry.status,entry.machine,index??=nativeIndex(snapshot),entry.pullIndex);
    return bound && bound.binding===entry.binding ? [{...bound,taskMembershipVerified:taskMembership(bound)===entry.members,
      snapshotRevision:entry.statusRevision??entry.token}] : [];
  });
}
// Colour edits need the verified displayed relationship, not live worker membership.
// The exact retained pair is attested by a successful read witnessed in this mod;
// persisted display (or a fresh owner with a different retained child) is not proof.
export function fleetColorAllowed(pair) {
  if(!pair) return false;
  const snapshot=model(), shown=savedDisplays();
  return fleetContexts().some(context=> {
    const entry=shared(FLEET_KEY)?.entries?.[context.machine??'local'];
    const verified=displayRecord(entry?.displayIdentity);
    const displayed=shown.find(record=>record.machine===context.machine);
    return Boolean(verified && displayed && verified.parent===pair.parent && fleetChildren(verified).some(c=>c.child===pair.child) && verified.binding===pair.binding
      && context.pullScope===verified.pullScope
      && JSON.stringify(identityOf(displayed))===JSON.stringify(identityOf(verified))
      && signature(context.machine,snapshot,verified)===entry.displaySignature);
  });
}
// The injected bounded status reader owns capability fallback, never consumers.
export function refreshFleets(cx, readStatus, force = false, readDiscovery = null, inventoryCurrent = () => true) {
  if(checking())return;
  // Ready native absence is conclusive even while attachment/Crew is off.
  // This cleanup is layout-only: it must precede every verification/IO gate.
  // Retain already-known roots before native absence prunes their display rows.
  // This local admission is independent of the attachment gate below.
  if(shared('custom.plugins')?.crew?.enabled===true)for(const {machine,home}of knownFleetHomes())observeWorkerHome(machine,home);
  const snapshot=model(), hosts=machines();pruneDisplays(snapshot,hosts);
  if(!enabled()) {for(const key of activeReads.keys())retireRead(key);clearFleetRetries();return;}
  if(shared(FLEET_KEY) && shared(FLEET_KEY).version!==1)return;
  const deferred=[];
  const displays=savedDisplays(), candidates=pendingLinks(snapshot,hosts), present=new Set(snapshot.groups.map(s=>s.id));
  for(const [id]of arrivals)if(!present.has(id))arrivals.delete(id);
  for(const link of candidates)if((arrivals.has(link.child) || arrivals.size<4096) && arrivals.get(link.child)?.scope!==link.arrival)arrivals.set(link.child,{scope:link.arrival,at:Date.now(),retry:0});
  const relevant=new Set([...snapshot.list.filter(t=>t.state==='live' && (t.labels?.['custom.crew.home']==='1' || t.labels?.['crew.task'])).map(t=>machineOf(t.address)),...displays.map(d=>d.machine)]);
  const keys=new Set([...relevant].map(machine=>machine??'local'));
  clearFleetRetries(keys);
  for(const key of activeReads.keys())if(!keys.has(key)||key!=='local'&&!hosts.some(m=>m.name===key&&m.layout==='ready'))retireRead(key);
  for(const machine of relevant) {
    if(machine && !hosts.some(m=>m.name===machine && m.layout==='ready')) continue;
    const key=machine??'local', state=shared(FLEET_KEY), entry=state?.entries?.[key];
    const forced=force===true || Array.isArray(force) && force.includes(key);
    const reference=displays.find(d=>d.machine===machine)??entry?.identity, sig=signature(machine,snapshot,reference), now=Date.now();
    locallyVerified(key,entry);
    let pending=shared(READS)?.[key];
    const running=activeReads.get(key);
    let alive=false;
    try {alive=Boolean(running && running.token===pending?.token && (!running.task?.is_done || !running.task.is_done()));}catch {}
    if(pending?.owner===readerOwner && pending.phase==='transport' && alive && pending.transportUntil>now && pending.until-now<=RENEW_MARGIN) {
      // Keep at least a second of margin at renewal, without rewriting the
      // two-second liveness lease every 250ms. Only its live owner can renew.
      const until=Math.min(pending.transportUntil,now+PROCESSING_LEASE);
      if(until>pending.until){pending={...pending,until};setShared(READS,{...shared(READS),[key]:pending});}
    }
    // Pre-liveness leases from a retired build do not block a new runtime for
    // their whole command allowance. They are never witnessed verification.
    if(pending && !pending.owner)pending={...pending,until:Math.min(pending.until,(pending.transportUntil??pending.until)-READ_LEASE+PROCESSING_LEASE)};
    if(pending?.until>now) {
      if(pending.token!==entry?.attemptToken)pendingTokens.set(key,pending.token);
      if(pending.token!==entry?.attemptToken || witnessed(key,pending.token)) {
        if(forced && pending.kind==='discovery')deferred.push(key);
        continue;
      }
    }
    // Two finite arrival rechecks cover Crew's post-Core task-address window.
    // Never queue or force past an active native lease, or alter healthy polling.
    let arrivalDue=false;
    for(const link of candidates.filter(l=>l.machine===machine)) {
      // Transport failures keep their existing failure backoff. Only a coherent
      // owner snapshot can be waiting specifically for task-address publication.
      if(!entry?.status?.owner?.live || fleetRetry(machine))continue;
      const arrival=arrivals.get(link.child);if(!arrival)continue;
      const age=now-arrival.at;
      if(age<3000 && arrival.retry<2 && age>=[500,1500][arrival.retry]){arrival.retry++;arrivalDue=true;}
    }
    // Abandoned ownership/processing bypasses attempt and backoff gates.
    // Healthy native tasks renew liveness; cancelled predecessors cannot publish.
    const abandoned=Boolean(pending && pending.until<=now);
    const sameAttempt=(entry?.attemptSignature??entry?.signature)===sig, retry=sameAttempt?fleetRetry(machine):null;
    if(!forced && !arrivalDue && !abandoned && retry && now<retry.nextAt)continue;
    const cached=!forced && !arrivalDue && !abandoned && !retry && witnessed(key,entry?.attemptToken) && sameAttempt && now-(entry.attemptAt??entry.at)<TTL;
    const discovery=Boolean(cached && readDiscovery && shared('custom.plugins')?.git?.enabled!==false && entry?.binding && now-entry.at<EXPIRY && now-(entry.discoveryAttemptAt??-Infinity)>=TTL && inventoryCurrent());
    if(cached && !discovery)continue;
    if(running)retireRead(key);
    // Expiring a verification lease is not completion of its native call.
    // Keep room for a verification while any discovery call is held.
    if(transports.size>=16||[...transports].filter(flight=>flight.key===key&&flight.discovery===discovery).length>=(discovery?1:2))continue;
    if(pending && pending.until<=now)recordFleetFailure(machine,'expired-read',pending.generation??fleetGeneration(),{discard:true,subject:pending.subject??coordinatorCandidate(machine,snapshot)});
    const token=`${now}-${Math.random()}`, generation=fleetGeneration(), subject=coordinatorCandidate(machine,snapshot);
    pendingTokens.set(key,token);
    setShared(READS,{...shared(READS),[key]:{token,owner:readerOwner,until:now+PROCESSING_LEASE,transportUntil:now+READ_LEASE,phase:'transport',kind:discovery?'discovery':'verification',generation,subject}});
    const flight={key,discovery,started:false};transports.add(flight);
    const runningRead={token,task:null,flight};activeReads.set(key,runningRead);
    try {runningRead.task=cx.spawn(async view=> {
      const obsolete=()=>fleetGeneration()!==generation ? 'obsolete-generation' : !enabled() ? 'disabled' :
        discovery&&!inventoryCurrent() ? 'inventory-retired' :
        shared(READS)?.[key]?.token!==token ? 'replaced-read' : shared(READS)[key].until<=Date.now() ? 'expired-read' :
        signature(machine,model(),reference)!==sig ? 'obsolete-identity' :
        shared(FLEET_KEY) && shared(FLEET_KEY).version!==1 ? 'replaced-read' : null;
      const current=()=>!obsolete();
      let expiredRead=false;
      const discard=reason=>{
        if(reason==='inventory-retired')return; // A hidden/expired consumer has no discovery failure or retry timestamp.
        if(reason==='expired-read')expiredRead=true;
        recordFleetFailure(machine,reason,generation,{discard:true,subject});
      };
      try {
        await Promise.resolve();if(!current()) {discard(obsolete());return;}
        const progress=phase=>{
          if(!current() || !['transport','processing'].includes(phase))return;
          const reads=shared(READS), pending=reads[key],now=Date.now(),until=Math.min(pending.transportUntil,now+PROCESSING_LEASE);
          if(pending.phase===phase && (pending.until===until || phase==='transport' && pending.until-now>RENEW_MARGIN))return;
          setShared(READS,{...reads,[key]:{...pending,phase,until}});
        };
        flight.started=true;let output;
        try{output=await (discovery?readDiscovery:readStatus)(machine,{current,progress,yieldTurn:()=>new Promise(resolve=>view.timer.after(0,resolve))});}
        finally{transports.delete(flight);}
        if(!current()) {discard(obsolete());return;}
        let status;
        try {status=recordedSource(output);} catch {throw fleetError('invalid-status');}
        const latest=shared(FLEET_KEY), previous=latest?.entries?.[key], snapshot=model(), prior=previous?.status;
        if(discovery) {
          // Enrichment cannot renew verification or change a pair. Changed
          // membership is handed back to the higher-priority verifier.
          const same=previous?.token===entry.token && sourceIdentity(status)===sourceIdentity(previous.verificationStatus??prior);
          const changed=same&&JSON.stringify(status)!==JSON.stringify(prior);
          setShared(FLEET_KEY,{...latest,entries:{...latest.entries,[key]:{...previous,
            ...(changed?{status,pullIndex:pullIndex(status,machine,nativeIndex(snapshot).live),statusRevision:token}:same?{}:{attemptAt:0}),discoveryAttemptAt:Date.now()}}});
          return;
        }
        observeWorkerHome(machine,status.home);
        const verificationStatus=status;
        if(prior && JSON.stringify(status)===JSON.stringify(previous.verificationStatus))status=prior;
        const evidence={ready:readyLayout(machine),verified:true};
        if(!fleetDisplayChangeAllowed(evidence))throw fleetError('layout-unready');
        const changedOwner=prior && (prior.home!==status.home || prior.owner.terminal!==status.owner.terminal);
        if(!changedOwner && incompleteMembership(status,machine,snapshot)) throw fleetError('membership-incomplete');
        const native=nativeIndex(snapshot),inventory=pullIndex(status,machine,native.live);
        const missing=Object.keys(inventory.missingReported),previousMissing=previous?.pullIndex?.missingReported;
        const sameHistory=previousMissing&&Object.keys(previousMissing).length===missing.length&&missing.every(address=>Object.hasOwn(previousMissing,address));
        const statusRevision=status===prior&&sameHistory?(previous.statusRevision??previous.token):token;
        const bound=bindStatus(status,machine,native,inventory), identity=identityOf(bound), at=Date.now();
        const display=nextDisplay(machine,bound,snapshot), verifiedSignature=signature(machine,snapshot,identity);
        setShared(FLEET_KEY,{version:1,entries:{...(latest?.version===1?latest.entries:{}),[key]:{
          machine,at,attemptAt:at,token,attemptToken:token,signature:verifiedSignature,attemptSignature:signature(machine,snapshot,display??identity),status,verificationStatus,pullIndex:inventory,statusRevision,discoveryAttemptAt:forced?undefined:previous?.discoveryAttemptAt,binding:bound?.binding??null,identity,members:taskMembership(bound),
          displayIdentity:identityOf(display),displaySignature:signature(machine,snapshot,display),arrivalSignature:JSON.stringify(arrivalMembers(machine,snapshot))}}});
        verifiedTokens.set(key,token);publishDisplay(machine,display,evidence);
        if(bound && (bound.child || display))resolveFleetFailure(machine);
        else {
          recordFleetFailure(machine,!status.owner.live ? 'no-owner' : !bound ? 'identity-mismatch' : 'no-fleet',generation,{subject});
          clearFleetRetry(machine);
        }
      } catch(error) {
        if(current()) {
          recordFleetFailure(machine,error?.reason??'transport-error',generation,{subject,code:error?.code,timeout:error?.timeout});
          const latest=shared(FLEET_KEY);
          if(discovery) {
            setShared(FLEET_KEY,{...latest,entries:{...latest.entries,[key]:{...latest.entries[key],discoveryAttemptAt:Date.now()}}});
            return;
          }
          deferFleetRetry(machine,!sameAttempt);
          // Failed transport is not a negative relationship result. Back off
          // using attempt age without renewing successful verification age.
          setShared(FLEET_KEY,{version:1,entries:{...latest?.entries,[key]:{
            ...latest?.entries?.[key],machine,attemptAt:Date.now(),attemptToken:token,attemptSignature:signature(machine,model(),savedDisplays().find(d=>d.machine===machine)??latest?.entries?.[key]?.identity??reference)}}});
        } else discard(obsolete());
      } finally {
        // A late continuation must leave its expired lease as a recovery marker
        // even if it resumes before the lifecycle, inside a prior success TTL.
        if(shared(READS)?.[key]?.token===token && !expiredRead) {const reads={...shared(READS)};delete reads[key];setShared(READS,reads);}
        if(!flight.started)transports.delete(flight);
        if(activeReads.get(key)?.token===token)activeReads.delete(key);
        view.notify();
      }
    });}catch(error){
      retireRead(key);
      if(shared(READS)?.[key]?.token===token){const reads={...shared(READS)};delete reads[key];setShared(READS,reads);}
      throw error;
    }
  }
  return deferred;
}
export function invalidateFleet() {
  clearFleetRetries();
  setShared('custom.fleet.generation',(shared('custom.fleet.generation')??0)+1);
  setShared(FLEET_KEY,null);setShared(READS,{}); // Hide, never forget the last verified pair.
  verifiedTokens.clear();pendingTokens.clear();for(const key of activeReads.keys())retireRead(key);
}
export function fleetPullContext(space, {presentation=false} = {}) {
  // Live lookups must bind against fresh native collections. Captured values
  // are accepted only by fleetPullPresentations, which never grants authority.
  const context=pullContext(space,{presentation});
  return context ? {...context,presentationGeneration:fleetGeneration()} : null;
}
// Only the synchronous paint can reconcile from its own fresh native capture.
// This is not a snapshot override on the public live API.
export function fleetPaintPullContext(space,{token,presentation=false}={}) {
  const snapshot=activePullTopology(token);if(!snapshot || !enabled())return null;
  const input={snapshot,hosts:snapshot.hosts,parents:new Set([space])};
  const context=pullContext(space,{...input,presentation,contexts:fleetContextValues(input)});
  return context?{...context,presentationGeneration:fleetGeneration()}:null;
}
// Presentation-only work evidence. An unverified identity or retry deadline is
// not an active read, and this boolean grants no read/worker authority.
function fleetLoading(identity) {
  const read=shared(READS)?.[identity.machine??'local'];
  return Boolean(read && read.generation===fleetGeneration() && read.until>Date.now()
    && read.subject?.parent===identity.parent && read.subject?.owner===identity.owner);
}
// A display-only batch never records witnesses or grants read/action authority.
// Reuse its captured native collections and one strict binding for every space.
export function fleetPullPresentations(spaces,snapshot) {
  if(!enabled())return spaces.map(()=>null);
  const input={observe:false,snapshot,hosts:snapshot.hosts,parents:new Set(spaces)};
  const contexts=fleetContextValues(input);
  const verified=new Set(contexts.filter(context=>context.taskMembershipVerified).map(context=>context.parent));
  const displays=spaces.every(space=>verified.has(space))?[]:fleetContextValues({...input,presentation:true});
  const generation=fleetGeneration();
  return spaces.map(space=>{
    const context=pullContext(space,{...input,presentation:true,contexts,displays});
    return context?{...context,presentationGeneration:generation,displayOnly:true}:null;
  });
}
function pullContext(space, {presentation = false,observe=true,snapshot:captured=null,contexts=null,displays=null} = {}) {
  const context=(contexts??fleetContexts()).find(c=>c.parent===space && c.taskMembershipVerified);
  if(context) {
    // Fresh owner/home and native membership verification establish the scope,
    // even without a child, remembered display or task PR. Empty links are
    // authoritative emptiness, never permission to fall back to folder Git.
    const volatileLinks=[...context.liveLinks,...context.reportedLinks];
    return {...context,kind:'tasks',scope:context.pullScope,stale:false,loading:fleetLoading(context),
      linkRevision:JSON.stringify([context.snapshotRevision,volatileLinks]),links:[...context.liveLinks,...context.historyLinks,...context.reportedLinks]};
  }
  if(!presentation || !enabled())return null;
  let identity=(displays??(captured?fleetContextValues({presentation:true,snapshot:captured,hosts:captured.hosts}):fleetContexts({presentation:true}))).find(c=>c.parent===space);
  // In this runtime, retain the same live owner/home independently of the child.
  // No task/PR inventory is loaded from disk to manufacture action context.
  if(!identity) {
    const snapshot=captured??model(), state=shared(FLEET_KEY);
    if(state?.version===1)for(const [key,entry] of Object.entries(state.entries??{}))
      if(locallyVerified(key,entry,observe) && entry.identity?.parent===space) {
        const retained=withScopes(entry.identity), owner=bindFleet({...entry.status,tasks:[]},entry.machine,snapshot);
        if(owner?.pullScope===retained.pullScope)identity=retained;
      }
  }
  if(identity) {
    const snapshot=captured??model(),candidate=coordinatorCandidate(identity.machine,snapshot),owner=bindFleet({home:identity.home,owner:{terminal:identity.owner,live:true},tasks:[]},identity.machine,snapshot);
    const sameCandidate=!candidate || ['parent','owner','ownerTab','ownerPane'].every(k=>candidate[k]===identity[k]);
    if(sameCandidate && owner?.pullScope===identity.pullScope)return {...identity,kind:'tasks',scope:identity.pullScope,stale:true,loading:fleetLoading(identity),links:[],verification:fleetVerification(identity.machine,identity)};
    // Remembered rows can precede live owner facts. Keep an EMPTY Loading scope,
    // not ordinary folder Git or the former owner's retained PR inventory.
    return {...identity,kind:'tasks',scope:JSON.stringify(['remembered-wait',identity.machine,identity.parent,fleetGeneration(),candidate?.owner??null]),stale:true,loading:fleetLoading(candidate?{...candidate,machine:identity.machine}:identity),links:[],verification:candidate?fleetVerification(identity.machine,candidate):null};
  }
  const snapshot=captured??model(), group=snapshot.groups.find(s=>s.id===space);
  if(!group)return null;
  const machine=group.machine??null,candidate=coordinatorCandidate(machine,snapshot);
  if(candidate?.parent!==space)return null;
  const state=shared(FLEET_KEY),key=machine??'local',entry=state?.version===1?state.entries?.[key]:null;
  // Only a witnessed completed negative for these CURRENT dependencies can
  // suppress Loading. A prior owner's negative (or a diagnostic alone) cannot.
  const negative=entry?.status && entry.binding===null && locallyVerified(key,entry,observe) && entry.signature===signature(machine,snapshot,null);
  if(negative)return null;
  const fact=fleetVerification(machine,candidate);
  const verification=fact && !['no-owner','identity-mismatch','no-fleet'].includes(fact.reason)?fact:null;
  return {...candidate,machine,kind:'tasks',scope:JSON.stringify(['fleet-waiting',machine,candidate.parent,candidate.owner,candidate.ownerTab,candidate.ownerPane]),stale:true,loading:fleetLoading({...candidate,machine}),links:[],verification};
}
