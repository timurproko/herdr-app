import assert from 'node:assert/strict';
import {rowHarness,find,t,words} from './support/git-row.mjs';
import {RepositoryDisclosure} from '../src/shared/group-disclosure.js';

const raw=(number,repo='owner/repo',state='OPEN')=>({number,title:`PR ${number}`,url:`https://github.com/${repo}/pull/${number}`,state,isDraft:false,
  author:{login:'author'},createdAt:'2026-01-01T00:00:00Z',closedAt:state==='OPEN'?null:new Date().toISOString(),
  headRefName:`branch-${number}`,headRefOid:`sha-${number}`,body:'- [ ] task',labels:{nodes:[{name:'🤖 Build',color:'123456'}]},
  commits:{nodes:[{commit:{statusCheckRollup:{state:'PENDING',contexts:{nodes:[{name:'CI',status:'IN_PROGRESS'}],pageInfo:{hasNextPage:false}}}}}]}});
async function fixture({store=new Map(),collapsed=false,coordinator=true,queryFaithful=false,pageCounts=true,paginate=false,branchResult={code:0,stdout:'main'},host={},admit=read=>read()}={}) {
  let now=Date.now(),shown=true,enabled=true,generation=0,hold,failure;
  const storage={getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
  const folds=new RepositoryDisclosure(storage);if(collapsed)folds.toggleAll();
  const data=new Map([[1,raw(1)],[101,raw(101,'other/repo')]]),calls=[],jobs=[],timers=[],tasks=[];
  const context={scope:'progress',parent:'coordinator',machine:null,links:[]};
  const links=()=>context.links=[...data.values()].map(pr=>({url:pr.url,terminal:`t${pr.number}`}));links();
  let webhook;
  const h=await rowHarness({globals:{localStorage:storage,Date:class extends Date{static now(){return now;}}},
    host:{shared:()=>generation,setShared(){},spaces:()=>[],machines:()=>[],exec:async(command,args,options)=>admit(async()=>{
      if(command==='git')return args[0]==='rev-parse'?{code:0,stdout:'/repo'}:branchResult;
      const repo=options.env?.GH_REPO??'owner/repo',query=args.find(a=>a.startsWith('query='))??'';
      calls.push({repo,query,args});
      if(hold?.when({repo,query,args})){const gate=hold;hold=null;await new Promise(resolve=>gate.release=resolve);}
      if(failure){const failed=typeof failure==='function'?failure({repo,query,args}):failure;if(failed)return failed;}
      if(args[0]==='repo')return {code:0,stdout:JSON.stringify({nameWithOwner:repo})};
      const values=[...data.values()].filter(pr=>pr.url.includes(`/${repo}/`));
      const repository={open:{totalCount:values.filter(pr=>pr.state==='OPEN').length},closed:{totalCount:values.filter(pr=>pr.state!=='OPEN').length}};
      if(query.includes('pullRequests(first:')){const rows=values.filter(pr=>(pr.state==='OPEN')===query.includes('states:[OPEN]')),after=paginate?Number(args.find(a=>a.startsWith('after='))?.slice(6)??0):0;
        repository.pullRequests={nodes:paginate?rows.slice(after,after+10):rows,totalCount:rows.length,pageInfo:{hasNextPage:paginate&&after+10<rows.length,endCursor:paginate?String(Math.min(after+10,rows.length)):null}};
      }
      else for(const [,n]of query.matchAll(/pr(\d+):pullRequest/g))repository[`pr${n}`]=data.get(Number(n));
      const response=JSON.parse(JSON.stringify(repository));
      if(!pageCounts && response.pullRequests){delete response.open;delete response.closed;}
      if(queryFaithful && !query.includes('contexts(')) {
        const rows=response.pullRequests?.nodes??Object.entries(response).filter(([key])=>/^pr\d+$/.test(key)).map(([,value])=>value);
        for(const row of rows)for(const node of row?.commits?.nodes??[])if(node.commit?.statusCheckRollup)delete node.commit.statusCheckRollup.contexts;
      }
      return {code:0,stdout:JSON.stringify({data:{repository:response}})};
    },[command,args],options),...host},modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','coordinator-pages.js':'src/plugins/git/mod/coordinator-pages.js',
      'plugins.js':{sidebarPanelEnabled:()=>enabled,pluginPullContext:()=>coordinator?context:null,pluginEvent(){}},
      'webhooks.js':{GitWebhooks:class {sync(_cx,options){webhook=options;}stop(){}retryNow(){}}}}});
  const {panel:p}=h;p.headerHovered=true;p.aggregate=null;p.context=null;p.foldedRepositories=folds;p.shown=()=>shown&&enabled;
  h.place.space='coordinator';h.place.app='codex';
  p.agentLinks={refresh(){},related(){return null;},cachedRepository(){return null;},pullNumber(){return null;}};
  p.notices={sync(){return null;},stop(){},retryNow(){},presentation(){return null;}};p.enrollmentPicker={render(){},stop(){}};p.syncMotionPreference=()=>{};
  const cx={notify(){},stop_propagation(){},focus_handle:()=>({focus(){}}),spawn(fn){
    const task={done:false,is_done(){return this.done;},cancel(){this.done=true;}};tasks.push(task);
    const job=Promise.resolve().then(()=>fn(cx)).finally(()=>task.done=true);jobs.push(job);return task;
  },timer:{after(ms,fn){const timer={at:now+ms,fn,cancel(){this.cancelled=true;}};timers.push(timer);return timer;},every(){}}};
  const drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
  const render=()=>h.render(()=>p.renderPanel(cx));
  const advance=async (ms,{settle=true}={})=>{now+=ms;const due=timers.filter(timer=>!timer.cancelled&&timer.at<=now);for(const timer of due){timer.cancelled=true;timer.fn(cx);}if(settle)await drain();};
  const fold=repo=>{folds.toggle(repo);p.invalidateDisclosure(cx);};
  return {...h,p,cx,data,calls,folds,tasks,timers,context,links,render,renderTree:h.render,drain,advance,fold,hold:when=>hold={when},event:repo=>webhook.onChange({repository:repo},cx),setFailure:value=>failure=value,setGeneration:value=>generation=value,setShown:value=>shown=value,setEnabled:value=>enabled=value,setCoordinator:value=>coordinator=value};
}

