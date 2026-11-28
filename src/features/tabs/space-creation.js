// Interim host gap, intentionally isolated here. Replace with native mod-only
// space creation when available. Fixed inner argv does NOT bypass the native
// interactive/login wrapper: the user's shell profiles still run first.
import { spaces, panes, machines, window, exec, run, notify, checking } from './host.js';
import { spaceCreations, saveSpaceCreations } from './space-actions.js';
const START = 'custom-space-start';

export async function createSpaceAtStart(job,cx,live,record) {
  const prior=new Set(spaces().map(s=>s.id));
  const ready=()=>machines().some(m=>m.name===job.machine && m.layout==='ready');
  const check=()=>{if(!live() || !ready())throw Error('Space preparation was interrupted; any initial terminal was left untouched.');};
  const wait=async read=>{for(let i=0;i<80;i++){check();const value=read();if(value)return value;await cx.sleep(100);}throw Error('Start was not acknowledged; the initial terminal was left in place.');};
  let id=null;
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
      // Fixed platform probes; no Node/companion installation is required.
      try { windows=(await exec('cmd.exe',['/d','/c','exit','0'],{on:job.machine,timeout:5000})).code===0; } catch { windows=false; }
      check();
      if(!windows) {
        const result=await exec('/bin/sh',['-c','printf custom-start-shell'],{on:job.machine,timeout:5000});
        if(result.code!==0 || result.stdout.trim()!=='custom-start-shell') throw Error('The target plain shell could not be verified.');
      }
    }
    check();
    const argv=windows ? ['cmd.exe','/d','/q'] : ['/bin/sh','-c','unset ENV BASH_ENV; exec /bin/sh -i'];
    run('space.new',{machine:job.machine??'',...(job.folder?{folder:job.folder}:{}),tab:job.token,argv,focus:false});
    const space=await wait(()=>{
      const matches=spaces().filter(s=>!prior.has(s.id) && (s.machine??null)===job.machine && s.tabs.some(t=>t.name===job.token));
      return matches.length===1 ? matches[0] : null;
    });
    id=space.id;record(id);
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
    reveal();throw error;
  }
}

export function startSpaceCreations(owner,cx) {
  if(checking() || !cx?.spawn) return;
  owner.spaceCreationJobs ??= new Set();
  for(const job of spaceCreations()) {
    if(job.phase!=='queued' || owner.spaceCreationJobs.has(job.token))continue;
    owner.spaceCreationJobs.add(job.token);
    cx.spawn(async cx=>{
      await cx.sleep(0);
      const update=patch=>saveSpaceCreations(spaceCreations().map(j=>j.token===job.token?{...j,...patch}:j));
      const live=()=>spaceCreations().some(j=>j.token===job.token && j.phase==='starting');
      try {
        if(!spaceCreations().some(j=>j.token===job.token && j.phase==='queued'))return;
        update({phase:'starting'}); // Claim before any await, across mounted copies.
        await createSpaceAtStart(job,cx,live,space=>update({space}));
        update({phase:'done',until:Date.now()+1000});
      } catch(error) {
        update({phase:'failed',until:Date.now()+1000});
        notify({title:'Could not open Start',body:error?.message??'Any initial terminal was left untouched.',level:'error'});
      } finally {owner.spaceCreationJobs.delete(job.token);cx.notify();}
    });
  }
}
