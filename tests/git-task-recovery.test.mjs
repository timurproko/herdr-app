// Review regressions. A dead host task and an unsettled transport are distinct:
// cancelled task handles below intentionally do not settle the mock exec call.
import assert from 'node:assert/strict';
import test from 'node:test';
import {rowHarness} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {servicePanelTasks} from '../src/plugins/git/mod/task-turns.js';

const spin=async()=>{for(let i=0;i<120;i++)await Promise.resolve();};
function scheduler() {
  let now=Date.now();const timers=[],spawns=[],errors=[];
  const handle=()=>({done:false,cancelled:false,is_done(){return this.done;},cancel(){this.done=true;this.cancelled=true;}});
  const cx={notify(){},sleep:async()=>{},spawn(fn){
    const task=handle();spawns.push(task);task.enter=()=>{
      Promise.resolve().then(()=>fn(cx)).then(()=>task.done=true,error=>{task.done=true;errors.push(error);});
    };
    if(!cx.deferSpawn)task.enter();return task;
  },timer:{after(ms,fn){const timer=Object.assign(handle(),{due:now+ms,fn});timers.push(timer);return timer;}}};
  const advance=async ms=>{
    now+=ms;
    for(const timer of timers.filter(timer=>!timer.done&&timer.due<=now)){timer.done=true;timer.fn(cx);}
    await spin();assert.deepEqual(errors,[]);
  };
  return {cx,advance,spawns,timers,Date:class extends Date{static now(){return now;}}};
}
const plugins={'plugins.js':{sidebarPanelEnabled:()=>true,pluginEvent(){},pluginPullContext:space=>space==='coordinator'?{scope:'test-home',parent:space,stale:true,links:[]}:null}};
async function worker(clock,exec) {
  const h=await rowHarness({globals:{Date:clock.Date},host:{exec,shared:()=>0,spaces:()=>[],machines:()=>[]},modules:{...plugins,
    'aggregate.js':'src/plugins/git/mod/aggregate.js'}});
  const p=h.panel;p.aggregate=null;p.root=null;p.repo=null;p.syncAgent=()=>{};p.syncWebhooks=()=>{};p.syncChecksFallback=()=>{};
  Object.assign(h.place,{space:'worker',terminal:'builder',app:'codex'});
  return h;
}

test('expired root retries after two held transports settle',async()=>{
  const clock=scheduler(),held=[];let healthy=false,probes=0;
  const h=await worker(clock,(_cmd,args)=>{
    if(args[0]==='symbolic-ref')return {code:0,stdout:'main'};
    assert.equal(args[0],'rev-parse');probes++;
    return healthy?{code:0,stdout:'/repo'}:new Promise(resolve=>held.push(resolve));
  });
  const p=h.panel,owner=p.repositoryOwner(),cx=p.controllerContext(clock.cx,true),reads=h.facts.gitReads(h.transport);
  p.refresh(clock.cx);await spin();
  for(let n=1;n<=2;n++) {
    assert.equal(probes,n);const task=owner.rootRequest.task;
    await clock.advance(60001);owner.expireReads(cx);
    assert.equal(task.cancelled,true);assert.equal(reads.transports.size,n,'JS expiry does not settle native transport');
    await clock.advance(h.facts.READ_RECHECK_INTERVAL);
  }
  assert.equal(held.length,2,'A third native probe is refused while both transports are held');
  assert.equal(owner.loading,false);assert.match(owner.error,/interrupted/);
  assert.ok(owner.rootReadWake.readWake.task,'The refused retry still owns a next wake');
  healthy=true;for(const resolve of held)resolve({code:0,stdout:'/obsolete'});await spin();
  assert.equal(reads.transports.size,0);assert.equal(owner.root,null,'Neither expired result is accepted');
  await clock.advance(h.facts.READ_RECHECK_INTERVAL);
  assert.equal(probes,3,'Only the existing retry wake starts the healthy probe');
  assert.equal(owner.root,'/repo');assert.equal(owner.branch,'main');assert.equal(owner.error,null);
  assert.equal(owner.rootRequest.task.cancelled,false,'A valid top-level response can reset page state without cancelling its own branch continuation');
});

