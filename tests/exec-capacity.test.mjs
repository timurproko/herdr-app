import assert from 'node:assert/strict';
import {createExecAdmission,executionCapacityRefusal,EXEC_BUSY,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';
import {rowHarness} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
const raw="'herdr.exec': 16 execs are running already";
const refusal={code:1,stdout:JSON.stringify({error:{kind:'unavailable',message:'16 execs are running already'}}),stderr:''};
const model=new Map(),delays=[],ledgerWrites=[];let clock=1000;
const pause=async ms=>{delays.push(ms);clock+=ms;await tick();};
const make=()=>createExecAdmission({read:k=>model.get(k),write:(k,v)=>{ledgerWrites.push(structuredClone(v));model.set(k,structuredClone(v));},sleep:pause,now:()=>clock});
const q=make();
assert.equal(executionCapacityRefusal(Error(raw)),true);
assert.equal(executionCapacityRefusal(refusal),true);
for(const result of [{code:1,stderr:'16 execs are running already'},{code:1,stdout:JSON.stringify({error:{kind:'permission',message:'16 execs are running already'}})}])assert.equal(executionCapacityRefusal(result),false);
let attempts=0;
const result=await q(()=>{attempts++;if(attempts===1)throw Error(raw);return attempts<8?refusal:{code:0,stdout:'fresh',stderr:''};},['read'],{read:true});
assert.equal(result.stdout,'fresh');assert.equal(attempts,8);
assert.deepEqual(delays,[100,200,400,800,1600,2000,2000]);
assert.equal(ledgerWrites.length,2*attempts,'Every dispatch has just one settlement write, including refusal and recovery');
assert.deepEqual(ledgerWrites.filter((_,i)=>i%2===1).map(s=>[s.active.length,s.delay]),[...delays,0].map(delay=>[0,delay]));
assert.equal(model.get(EXEC_LEDGER).active.length,0);
assert.equal(model.get(EXEC_LEDGER).delay,0,'Successful recovery ends its backoff episode');

for(const failure of [refusal,Error(raw),new Error(`Transport refused: ${raw}`)]) {
 let writes=0;const action=()=>{writes++;if(failure instanceof Error)throw failure;return failure;};
 await assert.rejects(make()(action,['mutate']),e=>e.message===EXEC_BUSY&&!e.message.includes('herdr.exec'));
 assert.equal(writes,1,'Even proven pre-start actions never auto-replay');
}
for(const error of [Error('Lost acknowledgement'),Error('Command took longer than 15 s and was stopped'),Error('Permission denied')]) {
 let writes=0;await assert.rejects(make()(()=>{writes++;throw error;},['mutate']),e=>e===error);assert.equal(writes,1);
}
for(const fake of [
 {code:1,stdout:'',stderr:'Child says 16 execs are running already'},
 {code:1,stdout:JSON.stringify({error:{kind:'permission',message:'16 execs are running already'}}),stderr:''},
 {code:0,stdout:JSON.stringify({code:1,stdout:'',stderr:Buffer.from(raw).toString('base64')}),stderr:''},
]) {
 let tries=0;const sanitized=await make()(()=>{tries++;return fake;},['quoted'],{read:true});
 assert.equal(tries,1,'Child/permission lookalikes cannot authorize retry');
 assert.equal(sanitized.stderr,EXEC_BUSY);assert.ok(!JSON.stringify(sanitized).includes('execs are running already'));
}
for(const prefix of ['', 'x', 'xx', 'long-prefix']) {
 const child={code:0,stdout:JSON.stringify({code:1,stdout:'',stderr:Buffer.from(prefix+raw).toString('base64')}),stderr:''};
 assert.equal((await make()(()=>child,['encoded'],{read:true})).stderr,EXEC_BUSY);
}
{
 const store=new Map(),notices=[];
 const factory=()=>createExecAdmission({read:k=>store.get(k),write:(k,v)=>store.set(k,structuredClone(v)),sleep:pause,now:()=>clock,onBusy:message=>notices.push(message)});
 for(let i=0;i<2;i++)await assert.rejects(factory()(()=>refusal,['action']),e=>e.message===EXEC_BUSY);
 assert.deepEqual(notices,[EXEC_BUSY],'Independent copies share one throttled short action notification');
}
const realData={code:0,stdout:JSON.stringify({title:raw}),stderr:''};
assert.equal(await make()(()=>realData,['data'],{read:true}),realData,'Successful user data is not mistaken for a host error');
let current=true,starts=0;
await assert.rejects(make()(()=>{starts++;return refusal;},['cancel'],{read:true,current:()=>current,sleep:async()=>{current=false;}}),/superseded/);
assert.equal(starts,1,'Cancellation during backoff prevents redispatch');

// A real non-Git folder-list consumer also stays pending until recovery.
{
 const store=new Map(),waits=[];let time=0,available=false,rows=['last-good'],error=null;
 const sleep=()=>new Promise(r=>waits.push(r));
 const guard=createExecAdmission({read:k=>store.get(k),write:(k,v)=>store.set(k,structuredClone(v)),now:()=>time,sleep});
 const {listFolder}=await loadMod({host:{settings:()=>({}),exec:(command,args,options)=>guard(()=>available?{code:0,stdout:JSON.stringify({path:'C:/repo',parent:null,dirs:['fresh']})}:refusal,[command,args],options)},modules:{
  'folder-browser.js':'src/features/settings/folder-browser.js',
  'gpui-kit':{div(){},svg(){}},'gpui-base':{h_flex(){},v_flex(){},Popover:{}},
  'ui.js':{U:{},menuSurface(){},control(){},itemHover(){},emptyState(){},dropdownPlacement(){}},
  'settings-kit.js':{KIT:{picker:{height:400}},pickerHeader(){},pickerListHeight:()=>300,pickerFooter(){},changeCount(){}},
 },entry:'export {listFolder} from "./folder-browser.js";'});
 const pending=listFolder('pc2','C:/repo').then(value=>{rows=value.dirs;},e=>{error=e.message;});
 for(let i=0;i<20;i++)await Promise.resolve();assert.deepEqual(rows,['last-good']);assert.equal(error,null);
 available=true;time=100;waits.splice(0).forEach(r=>r());await pending;assert.deepEqual(Array.from(rows),['fresh']);assert.equal(error,null);
}

// Existing panel controllers receive a pending promise, never a capacity error.
// Exercise warm page, cold page, warm root and targeted coordinator reads.
for(const kind of ['page','cold','root','aggregate']) {
 let time=1000,readCalls=0,valid=true;const store=new Map(),waits=[],jobs=[];
 const sleep=ms=>new Promise(resolve=>waits.push({ms,resolve}));
 const admission=createExecAdmission({read:k=>store.get(k),write:(k,v)=>store.set(k,structuredClone(v)),sleep,now:()=>time});
 const run=()=>{readCalls++;throw Error(raw);};
 const exec=(command,args,options)=>admission(run,[command,args],{...options,sleep});
 const context={scope:'capacity-home',parent:'parent',machine:null,links:[{url:'https://github.com/owner/repo/pull/1'}]};
 const h=await rowHarness({host:{exec,shared:()=>0,spaces:()=>[],machines:()=>[]},modules:{
   'aggregate.js':'src/plugins/git/mod/aggregate.js',
   'plugins.js':{sidebarPanelEnabled:()=>valid,pluginPullContext:()=>context,pluginEvent(){}},
 }});
 const p=h.panel,cx={...h.cx,sleep,spawn:fn=>{const promise=Promise.resolve().then(()=>fn(cx));jobs.push(promise);return {is_done:()=>false};},timer:{after:()=>({cancel(){}}),every(){}}};
 p.aggregate=null;p.shown=()=>valid;p.repositoryOnline=()=>true;
 const rows=[h.facts.pullRow({number:1,title:'Last good PR',state:'OPEN',url:'https://github.com/owner/repo/pull/1',commits:{nodes:[]}})];
 p.pulls.open=kind==='cold'?null:rows;p.counts={open:7,closed:2};p.pages.open={cursor:'kept',hasMore:true};p.agentPull=1;
 const counts=p.counts,pages=p.pages.open;
 if(kind==='root'){p.syncAggregate=()=>false;p.refresh(cx);}
 else if(kind==='aggregate') {
   const aggregate=new h.AggregatePulls({shown:()=>valid});aggregate.sync(cx);
   assert.ok([...aggregate.entries.values()].every(entry=>!entry.error),'Coordinator first read stays pending, without a capacity notice');
 } else p.loadPulls('open',cx,true);
 for(let i=0;i<40;i++)await Promise.resolve();
 assert.equal(readCalls,1,`${kind}: first refusal is held by common boundary`);
 assert.equal(p.pulls.open,kind==='cold'?null:rows);assert.equal(p.counts,counts);assert.equal(p.pages.open,pages);assert.equal(p.agentPull,1);
 assert.equal(p.error??null,null);assert.equal(p.pullError??null,null);
 valid=false;time+=2000;waits.splice(0).forEach(w=>w.resolve());await Promise.all(jobs);assert.equal(readCalls,1,`${kind}: obsolete retry is not dispatched`);
}
// Busy manual replacement also cancels queued capacity retries before starting
// its one fresh read through this same ledger (not another admission queue).
{
 let time=1000,available=false,attempts=0;const store=new Map(),waits=[],jobs=[];
 const sleep=ms=>new Promise(resolve=>waits.push(resolve));
 const admission=createExecAdmission({read:k=>store.get(k),write:(k,v)=>store.set(k,structuredClone(v)),sleep,now:()=>time});
 const h=await rowHarness({host:{shared:()=>0,exec:(command,args,options)=>admission(()=>{
   attempts++;if(!available)throw Error(raw);
   if(command==='git')return {code:0,stdout:args[0]==='rev-parse'?'/repo':'main'};
   return {code:0,stdout:JSON.stringify({data:{repository:{open:{totalCount:1},closed:{totalCount:0},pullRequests:{nodes:[{number:1,title:'Fresh',state:'OPEN',headRefName:'feature',commits:{nodes:[]}}],totalCount:1,pageInfo:{hasNextPage:false,endCursor:null}}}}})};
 },[command,args],{...options,sleep})}});
 const p=h.panel,cx={...h.cx,sleep,spawn:fn=>{const job=Promise.resolve().then(()=>fn(cx));jobs.push(job);return {is_done:()=>false};},timer:{after:()=>({cancel(){}})}};
 p.aggregate=null;p.syncAggregate=()=>false;p.shown=()=>true;
 p.pulls.open=[h.facts.pullRow({number:1,title:'Last good',state:'OPEN',headRefName:'feature'})];p.commitRepository();
 p.loadPulls('open',cx,true);for(let i=0;i<60;i++)await Promise.resolve();assert.equal(attempts,1);
 for(let i=0;i<5;i++)p.requestRefresh(cx);
 assert.equal(attempts,1,'Busy clicks cannot flood capacity retries');assert.equal(p.pulls.open[0].title,'Last good');
 available=true;
 for(let i=0;i<20;i++){time+=2500;waits.splice(0).forEach(resolve=>resolve());await tick();}
 while(jobs.length)await Promise.all(jobs.splice(0));
 assert.equal(p.pulls.open[0].title,'Fresh');assert.equal(p.pullError,null);assert.equal(p.error,null);
 assert.equal(store.get(EXEC_LEDGER).active.length,0,'Replacement releases the original shared ledger reservations');
}
console.log('PASS exact capacity refusal/backoff, silent retained Git reads, busy replacement, cancellation, short action diagnostics, no mutation replay and child-output exclusions');
