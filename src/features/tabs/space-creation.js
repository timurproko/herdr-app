// Interim host gap, intentionally isolated here. Replace with native mod-only
// space creation when available. Fixed inner argv does NOT bypass the native
// interactive/login wrapper: the user's shell profiles still run first.
import { spaces, panes, machines, window, exec, run, shared, checking } from './host.js';
import { spaceCreations, saveSpaceCreations, creationProgress, saveCreationProgress, spaceCreationNotice, rememberLateSpaceTag, SPACE_CREATION_PREFIX, SPACE_CREATION_LIFETIME } from './space-creation-state.js';
const START = 'custom-space-start';
// A fresh runtime identity: persisted progress never authorizes a new owner.
const RECEIVER = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const pending = job => ['queued','starting'].includes(job.phase);
function progress(token,patch) {
  const state=creationProgress();saveCreationProgress({...state,requests:state.requests.map(j=>j.token===token?{...j,...patch}:j)});
}
export function routeSpaceCreation(command,cx) {
  if(typeof command!=='string' || !command.startsWith(SPACE_CREATION_PREFIX))return false;
  let job;
  try {
    if(command.length>16384)throw Error('The space request is too long.');
    job=JSON.parse(command.slice(SPACE_CREATION_PREFIX.length));
    const state=creationProgress(), ticket=state.requests.find(j=>j.token===job?.token && j.receiver===RECEIVER);
    if(!ticket || ticket.phase!=='queued')return true; // Another copy claimed it, or obsolete intent.
    if(job.receiver!==RECEIVER || ticket.until<=Date.now() || job.until!==ticket.until
      || job.until>Date.now()+SPACE_CREATION_LIFETIME || !/^__custom-start-[a-z0-9-]{1,100}$/.test(job.token)
      || ![job.machine,job.folder,job.origin,job.originTab].every(v=>v===null || typeof v==='string'))throw Error('The space request expired. Try again.');
    saveSpaceCreations([...spaceCreations(),{...job,phase:'queued'}]);
    startSpaceCreations({},cx);
  } catch(error) {
    if(job?.token)progress(job.token,{phase:'failed',until:Date.now()+1000});
    spaceCreationNotice('Could not prepare the space request. Try again shortly.');
  }
  return true;
}

export async function createSpaceAtStart(job,cx,live,record) {
  const prior=new Set(spaces().map(s=>s.id));
  const ready=()=>machines().some(m=>m.name===job.machine && m.layout==='ready');
  const check=()=>{if(!live() || !ready())throw Error('Space preparation was interrupted; any initial terminal was left untouched.');};
  const wait=async read=>{for(let i=0;i<80;i++){check();const value=read();if(value)return value;await cx.sleep(100);}throw Error('Start was not acknowledged; the initial terminal was left in place.');};
  let id=null, asked=false;
  const current=()=>spaces().find(s=>s.id===id && (s.machine??null)===job.machine);
  const reveal=()=>{
    const active=spaces().find(s=>s.active), tab=active?.tabs.find(t=>t.active)?.id??null;
    if(ready() && current() && (active?.id===id || active?.id===job.origin && tab===job.originTab || !active && !job.origin)) run('space.select',{id});
  };
  try {
    check();
    const platform=window()?.platform;
    let windows=job.machine===null && platform ? platform==='windows' : null;
    if(windows===null) {
      // Read admission may wait/retry, but never beyond this captured request.
      const options={on:job.machine,timeout:5000,read:true,current:()=>live() && ready()};
      const missing=value=>/not found|no such file|cannot find|os error 2|not recognized/i.test(String(value??''));
      try {
        const result=await exec('cmd.exe',['/d','/c','exit','0'],options);
        if(result.stderr?.trim()==='App is busy. Try again shortly.')throw Error('The target shell could not be checked. Try again.');
        if(result.code===0)windows=true;
        else if(result.code===127 || missing(result.stderr))windows=false;
        else throw Error('The target shell could not be checked. Try again.');
      } catch(error) {
        if(error?.obsolete || error?.kind==='capacity' || !missing(error?.message))throw Error('The target shell could not be checked. Try again.');
        windows=false;
      }
      check();
      if(!windows) {
        const result=await exec('/bin/sh',['-c','printf custom-start-shell'],options);
        if(result.code!==0 || result.stdout.trim()!=='custom-start-shell') throw Error('The target plain shell could not be verified.');
      }
    }
    check();
    const argv=windows ? ['cmd.exe','/d','/q'] : ['/bin/sh','-c','unset ENV BASH_ENV; exec /bin/sh -i'];
    run('space.new',{machine:job.machine??'',...(job.folder?{folder:job.folder}:{}),tab:job.token,argv,focus:false});asked=true;
    // A reload from here on leaves only the ledger to say which tag may still arrive.
    record({sent:true,machine:job.machine});
    const space=await wait(()=>{
      const matches=spaces().filter(s=>!prior.has(s.id) && (s.machine??null)===job.machine && s.tabs.some(t=>t.name===job.token));
      return matches.length===1 ? matches[0] : null;
    });
    id=space.id;record({space:id});
    const initial=space.tabs.find(t=>t.name===job.token), initialId=initial.id;
    const shell=await wait(()=>{
      const members=panes().filter(p=>p.tab===initialId);
      return members.length===1 && members[0].terminal && members[0].program?.shell===true && !members[0].program?.agent && !members[0].app ? members[0] : null;
    });
    const unchanged=()=>{
      const currentSpace=current(), members=panes().filter(p=>p.tab===initialId);
      return currentSpace && currentSpace.tabs.some(t=>t.id===initialId && t.name===job.token)
        && members.length===1 && members[0].pane===shell.pane && members[0].terminal===shell.terminal
        && members[0].program?.shell===true && !members[0].program?.agent && !members[0].app;
    };
    check();if(!unchanged() || current().tabs.length!==1)throw Error('The initial tab changed; it was left untouched.');
    run('tab.new',{space:id,mod:START,name:'Start',props:{spaceId:id},focus:false});
    const start=await wait(()=>{
      if(!current())throw Error('The new space was closed.');
      const candidates=current().tabs.filter(t=>{
        const members=panes().filter(p=>p.tab===t.id);
        return members.length===1 && members[0].mod===START && !members[0].terminal;
      });
      return candidates.length===1 ? candidates[0] : null;
    });
    check();
    if(!unchanged() || current().tabs.length!==2 || !current().tabs.some(t=>t.id===start.id)) throw Error('The new space gained other work; its initial tab was left untouched.');
    // Closing an active tab within a background space does not select that space.
    // The proven Start tab prevents native last-tab removal of the space.
    run('tab.close',{id:initialId,confirmed:true});
    await wait(()=>{
      const s=current();if(!s)throw Error('The new space was closed.');
      return !s.tabs.some(t=>t.id===initialId) && s.tabs.some(t=>t.id===start.id);
    });
    reveal();return id;
  } catch(error) {
    // No rollback/kill/retry: retain the terminal, including any profile-started work.
    const bootstrap=current()?.tabs.find(t=>t.name===job.token);
    if(bootstrap && ready()) run('tab.rename',{id:bootstrap.id,name:''});
    else if(asked && (bootstrap || !current())) rememberLateSpaceTag(job.machine,job.token);
    reveal();throw error;
  }
}

