import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {nativeSpaceLaunch} from './fixtures/space-creation/native-launch.mjs';
async function harness({machine=null,platform='windows',profile='normal',empty=false,omitStart=false,closeFail=false,changeShell=false,splitShell=false,navigate=false,throwStart=false,noSpace=false,eager=false,unmounted=false,bystander=false,slow=0,answer=0,expire=null,disconnect=false,hang=null,rerender=false,gateHang=false,stall=null}={}) {
 let clock=1000,seq=0;
 const values=new Map(),sharedValues=new Map([['custom.spaces.preferences',{version:1,closeOnLastTab:false}]]),jobs=[],calls=[],notices=[],execs=[],pending=[],nativeLaunches=[];
 const origin={id:'origin',machine:null,active:true,folder:'C:/origin',tabs:[{id:'work',active:true,name:'Work'}]};
 const other={id:'other',machine:null,active:false,tabs:[{id:'other-tab',active:true,name:'Other'}]};
 let world=empty?[]:[origin,other],members=empty?[]:[{tab:'work',pane:'work-pane',terminal:'work-terminal',program:{agent:true}}];
 const ready=new Map([[null,'ready'],['pc2','ready']]);
 const clone=v=>JSON.parse(JSON.stringify(v));
 // An interrupted request no longer protects its space from the ordinary lifecycle.
 const interrupted=disconnect||Boolean(hang);
 // Timers of the Tabs copy; a reload drops them.
 const timers=[];let resume=null,rendering=false;
 const tick=()=>{for(const t of timers.splice(0)){if(t.dead)continue;if(t.at<=clock)t.fn();else timers.push(t);}};
 function flush(){for(const[name,a]of pending.splice(0)){
  if(name==='space.new'){
   if(slow&&clock<1000+slow){pending.push([name,a]);continue;}
   // Someone opens and selects a space of their own before the requested one appears.
   if(bystander)world.push({id:'bystander',machine:a.machine||null,active:true,tabs:[{id:'bystander-tab',name:'Mine',active:true}]});
   if(noSpace)continue;
   const id=(a.machine?a.machine+'/':'')+'new-'+(++seq),tab=id+'-shell';
   if(!world.some(s=>s.active))world.forEach(s=>s.active=false);
   world.push({id,machine:a.machine||null,active:!world.some(s=>s.active),folder:a.folder??'/home/test',tabs:[{id:tab,name:a.tab,active:true}]});
   // Native space.new wraps even fixed argv in the user's startup shell.
   if(!a.argv){members.push({tab,pane:tab+'-pane',terminal:tab+'-terminal',program:{shell:true}});continue;}
   const launch=nativeSpaceLaunch(a.argv,{platform,remote:Boolean(a.machine),profile});nativeLaunches.push(launch);
   members.push({tab,pane:tab+'-pane',terminal:tab+'-terminal',...launch.terminal});
  }else if(name==='tab.new'){
   if(disconnect)ready.set(machine,'unavailable');
   if(omitStart)continue;
   const s=world.find(s=>s.id===a.space);if(!s)continue;const tab=s.id+'-start';s.tabs.push({id:tab,name:'Start',active:false});members.push({tab,pane:tab+'-pane',mod:a.mod,terminal:null});
   if(changeShell)members.find(p=>p.tab===s.tabs[0].id).program={shell:false,agent:true};
   if(splitShell)members.push({tab:s.tabs[0].id,pane:'extra',terminal:'other-process',program:{agent:true}});
   if(navigate){world.forEach(s=>s.active=s===other);}
  }else if(name==='tab.close'){
   const s=world.find(s=>s.tabs.some(t=>t.id===a.id));assert.ok(s);
   assert.equal(a.confirmed,true);assert.equal(s.tabs.length,2,'Never close the only tab');
   assert.ok(s.tabs.some(t=>members.some(p=>p.tab===t.id&&p.mod==='custom-space-start')),'Start must be acknowledged before close');
   if(closeFail)continue;
   s.tabs=s.tabs.filter(t=>t.id!==a.id);s.tabs[0].active=true;members=members.filter(p=>p.tab!==a.id);
  }else if(name==='tab.rename')world.flatMap(s=>s.tabs).find(t=>t.id===a.id).name=a.name;
  else if(name==='tab.select'&&(eager||interrupted))world.forEach(s=>{if(s.tabs.some(t=>t.id===a.id))s.tabs.forEach(t=>t.active=t.id===a.id);});
  else if(name==='space.select')world.forEach(s=>s.active=s.id===a.id);
  else if(name==='tab.move'||name==='tab.settle'){if(!a.id.startsWith('bystander')&&!interrupted)assert.fail('Lifecycle must not edit a space during preparation');}
  else assert.fail('Unexpected command '+name);
 }}
 const host={checking:()=>false,spaces:()=>world,panes:()=>members,machines:()=>[...ready].map(([name,layout])=>({name,layout})),window:()=>({platform}),
 readTextFile:async()=>'fixture worker',appHome:()=>'C:/app',
 shared:key=>sharedValues.get(key),setShared:(key,value)=>{assert.ok(!rendering,'No shared write during render');sharedValues.set(key,clone(value));},focused:()=>null,
 notify:n=>{assert.ok(!rendering,'No notice during render');notices.push(n);},exec:async(command,args,options)=>{execs.push({command,args,options});
  if(command==='node'){const request=JSON.parse(args.at(-1)),space=world.find(s=>s.id===(options.on?options.on+'/':'')+request.space);
   space.tabs.push({id:(options.on?options.on+'/':'')+'coordinator',name:'Coordinator',active:false});
   return {code:0,stdout:JSON.stringify({ok:true,space:request.space,tab:'coordinator'})};}
  return {code:command==='cmd.exe'&&platform!=='windows'?127:0,stdout:'custom-start-shell'};},
 run:(name,args)=>{if(name.startsWith('custom-tabs.')){service.namespace.routeSpaceCreation(name.slice('custom-tabs.'.length),cx);return;}calls.push([name,clone(args)]);if(throwStart&&name==='tab.new')throw Error('fixture: refused Start');pending.push([name,clone(args)]);}};
 const memory={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const context=vm.createContext({sessionStorage:memory,Date:class extends Date{static now(){return clock;}},Math,window:{refresh(){}}}),cache=new Map();
 const managed={home:'D:\\Crew',revision:'a'.repeat(64),choiceToken:'b'.repeat(64)},gates=[];
 const mocks={'./plugins.js':{pluginGateReady:()=>true,pluginTransform:async(_n,argv)=>argv,pluginGate:async(_n,context)=>{gates.push(context);
  if(gateHang)return new Promise(()=>{});
  if(answer){clock+=answer;assert.ok(context.isCurrent(),'The job outlives the space wait and the choice dialog');}
  return {ok:true,plugin:'crew',value:{cwd:managed.home,managed,env:{PATH:'C:/crew'}}};}},
  './settings-dialog.js':{openSettings(){assert.fail('Unexpected repair');}},'./host.js':host,'./directory.js':{spaceDirectory:s=>({cwd:s.folder}),rememberSpaceDirectory(){}}};
 async function load(name){if(cache.has(name))return cache.get(name);const exports=mocks[name];
  const file=name==='creation'?'src/features/tabs/space-creation.js':name==='launches'?'src/features/tabs/profile-launches.js':'src/shared/'+name.slice(2);
  const m=exports?new vm.SyntheticModule(Object.keys(exports),function(){for(const[k,v]of Object.entries(exports))this.setExport(k,v);},{context}):new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context});
  cache.set(name,m);await m.link(load);return m;}
 const action=await load('./space-actions.js');await action.evaluate();let service=await load('creation');await service.evaluate();const lifecycle=await load('./space-lifecycle.js');await lifecycle.evaluate();
 // eager: a job that waits for another one (Coordinator waiting for its space) needs both running.
 const cx={notify(){},spawn:fn=>{if(!eager)return jobs.push(()=>fn(cx));const run=Promise.resolve().then(()=>fn(cx));jobs.push(()=>run);},timer:{after:(ms,fn)=>{const t={at:clock+ms,fn};timers.push(t);return{cancel:()=>{t.dead=true;}};}},sleep:async ms=>{clock+=ms;flush();tick();
  // A suspended computer or a stalled UI: this wait resumes only when the test says so.
  if(stall&&!resume&&stall(world,calls))return new Promise(done=>{resume=done;});
  // A reload drops the running copy: its wait never resumes, and no catch runs.
  if(hang?.(world,calls))return new Promise(()=>{});
  // The Coordinator job or the Start page request runs out while the space is still missing.
  if(expire&&clock>=4000){const what=expire;expire=null;
   if(what==='launch')sharedValues.set('custom.profile-launches',sharedValues.get('custom.profile-launches').map(j=>({...j,expiresAt:clock})));
   else{const key='custom.spaces.creation-progress',state=sharedValues.get(key);sharedValues.set(key,{...state,requests:state.requests.map(j=>({...j,until:clock}))});}}
  lifecycle.namespace.reconcileSpaceStarts();
  if(rerender)cache.get('launches').namespace.startProfileLaunches({},cx);}};
 // Accept ON intent, then switch OFF while the queued adapter is in flight.
 // This also isolates ordinary retention of unrelated fixture spaces from the
 // swap assertions: the captured request must still finish safely at Start.
 const request=folder=>{const accepted=action.namespace.requestSpaceStart({machine, ...(folder?{folder}:{})});sharedValues.set('custom.spaces.preferences',{version:1,closeOnLastTab:true});return accepted;};
 const start=()=>service.namespace.startSpaceCreations({},cx);
 if(!unmounted)start();
 // Start the queued request, let it run until it hangs, then mount a fresh copy.
 const abandon=async()=>{jobs.splice(0).forEach(fn=>fn());await new Promise(setImmediate);jobs.length=0;timers.length=0;};
 const reload=async()=>{hang=null;values.clear();cache.delete('creation');cache.delete('launches');service=await load('creation');await service.evaluate();};
 const drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0).map(fn=>fn()));flush();};
 // The tab bar's runner with the job the + menu queues when no space is open.
 const mount=async()=>{const launches=await load('launches');if(launches.status!=='evaluated')await launches.evaluate();return launches;};
 const launch=async()=>{
  const launches=await mount();
  sharedValues.set('custom.profile-launches',[{token:'coordinator',phase:'queued',expiresAt:clock+60000,machine,space:null,originTab:null,shell:[],kind:'coordinator',name:'Coordinator',newSpace:true}]);
  launches.namespace.startProfileLaunches({},cx);
 };
 const job=()=>sharedValues.get('custom.profile-launches')[0];
 const coordinator=async()=>{await launch();await drain();await drain();return job();};
 const render=async()=>{const launches=await mount();rendering=true;try{launches.namespace.startProfileLaunches({},{...cx,spawn:fn=>jobs.push(()=>Promise.resolve().then(()=>fn(cx)))});}finally{rendering=false;}await drain();};
 // Start a job, let it stall, and render from a second copy before it resumes.
 const stalled=async()=>{await launch();await new Promise(setImmediate);const own=jobs.splice(0);assert.ok(resume);return {resume:async()=>{resume();jobs.push(...own);await drain();}};};
 const dropTimers=()=>{timers.length=0;};
 return {request,start,abandon,reload,elapse:ms=>{clock+=ms;},drain,coordinator,launch,job,render,stalled,dropTimers,now:()=>clock,gates,calls,notices,execs,nativeLaunches,world:()=>world,members:()=>members,ready,action:action.namespace,values,memory,
  setStart:on=>sharedValues.set('custom.spaces.preferences',{version:1,closeOnLastTab:!on}),
  advance:async()=>{clock+=50000;start();await drain();}};
}
for(const machine of [null,'pc2'])for(const platform of ['windows','linux','macos'])for(const empty of [false,true]){
 const h=await harness({machine,platform,empty});assert.equal(h.request('D:/chosen folder'),true);// Restore ON for the duplicate click: OFF intentionally opens a native terminal.
 h.setStart(true);assert.equal(h.request('D:/chosen folder'),false,'Double click single-flight');assert.match(h.notices.pop().body,/already being opened/);h.start();h.start();await h.drain();
 const create=h.calls.filter(([n])=>n==='space.new');assert.equal(create.length,1,'Mounted copies claim one request');const args=create[0][1];
 assert.equal(args.machine,machine??'');assert.equal(args.folder,'D:/chosen folder');assert.equal(args.focus,false);assert.equal(args.task,undefined);
 assert.deepEqual(args.argv,platform==='windows'?['cmd.exe','/d','/q']:['/bin/sh','-c','unset ENV BASH_ENV; exec /bin/sh -i']);
 assert.equal(h.nativeLaunches.length,1);const native=h.nativeLaunches[0];
 assert.notDeepEqual(native.profileArgv,args.argv,'Fixed inner argv is not the native terminal launch');
 assert.equal(native.events[0].kind,'profile');assert.equal(native.events[0].sentinel,'user shell profile executed');
 assert.deepEqual(native.events[1],{kind:'inner',argv:args.argv},'The user profile runs before the inner command');
 if(platform==='windows'){
  assert.equal(native.profileArgv.includes('-NoProfile'),false);assert.ok(native.profileArgv.includes('-Command'));
  assert.equal(native.profileArgv.at(-1),"& 'cmd.exe' '/d' '/q'");
 }else assert.equal(native.profileArgv[1],machine||platform==='macos'?'-lic':'-ic');
 if(machine)assert.deepEqual(native.routingArgv.slice(4),args.argv,'Remote wrapper and Windows fallback preserve command at argv[4..]');
 const space=h.world().find(s=>s.id.includes('new-'));assert.ok(space.active);assert.equal(space.tabs.length,1);assert.equal(h.members().find(p=>p.tab===space.tabs[0].id).mod,'custom-space-start');
 assert.equal(h.calls.filter(([n])=>n==='tab.close').length,1);assert.equal(h.notices.length,0);assert.equal(h.action.spaceCreations()[0].phase,'done');
 assert.equal(h.calls.find(([n])=>n==='tab.new')[1].props.spaceId,space.id);
 h.start();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Completed jobs never replay');
}
// Native startup profiles can block before the inner command or exec an agent.
// A blocked profile can still report a shell: also withhold Start publication to
// exercise its acknowledgement timeout, not to claim every profile blocks mods.
for(const machine of [null,'pc2'])for(const platform of ['windows','linux','macos'])for(const profile of ['blocking','takeover'])for(const empty of [false,true]){
 const h=await harness({machine,platform,profile,empty,omitStart:profile==='blocking'});
 assert.equal(h.request(),true);h.start();h.start();await h.drain();
 const native=h.nativeLaunches[0];assert.equal(native.events[0].kind,'profile');assert.equal(native.events[0].effect,profile);
 assert.equal(native.innerStarted,false,'A blocking or exec-style profile prevents the fixed inner shell');
 assert.equal(native.events.some(e=>e.kind==='inner'),false);
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/not acknowledged/);
 assert.equal(h.action.spaceCreations()[0].phase,'failed');
 const space=h.world().find(s=>s.id.includes('new-'));assert.ok(space);assert.equal(space.tabs.length,1,'No closed or empty space');
 const terminal=h.members().find(p=>p.tab===space.tabs[0].id);assert.ok(terminal.terminal);
 assert.deepEqual({program:terminal.program,app:terminal.app,output:terminal.output},native.terminal,'Profile-blocked or profile-owned terminal is left as-is');
 assert.equal(h.calls.some(([name])=>['tab.close','pane.close','space.close','terminal.kill'].includes(name)),false,'No attempt to stop profile-started work');
 const before=JSON.stringify(h.calls);h.start();await h.drain();await h.advance();
 assert.equal(JSON.stringify(h.calls),before,'Neither later ticks nor lease expiry attempt creation/swap again');
 assert.equal(h.calls.filter(([name])=>name==='space.new').length,1);
}
for(const option of ['omitStart','closeFail','changeShell','splitShell','throwStart']){
 const h=await harness({[option]:true});h.request();h.start();await h.drain();
 const s=h.world().find(s=>s.id.includes('new-'));assert.ok(s.tabs.some(t=>h.members().some(p=>p.tab===t.id&&p.terminal)),'Failure retains bootstrap terminal');
 assert.ok(!s.tabs.some(t=>t.name.startsWith('__custom-start-')),'Fallback does not expose the internal marker');
 assert.equal(h.notices.length,1);if(option!=='closeFail')assert.equal(h.calls.some(([n])=>n==='tab.close'),false,'No destructive close without safe acknowledgement');
 h.start();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Failure never replays creation');
}
{
 const h=await harness({navigate:true});h.request();h.start();await h.drain();assert.equal(h.world().find(s=>s.active).id,'other','Preparation cannot steal later navigation');
}
{
 const h=await harness({machine:'pc2'});h.request();h.ready.set('pc2','unavailable');h.start();await h.drain();assert.equal(h.calls.length,0,'Disconnected captured machine never falls back local');
}
{
 const h=await harness();h.request();await h.drain();const before=h.calls.length;h.action.saveSpaceCreations(h.action.spaceCreations().map(j=>({...j,phase:'starting'})));h.start();await h.drain();assert.equal(h.calls.length,before,'Started request is never replayed');
 h.setStart(true);h.memory.setItem=()=>{throw Error('storage');};assert.equal(h.request('/new'),true,'Transport accepted; receiver reports storage failure');assert.equal(h.calls.length,before);assert.ok(h.notices.length);
}
// Coordinator chosen with no open space: the New space request runs, then the launch continues there.
for(const machine of [null,'pc2'])for(const startPage of [true,false]){
 const h=await harness({machine,empty:true,eager:true});h.setStart(startPage);
 const job=await h.coordinator(),[space,...others]=h.world();
 assert.equal(others.length,0);assert.deepEqual([job.phase,job.space,job.newSpace],['done',space.id,false]);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);assert.equal(h.notices.length,0);
 assert.equal(h.gates.length,1);assert.equal(h.gates[0].space,space.id);assert.equal(h.gates[0].machine,machine);
 assert.equal(space.tabs.some(t=>t.name==='Start'),startPage,'The Start page preference applies as for New space');
 assert.ok(!space.tabs.some(t=>t.name.startsWith('__custom-start-')),'The request tag never stays on a tab');
 assert.equal(h.execs.filter(e=>e.command==='node').length,1);
 assert.deepEqual(h.calls.at(-1),['tab.select',{id:(machine?machine+'/':'')+'coordinator'}]);
}
{ // A refused space request keeps its own notice and launches nothing.
 const h=await harness({empty:true,eager:true,unmounted:true});h.setStart(true);
 const job=await h.coordinator();
 assert.equal(job.phase,'failed');assert.equal(h.gates.length,0);assert.equal(h.calls.length,0);
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/not ready/);
}
// A failed or missing space, or someone else's space, never receives the Coordinator.
for(const options of [{omitStart:true},{noSpace:true,startPage:false},{noSpace:true,startPage:true},
  ...[true,false].flatMap(startPage=>[{bystander:true,noSpace:true,startPage},{bystander:true,startPage}])]){
 const h=await harness({empty:true,eager:true,...options});h.setStart(options.startPage??true);
 const job=await h.coordinator();
 assert.equal(job.phase,'failed');assert.equal(h.gates.length,0);assert.equal(h.execs.filter(e=>e.command==='node').length,0);
 assert.match(h.notices.at(-1).body,/Coordinator was not started/);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Nothing is retried');
 if(options.omitStart)assert.ok(h.world()[0].active,'The half-made space was selected, and still is not used');
}
{ // A space that takes 30s and a choice answered 35s later still launch once.
 const h=await harness({empty:true,eager:true,slow:30000,answer:35000});h.setStart(false);
 const job=await h.coordinator();
 assert.equal(job.phase,'done');assert.equal(h.gates.length,1);assert.equal(h.execs.filter(e=>e.command==='node').length,1);assert.equal(h.notices.length,0);
}
// A space that appears after its request gave up loses the request tag, and gets no Coordinator.
const tagged=h=>h.world().flatMap(s=>s.tabs).filter(t=>t.name.startsWith('__custom-start-'));
async function lateSpace(h){
 assert.equal(h.world().length,0,'The space is still missing when the request ends');
 await h.advance();await h.advance();assert.equal(tagged(h).length,1,'The late space arrives with the request tag');
 await h.render();await h.render();
 assert.equal(h.world().length,1);assert.equal(tagged(h).length,0,'The late space keeps no internal name');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,1);
 assert.equal(h.gates.length,0);assert.equal(h.execs.filter(e=>e.command==='node').length,0);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);
}
// New space: the Start page request waits 8s, or ends sooner when it expires.
for(const machine of [null,'pc2'])for(const expire of [null,'creation']){
 const h=await harness({machine,empty:true,eager:true,slow:40000,expire});
 const began=h.now();assert.equal(h.request(),true);h.setStart(true);h.start();await h.drain();
 assert.equal(h.action.spaceCreations()[0]?.phase??'failed','failed');
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,expire?/was interrupted/:/not acknowledged/);
 if(expire)assert.ok(h.now()-began<6000,'Expiry ended the wait');
 await lateSpace(h);assert.equal(h.notices.length,1);
}
// Coordinator, with the Start page on and off, and with the job expiring before the wait ends.
for(const machine of [null,'pc2'])for(const startPage of [true,false])for(const expire of [null,'launch']){
 const h=await harness({machine,empty:true,eager:true,slow:70000,expire});h.setStart(startPage);
 const began=h.now(),job=await h.coordinator();
 assert.equal(job.phase,'failed');assert.ok(h.notices.some(n=>/did not open/.test(n.body)));
 // With the Start page on, the creation request outlives the job and reports on its own.
 assert.equal(h.notices.length,startPage?2:1);
 if(expire&&!startPage)assert.ok(h.now()-began<6000,'Expiry ended the wait');
 const notices=h.notices.length;await lateSpace(h);assert.equal(h.notices.length,notices);
}
// A machine that is not ready keeps the tag: it is renamed once, when the machine is back.
async function reconnect(h,machine){
 h.ready.set(machine,'unavailable');await h.render();await h.render();
 assert.equal(tagged(h).length,1,'The tag stays while the machine is not ready');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,0);
 h.ready.set(machine,'ready');await h.render();await h.render();
 assert.equal(tagged(h).length,0,'The late space keeps no internal name');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,1,'Renamed once');
}
for(const machine of [null,'pc2']){
 // Disconnected during the swap: the space is known, but cannot be renamed yet.
 const h=await harness({machine,empty:true,disconnect:true});h.request();h.setStart(true);h.start();await h.drain();
 assert.equal(h.action.spaceCreations()[0].phase,'failed');
 await reconnect(h,machine);
 // Disconnected after the request gave up, before its space appeared.
 const late=await harness({machine,empty:true,eager:true,slow:40000});late.request();late.setStart(true);late.start();await late.drain();
 late.ready.set(machine,'unavailable');await late.advance();await late.advance();
 await reconnect(late,machine);
}
// A reload interrupts a sent request: before its space appears, or during the swap.
for(const machine of [null,'pc2'])for(const arrived of [false,true]){
 const h=await harness({machine,empty:true,...(arrived?{omitStart:true,hang:world=>world.length>0}:{slow:40000,hang:(_world,calls)=>calls.some(([n])=>n==='space.new')})});
 h.request();h.setStart(true);h.start();await h.abandon();
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);
 await h.reload();h.start();await h.render();
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,0,'A request that still holds its lease keeps its tag');
 assert.equal(h.notices.length,0);
 h.elapse(2100);h.start();await h.drain();
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/was interrupted/);
 if(!arrived){h.elapse(40000);await h.drain();}
 await h.render();await h.render();
 assert.equal(h.world().length,1);assert.equal(tagged(h).length,0,'An interrupted space keeps no internal name');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,1,'Renamed once');
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Nothing is replayed');
}
// A reload interrupts Coordinator after it sent space.new: before its space appears, or after.
for(const machine of [null,'pc2'])for(const startPage of [true,false])for(const arrived of [false,true])for(const gone of [5100,70000]){
 const h=await harness({machine,empty:true,eager:true,...(arrived?{omitStart:true,hang:world=>world.length>0}:{slow:100000,hang:(_world,calls)=>calls.some(([n])=>n==='space.new')})});
 h.setStart(startPage);await h.launch();await h.abandon();
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);
 await h.reload();h.start();await h.render();
 assert.equal(h.job().phase,'starting','A job that still holds its lease is left alone');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,0);assert.equal(h.notices.length,0);
 h.elapse(gone);await h.render();
 assert.equal(h.job().phase,'failed');assert.ok(h.job().expiresAt<=h.now()+1000,'The job is released');
 assert.match(h.notices.at(-1).body,/Coordinator was not started/);
 // With the Start page on, the creation request hands over its own tag, without a second notice.
 h.start();await h.drain();
 if(!arrived){h.elapse(100000);await h.drain();}
 await h.render();await h.render();
 assert.equal(h.world().length,1);assert.equal(tagged(h).length,0,'An interrupted space keeps no internal name');
 assert.equal(h.calls.filter(([n])=>n==='tab.rename').length,1,'Renamed once');
 assert.equal(h.notices.length,1,'Reported once');
 assert.equal(h.gates.length,0);assert.equal(h.execs.filter(e=>e.command==='node').length,0);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Nothing is replayed');
}
// A job that already reported its own failure does not silence the request it left pending.
for(const machine of [null,'pc2']){
 const h=await harness({machine,empty:true,eager:true,slow:100000,expire:'launch',hang:()=>h.job().phase==='failed'});h.setStart(true);
 await h.launch();await h.abandon();
 assert.equal(h.job().phase,'failed');assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/did not open/);
 await h.reload();h.elapse(2100);h.start();await h.drain();
 assert.equal(h.notices.length,2,'One notice for the reload');assert.match(h.notices[1].body,/Opening a space was interrupted/);
 h.elapse(100000);await h.drain();await h.render();await h.render();h.start();await h.drain();
 assert.equal(h.notices.length,2);assert.equal(h.world().length,1);assert.equal(tagged(h).length,0);
}
// The request can end before the lapsed job is released: it stays quiet, and the job reports once.
for(const machine of [null,'pc2']){
 const h=await harness({machine,empty:true,eager:true,slow:100000,hang:(_world,calls)=>calls.some(([n])=>n==='space.new')});h.setStart(true);
 await h.launch();await h.abandon();await h.reload();
 h.elapse(5100);h.start();await h.drain();
 assert.equal(h.job().phase,'starting');assert.equal(h.notices.length,0,'The waiting job reports it');
 await h.render();h.start();await h.drain();
 assert.equal(h.notices.length,1,'Reported once');assert.match(h.notices[0].body,/Coordinator was not started/);
}
// Other mounted tab bars leave a running job alone, however long its space takes.
for(const machine of [null,'pc2'])for(const startPage of [true,false]){
 const h=await harness({machine,empty:true,eager:true,rerender:true,slow:startPage?5000:30000});h.setStart(startPage);
 const job=await h.coordinator();
 assert.equal(job.phase,'done');assert.equal(h.notices.length,0);assert.equal(h.gates.length,1);assert.equal(tagged(h).length,0);
}
// A reload after the space is bound, during the Crew gate or its choice dialog, releases the job too.
for(const machine of [null,'pc2'])for(const startPage of [true,false]){
 const h=await harness({machine,empty:true,eager:true,gateHang:true});h.setStart(startPage);
 await h.launch();await h.abandon();
 assert.equal(h.gates.length,1);assert.equal(h.job().newSpace,false);
 await h.reload();h.start();await h.render();
 assert.equal(h.job().phase,'starting');assert.equal(h.notices.length,0);
 h.elapse(5100);await h.render();h.start();await h.drain();
 assert.equal(h.job().phase,'failed','A new Coordinator request is accepted again');assert.ok(h.job().expiresAt<=h.now()+1000);
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/Coordinator was not started/);
 assert.equal(h.execs.filter(e=>e.command==='node').length,0);assert.equal(tagged(h).length,0);
}
// A stall longer than the lease: a running job renews before the second copy gives up on it.
for(const machine of [null,'pc2']){
 const h=await harness({machine,empty:true,eager:true,stall:(_world,calls)=>calls.some(([n])=>n==='space.new')});h.setStart(false);
 const running=await h.stalled();h.elapse(20000);await h.render();
 assert.equal(h.job().phase,'starting','The running job is kept');await running.resume();
 assert.equal(h.job().phase,'done');assert.equal(h.notices.length,0);assert.equal(h.gates.length,1);assert.equal(tagged(h).length,0);
}
// If it is released all the same, the resumed loop stops quietly.
for(const machine of [null,'pc2']){
 const h=await harness({machine,empty:true,eager:true,slow:40000,stall:(_world,calls)=>calls.some(([n])=>n==='space.new')});h.setStart(false);
 const running=await h.stalled();h.dropTimers();h.elapse(20000);await h.render();
 assert.equal(h.job().phase,'failed');await running.resume();
 assert.equal(h.notices.length,1,'One notice');assert.match(h.notices[0].body,/Coordinator was not started/);
 h.elapse(40000);await h.drain();await h.render();await h.render();
 assert.equal(tagged(h).length,0);assert.equal(h.gates.length,0);assert.equal(h.execs.filter(e=>e.command==='node').length,0);
}
// Selecting another space while the new one opens ends the wait at once and releases the job.
for(const startPage of [true,false]){
 const h=await harness({empty:true,eager:true,bystander:true});h.setStart(startPage);
 const began=h.now(),job=await h.coordinator();
 assert.equal(job.phase,'failed');assert.ok(h.now()-began<5000,'No wait for the full limit');
 assert.ok(job.expiresAt<=h.now()+1000,'Coordinator is available again');
 assert.equal(h.notices.length,1);assert.equal(h.notices[0].body,'Another space was selected, so Coordinator was not started.');
 assert.equal(h.gates.length,0);assert.equal(h.execs.filter(e=>e.command==='node').length,0);
 assert.equal(h.world().find(s=>s.active).id,'bystander');
 assert.ok(!h.world().flatMap(s=>s.tabs).some(t=>t.name.startsWith('__custom-start-')));
}
console.log('PASS: local/remote Windows/Linux/macOS native argv wrapping, profile-before-inner sentinel, blocked/takeover timeout retention, acknowledged swap, exact targets and no replay');