// Exercise the actual shown coordinator lifecycle, not only aggregate.pump.
for(const trigger of ['event','manual','timer']) {
  const f=await fixture(),{p,cx,data,calls}=f;f.render();await f.drain();f.render();await f.drain();
  f.fold('other/repo');f.render();await f.drain();calls.length=0;
  data.set(1,{...raw(1),body:'- [x] task',labels:{nodes:[{name:'🤖 Review',color:'123456'}]},
    commits:{nodes:[{commit:{statusCheckRollup:{state:'SUCCESS',contexts:{nodes:[{name:'CI',status:'COMPLETED',conclusion:'SUCCESS'}]}}}}]}});
  if(trigger==='event')f.event('owner/repo');
  else if(trigger==='manual')p.aggregate.refresh(cx);
  else await f.advance(45000);
  await f.drain();f.render();await f.drain();
  const row=p.aggregate.presentationRows('open').find(pr=>pr.number===1);
  assert.equal(row.checks.label,'1/1',`${trigger}: expanded checks update beside a folded repository`);
  if(trigger!=='timer')assert.equal(row.tasks.done,1);
  assert.ok(calls.length>0);assert.ok(calls.every(call=>call.repo==='owner/repo'),'Folded sibling starts no refresh');
  data.set(2,raw(2));data.set(1,raw(1,'owner/repo','MERGED'));f.links();f.render();f.event('owner/repo');await f.drain();
  assert.deepEqual(Array.from(p.aggregate.presentationRows('open'),pr=>pr.number),[2,101]);
  assert.equal(p.aggregate.presentationRows('closed')[0].number,1);
  calls.length=0;f.fold('other/repo');await f.drain();assert.ok(calls.some(call=>call.repo==='other/repo'),'Unfold refreshes promptly');
}
console.log('PASS shown mixed-fold coordinator timer/event/manual progress and new/merged membership');

// A confirmed global setup result survives the very first ordinary-folder paint.
{
  const f=await fixture(),{p}=f;
  p.notices.setup=false;p.notices.sync=()=>p.notices.setup?null:'setup';
  const setup=()=>words(f.render()).join(' ').includes('Set up Git in');
  assert.ok(setup());
  p.notices.setup=true;
  assert.equal(setup(),false);
  f.setCoordinator(false);f.place.space='worker';
  assert.equal(setup(),false,'Setup does not flash on first worker paint');
  await f.drain();
}

// A folded group's dispatched read may finish later; it must no longer gate
// coherent publication or safety admission for the expanded sibling.
{
  const f=await fixture(),{p,data}=f;f.render();await f.drain();f.render();await f.drain();
  const gate=f.hold(call=>call.repo==='other/repo');f.event('other/repo');
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  f.fold('other/repo');
  data.set(1,{...raw(1),body:'- [x] task'});f.event('owner/repo');
  for(let i=0;i<200;i++)await Promise.resolve();
  assert.equal(p.aggregate.entries.get('owner/repo#1').pr.tasks.done,1,'Expanded read completed independently');
  assert.equal(p.aggregate.presentationRows('open').find(pr=>pr.number===1).tasks.done,1,'A folded flight cannot hold expanded publication');
  assert.equal(p.aggregate.busy,false,'Only still-admitted work holds panel busy');
  gate.release();await f.drain();
  assert.equal(p.aggregate.presentationRows('open').find(pr=>pr.number===101).tasks.done,0,'Folded late response cannot replace its snapshot');
}
console.log('PASS collapsing an in-flight repository retires its publication/safety gate without cancelling expanded work');

