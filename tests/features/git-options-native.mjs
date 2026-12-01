// Opt-in Windows native pointer regression. Production Git UI/controllers/location;
// synthetic topology and GitHub only. Never opens a real terminal or uses credentials.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null);
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
const archiveSha256=sha(fs.readFileSync(archive));
assert.equal(archiveSha256,'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`${baseline?'before':'after'}-${zoom}-`)),home=path.join(root,'home'),control=path.join(root,'control');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`git-options-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-git-options',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});fs.writeFileSync(control,'ordinary');
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'GitOptionsProof','frame.welcomed':'skipped','custom.plugins':{git:{enabled:true},files:{enabled:false},usage:{enabled:false},crew:{enabled:false}}});
put('layouts/GitOptionsProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'note',type:'block',content:{mod:'custom-proof-note'}},{id:'sidebar',type:'block',size:{px:460},content:{mod:'custom-changes'}}]});
put('mods/custom-proof-note/mod.json',{place:'none'});put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().p(24).child('Disposable native Git options · synthetic repositories · ${zoom*100}%');}}`);
put('mods/custom-changes/fixture.js',`import {setShared} from './native-host.js';
export const state={mode:'ordinary',reads:0};
export const context={kind:'tasks',scope:'fixture-home',parent:'coordinator',machine:null,presentationGeneration:0,links:[{url:'https://github.com/fixture/one/pull/1',task:'one',historical:true},{url:'https://github.com/fixture/two/pull/2',task:'two',historical:true}]};
export const spaces=()=>[{id:state.mode,machine:null,active:true,tabs:[{id:'tab',active:true}]}];
export const panes=()=>[{pane:'pane',tab:'tab',terminal:'owner',cwd:'/fixture',app:'shell'}];
export const terminals=()=>[{address:'owner',state:'live',labels:{},cwd:'/fixture'}];
export const focused=()=>({space:state.mode,tab:'tab',terminal:'owner',pane:'pane',cwd:'/fixture'});
const raw=(n,repo)=>({number:n,title:'Synthetic '+repo+' PR '+n,url:'https://github.com/'+repo+'/pull/'+n,state:'OPEN',headRefOid:'a'.repeat(40),headRefName:'work-'+n,createdAt:'2026-11-26T10:00:00Z',author:{login:'fixture'},body:'- [ ] native pointer regression',labels:{nodes:[]},commits:{nodes:[{commit:{statusCheckRollup:null}}]}});
export async function exec(command,args,options={}){state.reads++;setShared('fixture.reads',state.reads);let repo='fixture/one';if(command==='node'){repo=args[2];args=JSON.parse(args[3]);command='gh';}
if(command==='git')return {code:0,stdout:args[0]==='config'?'remote.origin.url https://github.com/fixture/one':args[0]==='rev-parse'?'/fixture':'develop'};
if(command!=='gh')throw Error('No live IO: '+command);
if(args[0]==='repo')return {code:0,stdout:JSON.stringify({nameWithOwner:repo,url:'https://github.com/'+repo})};
const query=args.find(a=>a.startsWith('query='))??'',repository={open:{totalCount:2},closed:{totalCount:0}};
if(query.includes('pullRequests(first:'))repository.pullRequests={totalCount:2,nodes:[raw(1,repo),raw(2,repo)],pageInfo:{endCursor:null,hasNextPage:false}};
for(const [,n]of query.matchAll(/pr(\\d+):pullRequest/g))repository['pr'+n]=raw(Number(n),repo);
return {code:0,stdout:JSON.stringify({data:{repository}})};}
`);
for(const name of ['host','plugins'])fs.renameSync(path.join(home,'mods/custom-changes',name+'.js'),path.join(home,'mods/custom-changes','native-'+name+'.js'));
put('mods/custom-changes/host.js',`export * from './native-host.js';export {exec,spaces,panes,terminals,focused} from './fixture.js';export const agents=()=>[];export const machines=()=>[];export const hc=async()=>({code:1,stdout:''});export const run=()=>{throw Error('No native mutation');};export const props=()=>({});export const layout=()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]});`);
put('mods/custom-changes/plugins.js',`export * from './native-plugins.js';import {context,state} from './fixture.js';export const pluginPullContext=space=>space==='coordinator'?context:null;export const pluginPullPresentations=spaces=>Object.fromEntries(spaces.map(s=>[s,s==='coordinator'?context:null]));export const pluginPullRevisions=()=>0;export const pluginEvent=()=>{};`);
let source=baseline?execFileSync('git',['show',baseline+':src/plugins/git/mod/main.js'],{encoding:'utf8'}):fs.readFileSync(path.join(home,'mods/custom-changes/main.js'),'utf8');
// Add observation only, never a click handler or alternate open-state owner.
source=source.replace(".accessibility_label('Git options').tab_index(0)",".accessibility_label('Git options').tab_index(0).on_mouse_move(event=>host.setShared('fixture.trigger',event.bounds))");
if(!baseline){const kitPath=path.join(home,'mods/custom-changes/panel-kit.js');const kit=fs.readFileSync(kitPath,'utf8');
  put('mods/custom-changes/panel-kit.js',"import {setShared as observe} from './native-host.js';\n"+kit.replace('state[`${property}Bounds`]=event.bounds;',"state[`${property}Bounds`]=event.bounds;observe('fixture.trigger',event.bounds);"));}
put('mods/custom-changes/changes-view.js',source);
put('mods/custom-changes/main.js',`import Changes from './changes-view.js';import {state} from './fixture.js';import {readTextFile,setShared} from './host.js';
export default class Fixture extends Changes{
init(p,cx){this.notices={sync(){},configuration(){return {};},retryNow(){},presentation(){},stop(){}};this.enrollmentPicker={render(){},stop(){}};super.init(p,cx);const setAll=this.foldedRepositories.setAll.bind(this.foldedRepositories);this.foldedRepositories.setAll=(...args)=>{this.proofBulk=(this.proofBulk??0)+1;return setAll(...args);};cx.timer.every(80,cx=>cx.spawn(async view=>{const mode=await readTextFile(${JSON.stringify(control)});if(mode!==state.mode){state.mode=mode;view.notify();}setShared('fixture.state',{mode:state.mode,context:this.context,open:Boolean(this.gitOptions),at:this.gitOptions?.at,collapsed:this.foldedRepositories.collapsed,revision:this.foldedRepositories.revision,scope:this.pullScope?.value??'tasks',visibleRows:this.proofVisibleRows??0,bulkCalls:this.proofBulk??0,hovered:this.headerHovered,refreshOptions:this.proofRefresh,manualEpoch:this.manualEpoch??0,reads:state.reads,rows:this.context?.startsWith('tasks:')?this.aggregate?.rows('open').map(p=>p.title):(this.pulls.open??[]).map(p=>p.title),cold:this.disclosureCold(),frameKey:this.optionsKey(this.captureInput()),liveKey:this.optionsKey()});}));}
render(cx){this.proofVisibleRows=0;return super.render(cx);}
renderPullRow(t,pr,ghost,...rest){if(!ghost)this.proofVisibleRows++;return super.renderPullRow(t,pr,ghost,...rest);}
shown(){return true;}syncWebhooks(){}syncTaskWebhooks(){}syncChecksFallback(){}
refreshTool(t,options){this.proofRefresh={busy:options.busy,enabled:options.enabled,pointerEnabled:options.pointerEnabled};return super.refreshTool(t,options).on_mouse_move(event=>setShared('fixture.refresh',event.bounds));}
}
`);
const pointer=path.join(root,'pointer.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[double]$Zoom)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][Pointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0*$Zoom;$px=if($X -lt 0){$r.Rt+[int]($X*$scale)}else{[int]($X*$scale)};$py=[int]($Y*$scale+32*[Pointer]::GetDpiForWindow($w)/96.0);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);if($Action -eq 'click'){[void][Pointer]::PostMessage($w,0x0201,[IntPtr]1,$lp);Start-Sleep -Milliseconds 40;[void][Pointer]::PostMessage($w,0x0202,[IntPtr]0,$lp)};@{x=$px;y=$py;scale=$scale}|ConvertTo-Json -Compress`);
const logfile=path.join(root,'app.log'),fd=fs.openSync(logfile,'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={zoom,baseline,home,pid:child.pid,archiveSha256,executableSha256:sha(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),mainSha256:sha(source),frames:[],synthetic:true,interaction:'Win32 mouse move/down/up to this disposable PID only; production Popover and handlers'};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const current=()=>snapshot()['fixture.state'];
const wait=async(predicate,label)=>{for(let n=0;n<150;n++){await sleep(100);assert.equal(child.exitCode,null);if(predicate())return;}throw Error('Timed out: '+label+' '+JSON.stringify(current()));};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push({name,state:current(),trigger:snapshot()['fixture.trigger']});};
const point=async(x,y,action='hover')=>{const result=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Zoom',String(zoom)],{encoding:'utf8',timeout:10000});await sleep(250);return JSON.parse(result);};
try{
 for(const mode of ['ordinary','coordinator']){
  fs.writeFileSync(control,mode);await wait(()=>current()?.mode===mode&&!current().cold&&current().rows?.length>=2,mode+' loaded');
  await point(30,200);capture(mode+'-idle');
  await point(-20,52);assert.ok(snapshot()['fixture.trigger'],'Native hover hit the options trigger');
  capture(mode+'-hover');await point(-20,52,'click');capture(mode+'-clicked');
  if(baseline){receipt[mode]={opened:current().open,frameKey:current().frameKey,liveKey:current().liveKey};if(current().open)await point(30,200,'click');continue;}
  await wait(()=>current().open,mode+' menu open');
  for(const collapsed of [true,false]){
   if(!current().open)await point(-20,52,'click');await wait(()=>current().open,'bulk menu');
   await point(-100,94);assert.equal(current().at,0,'Native pointer hit disclosure row');
   const calls=current().bulkCalls;await point(-100,94,'click');await wait(()=>!current().open&&current().collapsed===collapsed,'bulk applied');assert.equal(current().bulkCalls,calls+1,'One activation calls setAll exactly once');await wait(()=>collapsed?current().visibleRows===0:current().visibleRows>=2,'Section bodies follow bulk choice');
   const revision=current().revision;await sleep(1100);assert.equal(current().collapsed,collapsed,'Bulk choice does not flip back');assert.equal(current().revision,revision,'Bulk choice applies once');capture(mode+(collapsed?'-collapsed':'-expanded'));
  }
  if(mode==='coordinator')for(const [scope,y,index]of [['all',178,2],['tasks',148,1]]){
   await point(-20,52,'click');await wait(()=>current().open,'scope menu');await point(-100,y);assert.equal(current().at,index,'Native pointer hit scope row');capture(mode+'-'+scope+'-menu');await point(-100,y,'click');await wait(()=>current().scope===scope&&!current().open,'scope selected');await wait(()=>!current().cold&&current().rows.length===(scope==='all'?4:2),'Scope changes the actual PR inventory');await wait(()=>current().visibleRows===(scope==='all'?4:2),'Scope changes rendered PR rows');capture(mode+'-'+scope);
  }
  await point(30,200);assert.equal(current().hovered,false,'Header tools initially hidden');
  await point(-80,16);assert.equal(current().hovered,true,'Refresh revealed on header hover');assert.ok(snapshot()['fixture.refresh'],'Pointer hit Refresh');capture(mode+'-refresh-hover');const before=current().reads,epoch=current().manualEpoch;await point(-80,16,'click');await wait(()=>current().manualEpoch===epoch+1,'Refresh accepted once');await wait(()=>current().reads>before,'Refresh starts actual synthetic reads');capture(mode+'-refreshed');
 }
 if(baseline){assert.equal(receipt.ordinary.opened,true,'Ordinary native menu opens before the fix');assert.equal(receipt.coordinator.opened,false,'Reproduce the dead coordinator menu');assert.notEqual(receipt.coordinator.frameKey,receipt.coordinator.liveKey);}
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(logfile,'utf8'),/render failed|previous render did not complete|child\(value\) expects/);
}finally{
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(receipt.coreStop.stopped,true);
}
console.log(JSON.stringify({root,ordinary:receipt.ordinary,coordinator:receipt.coordinator,stopped:receipt.stopped,coreStop:receipt.coreStop},null,2));