test('coordinator entry and an ordinary generation reset retire root owners',async()=>{
  const clock=scheduler(),held=[];
  const h=await worker(clock,(_cmd,args)=>{assert.equal(args[0],'rev-parse');return new Promise(resolve=>held.push(resolve));});
  const p=h.panel,owner=p.repositoryOwner(),cx=p.controllerContext(clock.cx,true),reads=h.facts.gitReads(h.transport);
  for(let n=1;n<=3;n++) {
    Object.assign(h.place,{space:'worker',cwd:`/worker-${n}`});p.refresh(clock.cx);await spin();
    const task=owner.rootRequest.task;assert.equal(task.is_done(),false);
    const wake=owner.rootReadWake={};
    h.facts.retryRead(wake,cx,{quiet:true,retryAt:clock.Date.now()+10000},()=>assert.fail('Obsolete root wake fired'));
    const timer=wake.readWake.task;
    Object.assign(h.place,{space:'coordinator',cwd:'/coordinator'});assert.equal(p.syncAggregate(cx),true);
    assert.equal(task.cancelled,true);assert.equal(timer.cancelled,true);assert.equal(owner.rootRequest,null);assert.equal(owner.rootReadWake,null);
    assert.equal(reads.transports.size,n,'Switching views retires the adopted task, not the native call');
  }
  await clock.advance(10001);assert.equal(held.length,3,'Old wakes cannot admit work in the new context');
  // The ordinary entry reset uses the same root owner when a generation is
  // replaced without changing spaces or the exact folder path.
  Object.assign(h.place,{space:'worker',cwd:'/generation'});p.refresh(clock.cx);await spin();
  const prior=owner.rootRequest.task,at=held.length;
  p.aggregate.presentationGeneration='new-generation';p.prepareOrdinary(cx,p.captureInput({live:true}));await spin();
  assert.equal(prior.cancelled,true);assert.notEqual(owner.rootRequest.task,prior);assert.equal(held.length,at+1);
  p.close();for(const resolve of held)resolve({code:0,stdout:'/obsolete'});await spin();
  assert.equal(reads.transports.size,0);assert.notEqual(owner.root,'/obsolete');
});

for(const stage of ['before-body','in-flight'])test(`an ended safety runner rearms (${stage})`,async()=>{
  const clock=scheduler(),calls=[];let held;
  const checks=checked=>Array.from({length:2},(_,i)=>({name:`check-${i}`,status:i<checked?'COMPLETED':'IN_PROGRESS',conclusion:i<checked?'SUCCESS':null}));
  const result=checked=>({code:0,stdout:JSON.stringify({data:{repository:{open:{totalCount:1},closed:{totalCount:0},pr1:{number:1,state:'OPEN',isDraft:false,headRefOid:'head',commits:{nodes:[{commit:{statusCheckRollup:{state:checked===2?'SUCCESS':'PENDING',contexts:{nodes:checks(checked),pageInfo:{hasNextPage:false}}}}}]}}}}})});
  const h=await rowHarness({globals:{Date:clock.Date},host:{shared:()=>0,exec:(_cmd,args)=>{
    calls.push(args);
    if(stage==='in-flight'&&calls.length===1)return new Promise(resolve=>{held=()=>resolve(result(1));});
    return result(2);
  }}});
  const p=h.panel,f=h.facts;p.pulls.open=[f.pullRow({number:1,state:'OPEN',headRefOid:'head',statusCheckRollup:checks(0)})];
  const fallback=p.checksFallback=new f.ChecksFallback({snapshot:()=>p.fallbackSnapshot(),read:(...args)=>p.readPendingChecks(...args),now:clock.Date.now});
  p.tasksShown=true;fallback.sync(clock.cx);clock.cx.deferSpawn=stage==='before-body';await clock.advance(f.CHECKS_INTERVAL);
  const runner=fallback.runner,oldCheck=p.fallbackRequest;
  assert.notEqual(runner,null);assert.equal(calls.length,stage==='before-body'?0:1);
  if(oldCheck)assert.equal(p.pullLoading,true);
  runner.task.done=true;clock.cx.deferSpawn=false;
  // Reap on the existing lifecycle even without focus, a new frame or a click.
  servicePanelTasks(p,clock.cx);
  assert.equal(fallback.runner,null);assert.equal(p.fallbackRequest,null);assert.equal(p.pullLoading,false);assert.ok(fallback.wakeup);
  if(oldCheck)assert.equal(oldCheck.retired,true);
  if(held)assert.equal(h.facts.gitReads(h.transport).transports.size,1);
  await clock.advance(Math.max(0,fallback.wakeup.due-clock.Date.now()));
  assert.equal(p.pulls.open[0].checks.label,'2/2',`${stage}: ${calls.length} read(s); running=${Boolean(fallback.runner)}; due=${fallback.jobs.get('owner/repo')?.due}`);
  held?.();await spin();assert.equal(p.pulls.open[0].checks.label,'2/2','Late settlement cannot replace newer check results');
  assert.equal(calls.length,stage==='before-body'?1:2);
});

