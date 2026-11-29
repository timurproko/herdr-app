// Independent mod policies: actual sidebar handlers, native command pump and Start adapter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
function element(){const n={attrs:{},kids:[]};let p;p=new Proxy(n,{get:(o,k)=>k in o?o[k]:k==='then'?undefined:k==='when'?(v,f)=>v?f(p):p:k==='child'?v=>{n.kids.push(v);return p;}:k==='children'?v=>{n.kids.push(...v);return p;}:(...v)=>{n.attrs[k]=v;return p;}});return p;}
const find=(n,id)=>Array.isArray(n)?n.map(v=>find(v,id)).find(Boolean):n?.attrs?.id?.[0]===id?n:n?.kids?.map(v=>find(v,id)).find(Boolean);
export async function fixture({machine=null,populated=false,topology=false,platform='windows',exec:execute,onRun,sendFailure=false}={}){
 let clock=1000,seq=0;const data=new Map(),calls=[],notices=[],tasks=[],commands=[],waiters=[],timers=[];
 const world=topology?['coordinator','herdr-app','xrbuild'].map((id,i)=>({id,machine:'pc2',active:i===0,folder:'/remote',tabs:[{id:id+'-tab',active:true}]})):populated?[{id:'origin',machine,active:true,folder:'/captured',tabs:[{id:'original-tab',active:true}]}]:[];
 let members=world.flatMap(s=>s.tabs.map(t=>({tab:t.id,pane:t.id+'-pane',terminal:t.id+'-terminal',program:{agent:true}})));
 const ready=new Map([[null,'ready'],['pc2','ready']]);
 const host={spaces:()=>world,panes:()=>members,machines:()=>[...ready].map(([name,layout])=>({name,layout})),checking:()=>false,window:()=>({platform}),
  shared:k=>data.get(k),setShared:(k,v)=>data.set(k,JSON.parse(JSON.stringify(v))),notify:n=>notices.push(n),
  nextCommand:()=>commands.length?Promise.resolve(commands.shift()):new Promise(resolve=>waiters.push(resolve)),
  exec:async(...args)=>execute?execute(...args):({code:args[0]==='cmd.exe'&&platform!=='windows'?127:0,stdout:'custom-start-shell'}),
  run:(name,a)=>{calls.push([name,a]);if(name.startsWith('custom-tabs.')){if(sendFailure)throw Error('fixture: dispatch refused');const c=name.slice('custom-tabs.'.length);waiters.length?waiters.shift()(c):commands.push(c);return;}
   if(name==='space.new'){const id='new-'+ ++seq,tab=id+'-shell';world.push({id,machine:a.machine||null,folder:a.folder,active:!world.some(s=>s.active),tabs:[{id:tab,name:a.tab,active:true}]});members.push({tab,pane:tab+'-pane',terminal:tab+'-terminal',program:{shell:true}});}
   else if(name==='tab.new'){const s=world.find(s=>s.id===a.space),tab=s.id+'-start';s.tabs.push({id:tab,name:'Start'});members.push({tab,pane:tab+'-pane',mod:a.mod});}
   else if(name==='tab.close'){const s=world.find(s=>s.tabs.some(t=>t.id===a.id));assert.ok(s.tabs.length>1,'Start is present before shell close');s.tabs=s.tabs.filter(t=>t.id!==a.id);members=members.filter(p=>p.tab!==a.id);}
   else if(name==='space.select')world.forEach(s=>s.active=s.id===a.id);
   else if(name==='tab.rename')world.flatMap(s=>s.tabs).find(t=>t.id===a.id).name=a.name;
   else assert.fail('Unexpected native command '+name);
   onRun?.(name,a,world);
  }};
 const defaults={...host,View:class{},div:element,svg:element,h_flex:element,v_flex:element,U:{row:28,control:28,insetControl:24},INLINE_RENAME:{actionGap:2},
  slot:e=>element().child(e),reorder:()=>({active:false,guard:f=>f,control:e=>e}),iconButton:(_t,p)=>element().id(p.id).on_click(p.onClick),sidebarSectionHeader:(_t,p)=>element().id(p.id).children(p.children??[]),sidebarDisclosure:element,spaceDirectory:s=>({cwd:s.folder})};
 const actual=new Set(['src/features/spaces/main.js','src/shared/space-actions.js','src/shared/space-creation-state.js','src/features/tabs/space-creation.js','src/features/tabs/rename-keys.js']);
 async function policy(){const storage=new Map(),context=vm.createContext({sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},Date:class extends Date{static now(){return clock;}},Math,window:{refresh(){}}}),cache=new Map();
  async function load(file){if(cache.has(file))return cache.get(file);const source=fs.readFileSync(file,'utf8'),m=new vm.SourceTextModule(source,{context});cache.set(file,m);
   const imports=new Map([...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].map(x=>[x[2],x[1].split(',').map(s=>s.trim().split(/\s+as\s+/)[0])]));
   await m.link(async name=>{let target=path.posix.normalize(path.posix.join(path.posix.dirname(file),name));if(['./space-actions.js','./space-creation-state.js'].includes(name))target='src/shared/'+name.slice(2);if(actual.has(target))return load(target);
    const keys=[...new Set([...(imports.get(name)??[]),...(name==='./host.js'?Object.keys(host):[])])],values=Object.fromEntries(keys.map(k=>[k,k in defaults?defaults[k]:()=>false]));return new vm.SyntheticModule(keys,function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context});});return m;}
  return {storage,async get(file){const m=await load(file);if(m.status!=='evaluated')await m.evaluate();return m.namespace;}};
 }
 const sidebar=await policy(),tabs=await policy();const cx={notify(){},spawn:f=>{const task={f,done:false};tasks.push(task);return task;},sleep:async ms=>{clock+=ms;},timer:{every:(ms,f)=>timers.push(f)}};
 const service=await tabs.get('src/features/tabs/space-creation.js'),owner={};
 const tick=()=>service.startSpaceCreations(owner,cx);tick();
 // Start the real existing command reader, not a competing test-only router.
 const keys=await tabs.get('src/features/tabs/rename-keys.js');keys.startRenameKeys(cx);
 const pump=tasks.shift();pump.f(cx); // parked at native nextCommand; deliberately not awaited
 const Spaces=(await sidebar.get('src/features/spaces/main.js')).default,s=new Spaces();Object.assign(s,{machines:[{name:'pc2',state:'connected'}],reconnecting:{},folded:new Set(),rebuilt:()=>false});
 const click=(entry='header',target=machine)=>{const compact=entry==='compact',rows=world.filter(w=>(w.machine??null)===target).map(w=>({w}));const tree=s.groupRows(target,rows,compact,{},()=>element(),()=>false,()=>element());const id=`machine-${entry==='header'?'add':'new'}-${target??'local'}`;assert.ok(find(tree,id),id);find(tree,id).attrs.on_click[0]();};
 const drain=async()=>{for(let i=0;i<30;i++){await Promise.resolve();while(tasks.length){const task=tasks.shift();await task.f(cx);task.done=true;}tick();}};
 const state=await sidebar.get('src/shared/space-creation-state.js');
 return {click,drain,tick,cx,service,owner,sidebar,tabs,state,calls,notices,data,world,ready,commands,newPolicy:policy,advance:ms=>{clock+=ms;},time:()=>clock};
}
for(const machine of [null,'pc2'])for(const populated of [false,true])for(const entry of populated?['header','compact']:['header','row','compact']){
 const h=await fixture({machine,populated});h.click(entry);await h.drain();
 assert.equal(h.calls.filter(([name])=>name==='space.new').length,1,`${machine??'local'} ${entry}: click reaches Tabs across policies`);
 const created=h.world.find(s=>s.id.startsWith('new-'));assert.equal(created.machine,machine);assert.equal(created.tabs.length,1);assert.equal(created.tabs[0].name,'Start');assert.equal(h.notices.length,0);
 assert.notEqual(h.sidebar.storage,h.tabs.storage);
}
for(const machine of [null,'pc2']) {
 let h;h=await fixture({machine,onRun:(name,_args,world)=>{if(['space.new','tab.new'].includes(name))assert.equal(h.state.creatingSpace(world.at(-1)),true,'Independent lifecycle sees swap protection');}});
 h.click();h.click();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);assert.match(h.notices[0].body,/already being opened/);
 // A replayed native command does not execute another creation.
 const command=h.calls.find(([n])=>n.startsWith('custom-tabs.'))[0].slice('custom-tabs.'.length);
 h.service.routeSpaceCreation(command,h.cx);await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);
}
for(const reason of ['machine','receiver','full','send','storage']) {
 const h=await fixture({machine:'pc2',sendFailure:reason==='send'});
 if(reason==='machine')h.ready.set('pc2','unavailable');
 if(reason==='receiver')h.advance(3000);
 if(reason==='full'){const state=h.state.creationProgress();state.requests=Array.from({length:16},(_,i)=>({token:'pending-'+i,key:'key-'+i,receiver:state.receiver.id,phase:'queued',until:h.time()+45000}));h.state.saveCreationProgress(state);}
 if(reason==='storage')h.tabs.storage.set=()=>{throw Error('fixture: storage unavailable');};
 h.click();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,0,reason);assert.equal(h.notices.length,1,reason);assert.ok(h.notices[0].body.length<100);
}
{
 const h=await fixture();h.click(); // Request exists, but consumer has not received it yet.
 const restarted=await h.newPolicy(),service=await restarted.get('src/features/tabs/space-creation.js');
 h.advance(2100);service.startSpaceCreations({},h.cx);
 const command=h.calls[0][0].slice('custom-tabs.'.length);service.routeSpaceCreation(command,h.cx);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,0,'Restart cannot execute old intent');assert.equal(h.notices.length,1);
}
console.log('PASS: independent-policy local/remote header, empty row and compact plus; one-shot delivery, cross-mod swap protection, short refusals and restart no-replay');
