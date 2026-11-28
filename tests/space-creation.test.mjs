import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
async function harness({machine=null,platform='windows',empty=false,omitStart=false,closeFail=false,changeShell=false,splitShell=false,navigate=false,throwStart=false}={}) {
 let clock=1000,seq=0;
 const values=new Map(),jobs=[],calls=[],notices=[],execs=[],pending=[];
 const origin={id:'origin',machine:null,active:true,folder:'C:/origin',tabs:[{id:'work',active:true,name:'Work'}]};
 const other={id:'other',machine:null,active:false,tabs:[{id:'other-tab',active:true,name:'Other'}]};
 let world=empty?[]:[origin,other],members=empty?[]:[{tab:'work',pane:'work-pane',terminal:'work-terminal',program:{agent:true}}];
 const ready=new Map([[null,'ready'],['pc2','ready']]);
 const clone=v=>JSON.parse(JSON.stringify(v));
 function flush(){for(const[name,a]of pending.splice(0)){
  if(name==='space.new'){
   const id=(a.machine?a.machine+'/':'')+'new-'+(++seq),tab=id+'-shell';
   if(!world.some(s=>s.active))world.forEach(s=>s.active=false);
   world.push({id,machine:a.machine||null,active:!world.some(s=>s.active),folder:a.folder??'/home/test',tabs:[{id:tab,name:a.tab,active:true}]});
   members.push({tab,pane:tab+'-pane',terminal:tab+'-terminal',program:{shell:true,agent:false},app:null});
  }else if(name==='tab.new'){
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
  else if(name==='space.select')world.forEach(s=>s.active=s.id===a.id);
  else if(name==='tab.move'||name==='tab.settle')assert.fail('Lifecycle must not edit a space during preparation');
  else assert.fail('Unexpected command '+name);
 }}
 const host={checking:()=>false,spaces:()=>world,panes:()=>members,machines:()=>[...ready].map(([name,layout])=>({name,layout})),window:()=>({platform}),
 shared:key=>key==='custom.spaces.preferences'?{version:1,closeOnLastTab:true}:null,setShared(){assert.fail('No durable creation jobs');},focused:()=>null,
 notify:n=>notices.push(n),exec:async(command,args,options)=>{execs.push({command,args,options});return {code:command==='cmd.exe'&&platform!=='windows'?127:0,stdout:'custom-start-shell'};},
 run:(name,args)=>{calls.push([name,clone(args)]);if(throwStart&&name==='tab.new')throw Error('fixture: refused Start');pending.push([name,clone(args)]);}};
 const memory={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 const context=vm.createContext({sessionStorage:memory,Date:class extends Date{static now(){return clock;}},Math,window:{refresh(){}}}),cache=new Map();
 const mocks={'./host.js':host,'./directory.js':{spaceDirectory:s=>({cwd:s.folder}),rememberSpaceDirectory(){}}};
 async function load(name){if(cache.has(name))return cache.get(name);const exports=mocks[name];
  const file=name==='creation'?'src/features/tabs/space-creation.js':'src/shared/'+name.slice(2);
  const m=exports?new vm.SyntheticModule(Object.keys(exports),function(){for(const[k,v]of Object.entries(exports))this.setExport(k,v);},{context}):new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context});
  cache.set(name,m);await m.link(load);return m;}
 const action=await load('./space-actions.js');await action.evaluate();const service=await load('creation');await service.evaluate();const lifecycle=await load('./space-lifecycle.js');await lifecycle.evaluate();
 const cx={notify(){},spawn:fn=>jobs.push(()=>fn(cx)),sleep:async ms=>{clock+=ms;flush();lifecycle.namespace.reconcileSpaceStarts();}};
 const request=folder=>action.namespace.requestSpaceStart({machine, ...(folder?{folder}:{})});
 const start=()=>service.namespace.startSpaceCreations({},cx);
 const drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0).map(fn=>fn()));flush();};
 return {request,start,drain,calls,notices,execs,world:()=>world,members:()=>members,ready,action:action.namespace,values,memory};
}
for(const machine of [null,'pc2'])for(const platform of ['windows','linux'])for(const empty of [false,true]){
 const h=await harness({machine,platform,empty});assert.equal(h.request('D:/chosen folder'),true);assert.equal(h.request('D:/chosen folder'),false,'Double click single-flight');h.start();h.start();await h.drain();
 const create=h.calls.filter(([n])=>n==='space.new');assert.equal(create.length,1,'Mounted copies claim one request');const args=create[0][1];
 assert.equal(args.machine,machine??'');assert.equal(args.folder,'D:/chosen folder');assert.equal(args.focus,false);assert.equal(args.task,undefined);
 assert.deepEqual(args.argv,platform==='windows'?['cmd.exe','/d','/q']:['/bin/sh','-c','unset ENV BASH_ENV; exec /bin/sh -i']);
 const space=h.world().find(s=>s.id.includes('new-'));assert.ok(space.active);assert.equal(space.tabs.length,1);assert.equal(h.members().find(p=>p.tab===space.tabs[0].id).mod,'custom-space-start');
 assert.equal(h.calls.filter(([n])=>n==='tab.close').length,1);assert.equal(h.notices.length,0);assert.equal(h.action.spaceCreations()[0].phase,'done');
 assert.equal(h.calls.find(([n])=>n==='tab.new')[1].props.spaceId,space.id);
 h.start();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Completed jobs never replay');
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
 const h=await harness();h.request();h.action.saveSpaceCreations(h.action.spaceCreations().map(j=>({...j,phase:'starting'})));h.start();await h.drain();assert.equal(h.calls.length,0,'Interrupted started request is never replayed');
 h.memory.setItem=()=>{throw Error('storage');};assert.equal(h.request('/new'),false);assert.equal(h.calls.length,0);
}
console.log('PASS: local/remote Windows/POSIX Start swap, fixed shells, delayed host snapshots, lifecycle exclusion, exact targets, single claim, safe failures and no replay');
