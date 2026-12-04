import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi} from './support/panel-kit.mjs';
function element(){const node={attrs:{},kids:[]};let p;p=new Proxy(node,{get:(o,k)=>k in o?o[k]:k==='then'?undefined:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?v=>{node.kids.push(v);return p;}:k==='children'?v=>{node.kids.push(...v);return p;}:(...v)=>{node.attrs[k]=v;return p;}});return p;}
const find=(node,id)=>Array.isArray(node)?node.map(n=>find(n,id)).find(Boolean):node?.attrs?.id?.[0]===id?node:node?.kids?.map(n=>find(n,id)).find(Boolean);
const requests=[],runs=[],landings=[];let machine=null,options={},world=[],showStartPage=false;
const drag={active:false,guard:fn=>fn,control:e=>e};
const defaults={iconActionChrome:realUi(element).iconActionChrome,View:class{},div:element,svg:element,image:element,h_flex:element,v_flex:element,
 U:{row:28,rowGap:2,control:28,insetControl:24,smallIcon:14,icon:16},INLINE_RENAME:{actionGap:2},
 theme:()=>({}),liveTheme:()=>({}),shared:()=>undefined,setShared(){},settings:()=>({zoom:1}),spaces:()=>world,panes:()=>[],
 machines:()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}],keys:()=>[],props:()=>options,
 requestSpaceStart:args=>{requests.push(JSON.parse(JSON.stringify(args??{})));const accepted=action.requestSpaceStart(args);assert.equal(accepted,true);const [name,value]=landings.at(-1);if(showStartPage){assert.ok(name.startsWith('custom-tabs.space-start:'));}else{assert.equal(name,'space.new');assert.equal(value.argv,undefined);assert.equal(value.tab,undefined);}return accepted;},run:(...args)=>runs.push(args),closeOverlay(){},
 reorder:()=>drag,spaceDirectory:s=>({cwd:s?.folder??null}),pluginWorkspaceLinks:()=>[],pluginGateReady:()=>false,ROLE_LABELS:{},PROFILE_ROLES:[],
 launchList:items=>items,slot:e=>element().child(e),railCentre:e=>e.w(28).self_center(),remember:()=>[],activation:entry=>entry,
 iconButton:(_t,p)=>element().id(p.id).on_click(p.onClick),menuRow:(_t,p)=>element().id(p.id).on_click(p.onClick),
 sidebarSectionHeader:(_t,p)=>element().id(p.id).children(p.children??[]),sidebarDisclosure:element,
 exec:async()=>({code:0,stdout:'',stderr:''}),home:()=>'/home/test'};