{
  const f=await fixture(),{p,cx,data}=f;f.render();await f.drain();f.render();await f.drain();
  const gate=f.hold(call=>call.repo==='other/repo');
  const pending=p.readPendingChecks({name:'other/repo',rows:p.aggregate.presentationRows('open').filter(pr=>pr.repo==='other/repo')},cx,()=>true);
  for(let i=0;i<100&&!gate.release;i++)await Promise.resolve();assert.ok(gate.release);
  f.fold('other/repo');data.set(1,{...raw(1),body:'- [x] task'});f.event('owner/repo');
  for(let i=0;i<200;i++)await Promise.resolve();
  assert.equal(p.aggregate.presentationRows('open').find(pr=>pr.number===1).tasks.done,1,'Folded safety lease also cannot hold expanded progress');
  assert.equal(p.aggregate.busy,false);gate.release();await pending;await f.drain();
}
console.log('PASS folding a dispatched safety read releases only its logical busy lease');

{
  const f=await fixture(),{p,cx}=f;f.render();await f.drain();f.render();await f.drain();
  const gate=f.hold(call=>call.repo==='other/repo');let wakes=0;
  cx.notify=()=>{wakes++;};
  p.aggregate.refresh(cx);
  for(let i=0;i<200;i++)await Promise.resolve();
  assert.ok(gate.release&&p.aggregate.busy);
  assert.equal(wakes,1,'One busy paint; an unchanged prefix cannot repaint the retained list');
  gate.release();await f.drain();
  assert.equal(wakes,2,'One settled paint restores idle feedback');
  assert.equal(p.aggregate.presentationRows('open').length,2);
}

// A changed visible notice must still get a paint before an unrelated
// sibling settles, even though unchanged warm-list prefixes are quiet.
{
  const f=await fixture(),{p,cx}=f;f.render();await f.drain();f.render();await f.drain();
  f.setFailure(call=>call.repo==='owner/repo'?{code:1,stdout:'',stderr:'Could not resolve to a Repository with the name fixture/repo'}:null);
  f.event('owner/repo');await f.drain();
  let notice=p.aggregate.readNotice('owner/repo','open'),wakes=0;assert.ok(notice);
  cx.notify=()=>{notice=p.aggregate.readNotice('owner/repo','open');wakes++;};
  f.setFailure(null);
  const held=f.hold(call=>call.repo==='other/repo');p.aggregate.refresh(cx);
  for(let i=0;i<200;i++)await Promise.resolve();
  assert.ok(held.release&&p.aggregate.busy);
  assert.equal(notice,null,'Recovery repaints the cleared footer while the sibling is still held');
  assert.equal(wakes,2,'Only one busy paint and one notice-clear paint');
  held.release();await f.drain();
}

// Native app invalidations can redraw Git despite unchanged panel inputs.
// Safety, enrollment and the visible tree need only one view projection.
{
  const f=await fixture(),{p,cx}=f;
  f.render();await f.drain();f.render();await f.drain();
  const configuration={scope:'fixture'},checks=p.taskSections.bind(p),options=p.notices;
  let configs=0,projections=0;
  options.configuration=()=>{configs++;return configuration;};
  options.sync=(_cx,input)=>{assert.equal(input.configuration,configuration);};
  options.presentation=(_repositories,config)=>{assert.equal(config,configuration);return null;};
  p.taskSections=(...args)=>{projections++;return checks(...args);};
  const render=()=>f.renderTree(()=>p.render(cx));
  render();await f.drain();
  render();await f.drain();
  const retained=p.selectedTaskWindow.items;
  configs=0;projections=0;
  const tree=render();
  assert.equal(configs,1,'One notice configuration for all repositories');
  assert.equal(projections,1,'Safety uses the real visible mounted-slot projection');
  assert.equal(p.selectedTaskWindow.items,retained,'Unchanged inputs reuse pure slots and geometry, not an element tree');
  assert.ok(find(tree,'task-repo-header-other/repo'));
  f.fold('other/repo');render();
  assert.notEqual(p.selectedTaskWindow.items,retained,'Actual disclosure invalidates slots on the next render');
  assert.ok(p.selectedTaskWindow.items.find(item=>item.repo==='other/repo').folded);
}
console.log('PASS unchanged render shares the notice and mounted view projections; fold changes rebuild the slots');

export {fixture,raw};