test('regained verification replaces the account probe without clearing confirmed PR facts',async()=>{
  const clock=scheduler(),repo='example/guarded',good='example/confirmed';let held,identities=0,probes=0;
  let context={kind:'tasks',scope:'fixture-home',parent:'coordinator',machine:null,links:[repo,good].map(repository=>({
    url:`https://github.com/${repository}/pull/1`,terminal:`builder-${repository}`,task:`task-${repository}`,
  }))};
  const exec=async(_cmd,args)=>{
    const repository=args[2],query=JSON.parse(args[3]);
    if(query[1]==='user') {
      if(++identities===1)return await new Promise(resolve=>{held=resolve;});
      return {code:0,stdout:'current-account'};
    }
    if(repository===good)return {code:0,stdout:JSON.stringify({data:{repository:{pr1:{number:1,title:'Confirmed',state:'OPEN',isDraft:false,
      url:`https://github.com/${good}/pull/1`,commits:{nodes:[]}}}}})};
    assert.equal(repository,repo);probes++;return {code:1,stderr:'HTTP 401: Bad credentials',stdout:''};
  };
  const {AggregatePulls,gitReads}=await loadMod({mod:'custom-changes',host:{exec,spaces:()=>[],machines:()=>[]},globals:{Date:clock.Date},
    modules:{'location.js':{location:()=>({space:'coordinator'})},'plugins.js':{sidebarPanelEnabled:()=>true,pluginPullContext:()=>context,pluginEvent(){}}},
    entry:'export {AggregatePulls} from "./aggregate.js"; export {gitReads} from "./pulls.js";'});
  const aggregate=new AggregatePulls({shown:()=>true,view:()=> 'open'});
  aggregate.sync(clock.cx);await spin();
  const confirmed=aggregate.entries.get(`${good}#1`).pr;assert.ok(confirmed);
  const abandoned=aggregate.pending.get(`${repo}#1`).task;assert.equal(identities,1);assert.equal(probes,1);
  context={...context,stale:true};aggregate.sync(clock.cx);await spin();
  assert.equal(abandoned.is_done(),true);assert.equal(gitReads(exec).transports.size,1);
  assert.equal(aggregate.entries.get(`${good}#1`).pr,confirmed,'Pausing does not invalidate confirmed rows');
  context={...context,stale:false};aggregate.sync(clock.cx);await spin();
  assert.equal(probes,2);assert.equal(identities,2,'A new reader starts a fresh account probe while the old one is held');
  assert.match(aggregate.readNotice(repo,'open'),/current-account.*sign in/);
  held({code:0,stdout:'obsolete-account'});await spin();
  assert.match(aggregate.readNotice(repo,'open'),/current-account/,'Late account replies cannot replace current diagnostics');
  aggregate.stop();
});