async function load(file,extra={}){
 const source=fs.readFileSync(file,'utf8'),context=vm.createContext({}),cache=new Map(),values={...defaults,...extra};
 const imports=new Map([...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].map(m=>[m[2],m[1].split(',').map(s=>s.trim().split(/\s+as\s+/)[0])]));
 const mod=new vm.SourceTextModule(source,{context});await mod.link(name=>{
  if(cache.has(name))return cache.get(name);const exports=Object.fromEntries(imports.get(name).map(k=>[k,k in values?values[k]:()=>element()]));
  const dep=new vm.SyntheticModule(Object.keys(exports),function(){for(const[k,v]of Object.entries(exports))this.setExport(k,v);},{context});cache.set(name,dep);return dep;
 });await mod.evaluate();return mod.namespace;
}
// Use the real shared action and preference decoder behind every actual handler.
const actionContext=vm.createContext({}),actionCache=new Map();
const actionMocks={
 './host.js':{spaces:()=>world,machines:defaults.machines,run:(...args)=>landings.push(args),shared:()=>({version:1,closeOnLastTab:!showStartPage}),setShared(){}},
 './directory.js':{spaceDirectory:defaults.spaceDirectory},
 './space-creation-state.js':{creationProgress:()=>({receiver:{id:'fixture',until:Date.now()+60000},requests:[]}),saveCreationProgress(){},spaceCreationNotice:body=>assert.fail(body),SPACE_CREATION_PREFIX:'space-start:',SPACE_CREATION_LIFETIME:45000,spaceCreations(){},saveSpaceCreations(){}}
};
async function loadAction(name){if(actionCache.has(name))return actionCache.get(name);const values=actionMocks[name];const mod=values?new vm.SyntheticModule(Object.keys(values),function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context:actionContext}):new vm.SourceTextModule(fs.readFileSync('src/shared/'+name.slice(2),'utf8'),{context:actionContext});actionCache.set(name,mod);await mod.link(loadAction);return mod;}
const actionModule=await loadAction('./space-actions.js');await actionModule.evaluate();const action=actionModule.namespace;
for(showStartPage of [false,true])for(machine of [null,'pc2']){
 world=[{id:'source',machine,active:true,folder:'/captured',tabs:[{id:'source-tab',active:true}]}];
 const Spaces=(await load('src/features/spaces/main.js')).default,s=new Spaces();s.machines=[{name:'pc2',state:'connected'}];s.reconnecting={};s.folded=new Set();s.rebuilt=()=>false;
 for(const compact of [false,true])for(const target of [null,'pc2']){
  const rows=s.groupRows(target,[],compact,{},()=>{},()=>false,()=>element());
  if(!compact){find(rows,`machine-add-${target??'local'}`).attrs.on_click[0]();assert.deepEqual(requests.at(-1),{machine:target??''});}
  find(rows,`machine-new-${target??'local'}`).attrs.on_click[0]();assert.deepEqual(requests.at(-1),{machine:target??''});
 }
 const NewMenu=(await load('src/features/new-menu/main.js')).default,n=new NewMenu();n.space='source';n.machine=machine;n.items=[];n.roles=()=>[];n.menuHeight=300;
 find(n.render(),'space').attrs.on_click[0]();assert.deepEqual(requests.at(-1),{machine:machine??''});
 const before=requests.length;world[0].active=false;find(n.render(),'space').attrs.on_click[0]();assert.equal(requests.length,before,'Stale plus menu cannot retarget');world[0].active=true;
 const Menu=(await load('src/features/menu/main.js')).default,m=new Menu();m.newSpaceTarget={machine,folder:'/frozen'};m.list=()=>[['New space','space.new',{}]];m.choose(0,{});assert.deepEqual(requests.at(-1),{machine,folder:'/frozen'});
 const Picker=(await load('src/features/picker/main.js')).default,p=new Picker();p.close=()=>{};p.go({kind:'space',machine});assert.deepEqual(requests.at(-1),{machine:machine??''});
 const Palette=(await load('src/features/palette/main.js')).default,pal=new Palette();pal.close=()=>{};pal.go({name:'space.new',args:{machine,folder:'/palette'},id:'new'});assert.deepEqual(requests.at(-1),{machine,folder:'/palette'});
 const keys=await load('src/features/tabs/rename-keys.js');keys.routeNewSpace('new-space');assert.deepEqual(requests.at(-1),{});assert.equal(keys.routeNewSpace('constructor'),false);
 const Worktree=(await load('src/features/worktree/main.js')).default,w=new Worktree();w.on=machine;w.repo={name:'repo',top:'/repo',main:'/repo'};w.userHome='/home/test';w.text='topic';w.close=()=>{};w.list=[];
 options={};assert.equal(await w.create(),'');assert.deepEqual(requests.at(-1),{folder:'/home/test/.herdr/worktrees/repo/topic',machine});
 w.open({path:'/tree'});assert.deepEqual(requests.at(-1),{folder:'/tree',machine});
 options={argv:['a1','--explicit'],tab:'Agent'};const count=requests.length;assert.equal(await w.create(),'');assert.equal(requests.length,count,'Explicit agent worktree creation is preserved');assert.equal(runs.at(-1)[0],'space.new');assert.deepEqual(JSON.parse(JSON.stringify(runs.at(-1)[1].argv)),options.argv);
 const saved=world[0];world=[{...saved,folder:'/tree',tabs:[{id:'existing'}]}];w.open({path:'/tree'});assert.equal(runs.at(-1)[0],'space.select');assert.equal(requests.length,count,'Existing worktree only navigates');
}
const creationOnly=runs.filter(([name])=>name!=='space.select');assert.equal(creationOnly.length,4,'Only explicit-agent worktree requests bypass the ordinary creation policy');
const manifest=JSON.parse(fs.readFileSync('customization.json','utf8'));
for(const [dest,source]of Object.entries(manifest.files))if(source==='src/shared/space-actions.js'){
 const preference=dest.replace('space-actions.js','space-preferences.js');
 assert.equal(manifest.files[preference],'src/shared/space-preferences.js',`${dest} packages its new shared preference dependency`);
}
console.log('PASS: actual local/remote plus/rows, compact rail, New menu, workspace menu, picker, palette, shortcut and worktree handlers honor both Start/native-terminal policies; explicit argv and existing-space navigation preserved');
