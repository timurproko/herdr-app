import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {loadMod} from '../tools/plugin-harness.mjs';
const require=createRequire(import.meta.url),{pageAction}=require('../src/services/lavish/adapter.cjs'),{saveOpen,saveCommit,cleanup}=require('../src/services/lavish/files.cjs');
const output=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(output,{recursive:true});const root=await fs.mkdtemp(path.join(output,'lavish-menu-'));
try{
 const destination=path.join(root,'export.html'),bytes=Buffer.from('<html>Exact é bytes</html>');assert.deepEqual(await saveOpen(root,null),{cancelled:true});
 let ticket=await saveOpen(root,destination);await fs.writeFile(path.join(root,'data/lavish/selections',ticket.id,'0.json'),JSON.stringify({base64:bytes.toString('base64')}));assert.equal((await saveCommit(root,ticket.id,1)).saved,true);assert.deepEqual(await fs.readFile(destination),bytes);
 ticket=await saveOpen(root,destination);await fs.writeFile(destination,'changed');await assert.rejects(saveCommit(root,ticket.id,0),/changed/);await cleanup(root,ticket.id);assert.equal(await fs.readFile(destination,'utf8'),'changed');
 ticket=await saveOpen(root,path.join(root,'new.html'));await assert.rejects(saveCommit(root,ticket.id,1),/ENOENT/);await cleanup(root,ticket.id);
 const fixture=(response,status=200)=>{
  let posts=0,request,listener,timer;const frame={contentWindow:{}},context=vm.createContext({crypto:globalThis.crypto,TextDecoder,Uint8Array,AbortSignal,location:{href:'http://127.0.0.1:4387/session/0123456789abcdef'},sessionData:{key:'0123456789abcdef'},key:'0123456789abcdef',sendQueued(){},chatRevision:0,displayedChat:[],queued:[],terminalSubmission:null,document:{getElementById:()=>({hasAttribute:()=>true,sandbox:{contains:()=>false}})},frame,artifactLoadToken:'load',ended:false,handoffBanner:{hidden:true},outdatedBanner:{hidden:true},
   fetch:async()=>{posts++;return new Response(response==='invalid'?'bad JSON':JSON.stringify(response),{status});},setTimeout:fn=>{timer=fn;return 1;},clearTimeout(){},window:{addEventListener:(name,fn)=>{listener=fn;},removeEventListener:()=>{listener=null;}},postToFrame:value=>{request=value;}});
  return {context,invoke:(action,data={})=>vm.runInContext(`(${pageAction.toString()})(${JSON.stringify({action,text:JSON.stringify(data),offset:-1,pages:{},url:context.location.href,key:context.sessionData.key})})`,context),posts:()=>posts,request:()=>request,emit:data=>listener?.(data),timeout:()=>timer()};
 };
 for(const [response,status,outcome]of [[{url:'https://example.test/x',site_id:'site',update_key:'one-time',password:'generated',public:false},200,'published'],[{url:'https://example.test/x'},200,'published-incomplete'],[{outcome:'rejected'},400,'rejected'],[{outcome:'indeterminate',password:'keep'},502,'indeterminate'],['invalid',502,'indeterminate']]){
  const f=fixture(response,status),a=await f.invoke('publish',{password:'manual',generate:false});assert.equal(a.result.outcome,outcome);await f.invoke('publish',{password:'',generate:false});assert.equal(f.posts(),1,'never automatically post a second publish');assert.equal((await f.invoke('publishStatus')).result.outcome,outcome);
 }
 {
  const f=fixture({});const promise=f.invoke('snapshot'),request=f.request();let settled=false;promise.then(()=>settled=true);
  f.emit({source:{},data:{type:'lavish:snapshot',snapshot_request_id:request.snapshot_request_id,artifact_load_token:'load',snapshot:'wrong source'}});
  f.emit({source:f.context.frame.contentWindow,data:{type:'lavish:snapshot',snapshot_request_id:'wrong',artifact_load_token:'load',snapshot:'wrong id'}});await Promise.resolve();assert.equal(settled,false);
  f.emit({source:f.context.frame.contentWindow,data:{type:'lavish:snapshot',snapshot_request_id:request.snapshot_request_id,artifact_load_token:'load',snapshot:'exact snapshot'}});assert.equal((await promise).text,'exact snapshot');
  const timeout=f.invoke('snapshot');f.timeout();await assert.rejects(timeout,/timed out/);
 }
 const element=()=>{let proxy;return proxy=new Proxy({},{get:(_target,key)=>key==='when'?(condition,fn)=>{if(condition)fn(proxy);return proxy;}:()=>proxy});},buttons=new Map();let dialogRender,closed=0;
 const input={new:()=>{let text='';return {set_masked(){},on(){},value:()=>text,set_value:value=>{text=value;}};}};
 const api=await loadMod({mod:'custom-lavish',globals:{window:{open_dialog:fn=>{dialogRender=fn;},close_dialog:()=>closed++}},host:{theme:()=>({}),appHome:()=>root},modules:{'gpui-kit':{div:element},'gpui-base':{v_flex:element,h_flex:element,InputState:input,Input:{new:element}},'panel-kit.js':{optionsPopover:element},'ui.js':{U:{},field:element,button:(t,id,label,click)=>{buttons.set(id,click);return element();},textButton:element,switchControl:element,dialogSurface:element,dialogHeader:element,dialogBody:x=>x}},entry:"export * from './menu.js';"});
 const actions=[],jobs=[],cx={notify(){},write_to_clipboard:value=>actions.push(['clipboard',value]),spawn:fn=>jobs.push(fn(cx))};let current=true;
 const v={record:{token:'one'},snapshot:{file:'exact edited path'},cx,current:(token='one')=>current&&token==='one',control:async work=>{await work(async action=>{actions.push([action]);return {result:null,key:'key'};},'one');return true;}};
 assert.equal(api.copyReview(v,'path',cx),true);current=false;assert.equal(api.copyReview(v,'wrong',cx),false);assert.equal(actions.length,1);current=true;assert.equal(api.copyReview(v,'path',{notify(){},write_to_clipboard(){throw Error('denied');}}),false);assert.match(v.error,/clipboard/);assert.equal(api.copyReview(v,'retry',cx),true);assert.equal(v.error,null,'Explicit clipboard retry clears its previous action failure');
 assert.equal(api.menuRows(v).find(row=>row.id==='end').danger,true);api.chooseMenu(v,'reload',cx,'stale');assert.equal(jobs.length,0);
 api.openSessionDialog(v,'end',cx);api.renderSessionDialog(v,v.dialog,v.dialog.close);const confirm=buttons.get('session-dialog-confirm');current=false;confirm();await Promise.all(jobs.splice(0));assert.equal(actions.some(row=>row[0]==='end'),false,'stale dialog cannot end another session');v.dialog.close();assert.equal(v.dialog,null);
 assert.match(api.publishDescription({outcome:'indeterminate'}),/UNKNOWN/);assert.match(api.publishDescription({outcome:'published-incomplete'}),/PUBLISHED/);
 console.log('PASS menu capture/clipboard failure/destructive confirmation, correlated snapshot identity/timeout, exact local export/cancel/conflict/failure, and distinct publish outcomes without retries');
}finally{await fs.rm(root,{recursive:true,force:true});}