// Only a job that still waits, or one its lapsed lease released, reports for its request.
const awaitedByLaunch=tag=>(shared('custom.profile-launches')??[]).some(j=>j.newSpace && (j.phase==='starting' || j.released) && `__custom-start-${j.token}`===tag);
export function startSpaceCreations(_owner,cx) {
  if(checking() || !cx?.spawn) return;
  const now=Date.now(), state=creationProgress();
  if(state.receiver?.id!==RECEIVER && state.receiver?.until>now)return;
  // Herdr refreshes every mounted mod on a changed shared value. Keep the
  // receiver live without publishing a new timestamp on every 250ms tick.
  const renew=state.receiver?.id!==RECEIVER || state.receiver.until-now<=750;
  if(renew)state.receiver={id:RECEIVER,until:now+2000};
  const requestCount=state.requests.length, unfinished=[];let interrupted=false, unreported=false;
  state.requests=state.requests.filter(j=>pending(j) || j.until>now).map(j=>{
    if(pending(j) && (j.receiver!==RECEIVER || j.until<=now)) {
      // After a reload, a Coordinator job waiting on this request reports the interruption itself.
      interrupted=true;unreported||=j.receiver===RECEIVER || !awaitedByLaunch(j.token);
      if(j.sent)unfinished.push(j);
      return {...j,phase:'failed',until:now+1000};
    }
    return j;
  });
  if(renew || interrupted || state.requests.length!==requestCount)saveCreationProgress(state);
  // Only requests that have just ended: a running one still finds its space by this tag.
  for(const j of unfinished)rememberLateSpaceTag(j.machine,j.token);
  if(unreported)spaceCreationNotice('Opening a space was interrupted. Check spaces before trying again.');
  for(const job of spaceCreations()) {
    if(job.receiver!==RECEIVER || job.phase!=='queued')continue;
    const ticket=creationProgress().requests.find(j=>j.token===job.token);
    if(ticket?.phase!=='queued' || ticket.until<=now)continue;
    const update=patch=>{
      saveSpaceCreations(spaceCreations().map(j=>j.token===job.token?{...j,...patch}:j));
      progress(job.token,patch); // Only the space ID and phase cross copies, for a waiting Coordinator job.
    };
    const live=()=>creationProgress().requests.some(j=>j.token===job.token && j.receiver===RECEIVER && j.phase==='starting' && j.until>Date.now());
    update({phase:'starting'}); // Synchronous one-time claim before spawn/await.
    cx.spawn(async cx=>{
      await cx.sleep(0);
      try {
        await createSpaceAtStart(job,cx,live,update);
        update({phase:'done',until:Date.now()+1000});
      } catch(error) {
        // Expiry can happen inside admission before the lifecycle tick. Report
        // it here unless that tick already settled/reported the same token.
        const report=creationProgress().requests.some(j=>j.token===job.token && j.phase==='starting');
        update({phase:'failed',until:Date.now()+1000});
        if(report)spaceCreationNotice(Date.now()>=job.until ? 'Opening a space took too long. Check spaces before trying again.'
          : /execs? are running already/i.test(error?.message??'') || error?.kind==='capacity' ? 'App is busy. Try again shortly.'
          : error?.message??'Opening a space failed.');
      } finally {cx.notify();}
    });
  }
}
