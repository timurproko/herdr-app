// Git discovery demand on the real shared exec admission: one lookup per folder,
// background reads in waves of two, and selection reads never behind a sweep.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {createExecAdmission} from '../src/integration/herdr/exec-admission.js';

const later=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function harness() {
  let agents=[],panes=[],spaces=[],terminals=[],active=0,peak=0,discoveryActive=0,discoveryPeak=0;
  const calls=[],ledger=new Map();
  const admit=createExecAdmission({read:key=>ledger.get(key),write:(key,value)=>ledger.set(key,value),sleep:later});
  // Native work takes time so concurrency is observable; it settles in order.
  const native=async(kind,result)=>{
    active++;peak=Math.max(peak,active);
    if(kind==='discovery'){discoveryActive++;discoveryPeak=Math.max(discoveryPeak,discoveryActive);}
    try{await later(20);return result();}finally{active--;if(kind==='discovery')discoveryActive--;}
  };
  const exec=(command,args=[],options={})=>admit(([name,argv],nativeOptions)=>native('discovery',()=>{
    calls.push({command:name,args:argv,cwd:options.cwd});
    if(name==='git')return {code:0,stdout:`remote.origin.url git@github.com:owner/repo.git`};
    return {code:0,stdout:JSON.stringify({nameWithOwner:'owner/repo',url:'https://github.com/owner/repo'})};
  }),[command,[...args]],options);
  const screens=new Map();
  const hc=(args,options={})=>admit(([argv])=>native(options.selection?'selection':'discovery',()=>{
    calls.push({command:'hc',args:argv,selection:Boolean(options.selection)});return screens.get(argv[1])??{code:0,stdout:'{}'};
  }),[[...args]],{read:true,...options});
  const {AgentLinks}=await loadMod({mod:'custom-changes',host:{agents:()=>agents,panes:()=>panes,spaces:()=>spaces,terminals:()=>terminals,
    machines:()=>[],focused:()=>null,home:()=>'/home/test',shared:()=>null,setShared(){},exec,hc},modules:{'terminal-labels.js':'src/integration/herdr/terminal-labels.js','plugins/git/ci-footer.js':'src/plugins/git/ci-footer.js','integration/agent-context/context.js':'src/integration/agent-context/context.js','integration/agent-context/providers.js':'src/integration/agent-context/providers.js','integration/agent-context/validation.js':'src/integration/agent-context/validation.js','integration/agent-context/providers/a1.js':'src/integration/agent-context/providers/a1.js','integration/agent-context/providers/claude-code.js':'src/integration/agent-context/providers/claude-code.js'},entry:'export {AgentLinks} from "./agent-links.js";'});
  const add=(address,{cwd='/repo',app='claude-code',crew=null}={})=>{
    const tab=`${address}-tab`;agents.push({address,space:'local',tab,app});panes.push({terminal:address,pane:`${address}-pane`,tab,cwd,branch:'feature'});
    let group=spaces.find(s=>s.id==='local');if(!group){group={id:'local',machine:null,tabs:[]};spaces.push(group);}group.tabs.push({id:tab,name:'1',named:false});
    terminals.push({address,cwd,state:'live',...(crew?{labels:{'crew.kind':'ship','crew.pr':`https://github.com/owner/repo/pull/${crew}`}}:{})});
  };
  const tasks=[],cx={notify(){},sleep:later,spawn:fn=>tasks.push(fn(cx))};
  return {AgentLinks,add,calls,cx,tasks,hc,screens,peak:()=>peak,discoveryPeak:()=>discoveryPeak,reset:()=>{calls.length=0;tasks.length=0;peak=0;discoveryPeak=0;}};
}

