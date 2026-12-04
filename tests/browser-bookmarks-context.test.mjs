import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const plain=v=>JSON.parse(JSON.stringify(v));
async function harness({open=true,view='changes',pinned=false,stored=true,sharedValues=null}={}){
 const values=sharedValues??new Map([['layout','Custom'],['custom.plugins',{browser:{enabled:true}}]]),memory=new Map(),commands=[],tasks=[];let phase='event',pending=false;
 if(stored)values.set('custom.panel.tabs',{version:2,default:{open,view}});
 if(pinned)memory.set('custom.panel.session',JSON.stringify({open,view,source:{cwd:'/held',on:null,space:'s',tab:'term',terminal:'t'}}));
 const spaces=[{id:'s',active:true,tabs:[{id:'term',active:true},{id:'web'},{id:'mixed'}]}],panes=[{pane:'term-p',tab:'term',focused:true},{pane:'web-p',tab:'web',mod:'custom-browser'},{pane:'mixed-p',tab:'mixed',mod:'custom-browser'},{pane:'mixed-term',tab:'mixed'}];
 const panel={id:'panel',hidden:!open},body={id:'panel-body',active:view},layout={children:[panel,body]};
 const extra={priority:10,matches:()=>false};
 const list=[{id:'files',defaultEnabled:true,sidebar:{id:'files'}},{id:'git',defaultEnabled:true,sidebar:{id:'changes'}},{id:'browser',sidebar:{id:'bookmarks',context:{priority:0,matches:({pane})=>pane.mod==='custom-browser',session:()=>values.get('fixture.instance')??'live-one'}}},{id:'integration',defaultEnabled:true,sidebar:{id:'conversation',context:extra}}];
 const host={spaces:()=>spaces,panes:()=>panes,layout:()=>layout,shared:k=>values.get(k)??null,setShared:(k,v)=>{assert.notEqual(phase,'render');values.set(k,plain(v));},notify(){},run:(n,a)=>{assert.notEqual(phase,'render');commands.push([n,a]);if(!pending)apply(n,a);}};
 const apply=(n,a)=>{if(n==='layout.select')body.active=a.child;else panel.hidden=n==='layout.hide';};
 const context=vm.createContext({console,sessionStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>{assert.notEqual(phase,'render');memory.set(k,v);},removeItem:k=>memory.delete(k)},window:{refresh(){}}});
 const synthetic=values=>new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context});
 const registry=new vm.SourceTextModule(fs.readFileSync(new URL('../src/plugins/registry.js',import.meta.url),'utf8'),{context});await registry.link(name=>name==='./plugins/index.js'?synthetic({default:list}):synthetic(host));await registry.evaluate();
 const source=new vm.SourceTextModule(fs.readFileSync(new URL('../src/shared/panel-context.js',import.meta.url),'utf8'),{context});await source.link(()=>{});await source.evaluate();
 const module=new vm.SourceTextModule(fs.readFileSync(new URL('../src/shared/panel-state.js',import.meta.url),'utf8'),{context});await module.link(name=>name==='./plugins.js'?registry:name==='./panel-context.js'?source:synthetic(host));await module.evaluate();
 const api=module.namespace,owner={},cx={notify(){},sleep:async()=>{},spawn:fn=>tasks.push(fn(cx))};
 const sync=async()=>{phase='render';api.syncPanelState(owner,cx);phase='event';while(tasks.length)await Promise.all(tasks.splice(0));};
 const select=(tab,pane)=>{spaces[0].active=true;spaces[0].tabs.forEach(t=>t.active=t.id===tab);panes.forEach(p=>p.focused=p.pane===pane);};
 return {api,registry:registry.namespace,extra,values,memory,spaces,panes,panel,body,sync,select,commands,owner,delay:()=>pending=true,ack:()=>{commands.splice(0).forEach(([n,a])=>apply(n,a));pending=false;}};
}
for(const open of [false,true])for(const pinned of [false,true]){
 const h=await harness({open,pinned});const before=JSON.stringify(h.values.get('custom.panel.tabs')),pin=h.memory.get('custom.panel.session');
 h.select('web','web-p');await h.sync();assert.equal(h.body.active,'bookmarks');assert.equal(h.panel.hidden,false);
 assert.equal(h.api.togglePanelPin(),false);assert.equal(h.api.changePanel({view:'files'}),false);
 assert.equal(h.api.changePanel({open:false}),true);assert.equal(h.panel.hidden,true);
 h.select('term','term-p');await h.sync();assert.equal(h.body.active,'changes');assert.equal(h.panel.hidden,!open);assert.equal(JSON.stringify(h.values.get('custom.panel.tabs')),before);assert.equal(h.memory.get('custom.panel.session'),pin);
 h.select('web','web-p');await h.sync();assert.equal(h.panel.hidden,true,'Contextual close is session-only intent');
 h.api.changePanel({open:true});h.select('mixed','mixed-p');await h.sync();h.select('mixed',null);await h.sync();assert.equal(h.api.activePanelContext().pane.pane,'mixed-p','Sidebar focus retains exact Browser pane');
 const stale=h.api.panelTab();h.select('mixed','mixed-term');await h.sync();assert.equal(h.body.active,'changes');assert.equal(h.api.changePanel({open:false},stale),false,'Stale Browser control cannot edit terminal choice');
 h.select('web','web-p');await h.sync();h.values.set('custom.plugins',{browser:{enabled:false}});await h.sync();assert.equal(h.body.active,'changes');assert.equal(JSON.stringify(h.values.get('custom.panel.tabs')),before);
}
for(const files of [true,false])for(const git of [true,false]){
 const h=await harness({stored:false});h.values.set('custom.plugins',{browser:{enabled:true},files:{enabled:files},git:{enabled:git}});
 h.select('web','web-p');await h.sync();assert.equal(h.body.active,'bookmarks');assert.equal(h.api.panelAvailable(),true);assert.equal(h.values.get('custom.panel.tabs').default.view,'changes');
 h.spaces[0].active=false;await h.sync();assert.equal(h.panel.hidden,true);assert.equal(h.api.togglePanel(),false);
 h.select('term','term-p');await h.sync();assert.equal(h.panel.hidden,!files&&!git);assert.notEqual(h.body.active,'bookmarks');
}
{
 const h=await harness();h.select('web','web-p');const context=h.api.activePanelContext();assert.deepEqual(plain(h.registry.sidebarPanels().map(p=>p.id)),['files','changes']);assert.equal(h.registry.sidebarPanels({scope:'all'}).length,4);
 assert.equal(h.registry.contextualSidebarPanel(context).id,'bookmarks');h.extra.matches=()=>true;assert.equal(h.registry.contextualSidebarPanel(context).id,'conversation');h.extra.priority=0;assert.equal(h.registry.contextualSidebarPanel(context),null);h.extra.priority=10;h.extra.matches=()=>{throw Error('refused');};assert.equal(h.registry.contextualSidebarPanel(context),null);
 h.extra.matches=()=>false;await h.sync();const before=JSON.stringify(h.values.get('custom.panel.tabs'));h.select('term','term-p');h.delay();await h.sync();await h.sync();assert.equal(JSON.stringify(h.values.get('custom.panel.tabs')),before);h.ack();await h.sync();assert.equal(h.body.active,'changes');
}
{
 const a=await harness();a.select('mixed','mixed-p');await a.sync();a.api.changePanel({open:false});
 const b=await harness({sharedValues:a.values});b.select('mixed',null);await b.sync();assert.equal(b.api.activePanelContext().pane.pane,'mixed-p','Separate native mod context sees passive qualified focus');assert.equal(b.panel.hidden,true,'Contextual Close crosses isolated session stores');assert.notEqual(a.memory,b.memory);
 a.values.set('fixture.instance','live-two');assert.equal(b.api.activePanelContext().pane,null,'Prior live instance cannot select a pane for its replacement');a.select('mixed','mixed-p');await a.sync();await b.sync();assert.equal(b.panel.hidden,false,'New Browser instance starts open rather than restoring old session visibility');
}
console.log('PASS contextual registry priority, Browser/terminal/mixed-pane restoration, visibility/pin preservation, stale controls, no-space and plugin combinations');
