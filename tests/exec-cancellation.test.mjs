// Real Files/Git owners over the common admission helper, no live processes.
import assert from 'node:assert/strict';
import {createExecAdmission} from '../src/integration/herdr/exec-admission.js';
import {loadMod} from '../tools/plugin-harness.mjs';
import {rowHarness,element,find} from './support/git-row.mjs';
const tick=()=>new Promise(r=>setImmediate(r));
function budget(held=0) {
 const store=new Map(),sleepers=[],releases=[];let sequence=0;
 const sleep=()=>new Promise(resolve=>sleepers.push(resolve));
 const admit=createExecAdmission({read:k=>store.get(k),write:(k,v)=>store.set(k,structuredClone(v)),sleep});
 const fill=n=>{for(let i=0;i<n;i++)void admit(()=>new Promise(resolve=>releases.push(resolve)),['hold',++sequence]);};
 fill(held);
 return {admit,sleep,fill,releases,get waiting(){return sleepers.length;},release(){releases.splice(0).forEach(r=>r({code:0}));},async wake(){sleepers.splice(0).forEach(r=>r());await tick();}};
}
async function filesFixture(b,native,sidebar) {
 const jobs=[],calls=[],noop=()=>{};
 const exec=(command,args,options)=>b.admit(()=>{calls.push({command,args});return native(command,args);},[command,args],options);
 const {Files,directories}=await loadMod({mod:'custom-files',host:{exec,terminals:()=>[],layout:()=>({id:'files',hidden:sidebar?.hidden}),window:()=>({platform:'linux'}),home:()=>'/home',focused:()=>null,settings:()=>({}),theme:()=>({}),props:()=>({}),openOverlay:noop,closeOverlay:noop,nextCommand:noop},modules:{
  'main.js':'src/plugins/files/mod/main.js','gpui-kit':{View:class{},div:element,svg:element,image:element},'gpui-base':{v_flex:element,h_flex:element,Editor:{},EditorState:{}},
  'ui.js':{U:{},slot:noop,headerTools:noop,reveal:noop,subtleActionFill:noop,refreshButton:noop},'file-icons.js':{fileIconAsset:noop},
  'file-header.js':Object.fromEntries(['fullFilePath','fileHeader','publishFileHeader','fileViewerRoute','beginFileViewerOpen','cancelFileViewerOpen','acknowledgeFileViewers','fileReloadStamp','finishFileReload'].map(k=>[k,noop])),
  'preview-font.js':{previewFont:()=>({})},'location.js':{location:()=>({cwd:'/repo',on:null})},'plugins.js':{runPluginHook:noop,sidebarPanelEnabled:()=>!sidebar?.disabled},
  'sidebar-title.js':{sidebarTitle:noop},'panel-pin.js':{panelPin:noop},'panel-state.js':{changePanel:noop},'delete-entry.js':{deleteEntry:noop},'panel-kit.js':{headerTool:noop,contextMenu:noop,confirmDialog:noop,panelMessage:noop},
 },entry:'export {default as Files,directories} from "./main.js";'});
 const f=new Files(),root=[{name:'src',dir:true}];
 const cx={spawn:fn=>jobs.push(fn(cx)),notify(){},sleep:b.sleep};
 if(sidebar){f.init({},cx);return {f,cx,calls,jobs};}
 Object.assign(f,{context:{cwd:'/repo',on:null},folders:new Set(),entries:new Map([['',root]]),pending:new Set(),loadedAt:new Map([['',Date.now()]]),marksAt:Date.now(),error:null});
 f.current=c=>c===f.context;f.shown=()=>true;
 return {f,cx,calls,jobs,root,directories};
}
// With no intervening render, the queued dispatch itself must recheck the
// plugin switch and native visibility, not rely on a cached panelShown flag.
for(const mode of ['disabled','hidden','visible']) {
 const b=budget(8),sidebar={};
 const {f,cx,calls,jobs}=await filesFixture(b,command=>({code:0,stdout:command==='gsettings'?'true':''}),sidebar);
 const header=find(f.render(cx),'files-header-progress');
 assert.equal(header.attrs.opacity[0],0.35,'Cold Files stays static pending the local motion read');
 await tick();assert.equal(b.waiting,2,'Directory and motion reads both reached the full queue');
 assert.equal(calls.length,0);sidebar[mode]=true;
 b.release();await b.wake();await Promise.all(jobs);
 if(mode==='visible') {
  assert.equal(calls.filter(call=>call.command==='gsettings').length,1);assert.equal(f.motionReduced,false);
 }else {
  assert.deepEqual(calls,[],`${mode} Files must not dispatch queued work`);assert.equal(f.motionReduced,true);
 }
 f.close();
}
for(const mode of ['queued','dispatched','reread']) {
 const b=budget(mode==='dispatched'?0:8);let finish;
 const {f,cx,calls,jobs,root}=await filesFixture(b,()=>new Promise(r=>finish=r));
 if(mode==='reread')f.entries.set('src',[{name:'cached',dir:false}]);
 f.toggle('src',cx);await tick();assert.equal(calls.length,mode==='dispatched'?1:0);
 f.toggle('src',cx);
 if(finish)finish({code:0,stdout:'f\0obsolete.txt\0'});
 await b.wake();await Promise.all(jobs);
 assert.equal(f.error,null,`${mode}: collapse is not a Files error`);
 assert.equal(f.entries.get(''),root);assert.equal(f.entries.has('src'),false);assert.equal(f.pending.size,0);
 assert.equal(calls.length,mode==='dispatched'?1:0,'Cancelled child starts no new read/mark follow-up');
 b.release();await b.wake();
}
// Single-folder batching retains the actual cancellation object; multi-folder
// batching rejects with it. A real current folder failure remains actionable.
for(const size of [1,2]) {
 const b=budget(8),{directories}=await filesFixture(b,()=>assert.fail('Obsolete directory dispatch'));
 let current=true;const pending=directories(Array.from({length:size},(_,i)=>`/repo/${i}`),null,{current:()=>current});
 const checked=size===1?pending.then(rows=>{assert.equal(rows[0].error.obsolete,true);assert.equal(rows[0].error.quiet,true);}):assert.rejects(pending,e=>e.obsolete===true&&e.quiet===true);
 current=false;await b.wake();await checked;b.release();await b.wake();
}
{
 const b=budget();let finish;
 const {f}=await filesFixture(b,()=>new Promise(r=>finish=r));f.folders.add('src');
 const pending=f.loadFolders(['','src'],f.context);f.folders.delete('src');
 finish({code:0,stdout:'@\0ok\0f\0fresh.txt\0@\0missing\0'});await pending;
 assert.equal(f.entries.get('')[0].name,'fresh.txt','Collapsed failure cannot discard a successful sibling');assert.equal(f.error,null);
}
{
 const b=budget(),{f,cx,jobs}=await filesFixture(b,()=>({code:1,stderr:'Permission denied'}));
 f.toggle('src',cx);await Promise.all(jobs);assert.match(f.error,/Permission denied/,'Genuine Files failures are not hidden');
}
for(const mode of ['hidden-entry','before-task','queued-root','dispatched-root','queued-branch']) {
 const b=budget(mode==='queued-root'?8:0),jobs=[],calls=[];let shown=mode!=='hidden-entry',finish;
 const exec=(command,args,options)=>b.admit(()=>{
  calls.push({command,args});
  if(args.includes('--show-toplevel')) {
   if(mode==='dispatched-root')return new Promise(r=>finish=r);
   if(mode==='queued-branch')b.fill(8);
   return {code:0,stdout:'/repo\n'};
  }
  return {code:0,stdout:'main\n'};
 },[command,args],options);
 const h=await rowHarness({host:{exec,shared:()=>0,machines:()=>[],spaces:()=>[]}}),p=h.panel;
 p.shown=()=>shown;p.repositoryOnline=()=>true;p.syncAggregate=()=>false;p.syncAgent=()=>{};
 const cx={...h.cx,sleep:b.sleep,spawn:fn=>{const promise=Promise.resolve().then(()=>fn(cx));jobs.push(promise);return {is_done:()=>false};}};
 p.refresh(cx);if(mode==='before-task')shown=false;await tick();
 if(mode==='queued-branch')await b.wake();
 shown=false;if(finish)finish({code:0,stdout:'/repo\n'});b.release();await b.wake();await Promise.all(jobs);
 assert.equal(calls.length,['dispatched-root','queued-branch'].includes(mode)?1:0,`${mode}: no hidden root/branch dispatch`);
 assert.equal(Boolean(p.loading),false,`${mode}: early cancellation retires the busy latch`);assert.equal(p.error??null,null);
 if(mode==='queued-root') {shown=true;p.refresh(cx);await Promise.all(jobs);assert.equal(calls.length,2,'Showing again can start a fresh root and branch read');}
}
console.log('PASS Files queued motion disable/hide, queued/dispatched collapse, typed batch cancellation, sibling retention and real failures; Git hidden admission/follow-ups and latch recovery');