const result=[];
for(const agents of [20,40])for(const mode of ['crew-same-folder','footer-same-folder','footer-worktrees']) {
  const h=await harness();
  for(let i=0;i<agents;i++)h.add('w'+i,{cwd:mode==='footer-worktrees'?'/tree'+i:'/repo',app:'claude-code',crew:mode==='crew-same-folder'?i%9+1:null});
  const links=new h.AgentLinks();links.refresh(h.cx);await later(0);
  // An explicit selection read submitted mid-sweep waits for at most the two
  // discovery reads Git keeps in the shared admission, not for the whole sweep.
  await later(5);
  const before=h.calls.length;
  await h.hc(['read','selected','--json','--lines','0'],{selection:true});
  const ahead=h.calls.findIndex(call=>call.selection)-before;
  await Promise.all(h.tasks);await later(50);
  const config=h.calls.filter(call=>call.command==='git').length,canonical=h.calls.filter(call=>call.command!=='git'&&call.command!=='hc').length;
  const folders=mode==='footer-worktrees'?agents:1;
  assert.equal(config,folders,`${mode}/${agents}: one config read per folder`);
  assert.equal(canonical,folders,`${mode}/${agents}: one canonical read per folder`);
  assert.ok(h.discoveryPeak()<=2,`${mode}/${agents}: at most two discovery reads at once, saw ${h.discoveryPeak()}`);
  assert.ok(h.peak()<=3,'Two discovery reads plus the selection read');
  assert.ok(ahead<=2,`${mode}/${agents}: selection waited behind ${ahead} discovery reads`);
  assert.equal(links.entries.size,agents,'Every agent still resolves its repository');
  result.push({agents,mode,config,canonical,discoveryPeak:h.discoveryPeak(),selectionBehind:ahead});
}

// Obsolete waiting targets leave the Git wave without reaching exec admission.
{
  const h=await harness();let enabled=true;
  for(let i=0;i<10;i++)h.add('w'+i,{cwd:'/tree'+i});
  const links=new h.AgentLinks(()=>enabled);links.refresh(h.cx);await later(0);await later(5);
  enabled=false;await Promise.all(h.tasks);await later(50);
  assert.ok(h.calls.filter(call=>call.command==='git').length<=2,'Only the reads already admitted when the panel was disabled ran');
}
// A disable/re-enable generation retires old discovery and its retry demand.
{
 const h=await harness();h.add('generation-worker',{crew:7});let generation=0;
 const links=new h.AgentLinks(()=>true,()=>generation);links.refresh(h.cx);await later(5);generation++;
 await Promise.all(h.tasks);assert.equal(links.entries.size,0,'Old generation cannot publish a canonical association');
 links.refresh(h.cx);await Promise.all(h.tasks);assert.equal(links.entries.size,1,'Current generation resolves normally');
}
// PR refresh supersedes a captured action without restarting ordinary
// background association for the same verified worker and folder.
{
  const h=await harness();h.add('worker',{crew:7});let provider=0,refresh=0;
  const links=new h.AgentLinks(()=>true,()=>provider,()=>refresh);
  links.refresh(h.cx);await Promise.all(h.tasks);
  const target=links.liveTarget('worker'),before=h.calls.length;
  const action=links.confirm(target,{number:7},'owner/repo');
  refresh++;links.refresh(h.cx);await Promise.all(h.tasks);
  assert.equal(await action,false,'An action must still recheck its captured epoch after yielding');
  assert.equal(h.calls.length,before+1,'Only the action started another native lookup');
  assert.equal(links.entries.get('worker').canonicalRepo,'owner/repo');
  links.invalidate();links.refresh(h.cx);await Promise.all(h.tasks);
  assert.equal(h.calls.length,before+3,'Explicit ordinary routing recovery forces discovery');
  provider++;links.refresh(h.cx);await Promise.all(h.tasks);
  assert.equal(h.calls.length,before+5,'Provider invalidation still retires cached associations');
}
console.log(JSON.stringify(result));
console.log('PASS discovery reads one lookup per folder, waves of two on the real shared admission, selection never behind a sweep');
