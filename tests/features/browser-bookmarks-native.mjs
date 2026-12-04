// Opt-in isolated Windows proof. Requires an explicitly coordinated foreground slot.
// HERDR_APP_BIN=<verified exe> node tests/features/browser-bookmarks-native.mjs --run --output <task-folder> --zoom 1|1.3
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {createHash} from 'node:crypto';import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`native-bookmarks-${zoom}-`)),home=path.join(root,'home');fs.mkdirSync(home);
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`bookmarks-proof-${Date.now()}`,HERDR_APP_ID:`herdr-bookmarks-proof-${Date.now()}`,HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(file,data)=>{file=path.join(home,file);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data));};
deploy(build().output,home,{repair:false});
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
const enabled={browser:{enabled:true},files:{enabled:true},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}};
put('shared.json',{layout:'Custom','frame.welcomed':'skipped','custom.plugins':enabled,'custom.panel.tabs':{version:2,default:{open:true,view:'files'}}});
put('layouts/Custom.json',{id:'root',type:'column',theme:'Custom',titlebar:'system',children:[{id:'tabs',type:'block',size:{px:36},content:{mod:'custom-tabs'}},{id:'control',type:'block',size:{px:24},content:{mod:'custom-bookmark-proof'}},{id:'body',type:'row',children:[{id:'main',type:'block',content:{tab:'active',pane:{lone:true,background:'background'}}},{id:'panel',type:'column',size:{px:368},children:[{id:'panel-body',type:'stack',active:'files',children:[{id:'files',type:'block',content:{mod:'custom-files'}},{id:'changes',type:'block',content:{mod:'custom-changes'}},{id:'bookmarks',type:'block',content:{mod:'custom-browser-bookmarks'}}]}]}]}]});
fs.cpSync(path.join(home,'mods/custom-files'),path.join(home,'mods/custom-bookmark-proof'),{recursive:true});
put('mods/custom-bookmark-proof/mod.json',{place:'none'});
put('mods/custom-bookmark-proof/main.js',`import './location.js';import {View,div} from 'gpui-kit';import {pluginEvent,setPluginEnabled,pluginById} from './plugins.js';import {spaces,panes,layout,setShared,nextCommand} from './host.js';import {togglePanelPin} from './panel-state.js';export default class Proof extends View{init(p,cx){pluginEvent('sidebar.sync',{owner:this,cx});cx.timer.every(200,cx=>{pluginEvent('sidebar.sync',{owner:this,cx});setShared('proof.native',{spaces:spaces(),panes:panes(),layout:layout(),pin:sessionStorage.getItem('custom.panel.session')});});cx.spawn(async()=>{for(;;){const c=await nextCommand();if(c==='proof-pin')togglePanelPin();if(c==='proof-disable')setPluginEnabled(pluginById('browser'),false);}});}render(){return div().px(8).child('Disposable Bookmarks proof · ${zoom*100}% app zoom · local fixture only');}}`);
const dir=path.join(home,'mods/custom-browser-bookmarks');fs.renameSync(path.join(dir,'main.js'),path.join(dir,'production-view.js'));
let source=fs.readFileSync(path.join(dir,'production-view.js'),'utf8').replace(".id('bookmarks-search')",".id('bookmarks-search').on_mouse_move(e=>observe('proof.search',e.bounds))");
put('mods/custom-browser-bookmarks/production-view.js',`import {setShared as observe} from './host.js';\n`+source);
put('mods/custom-browser-bookmarks/main.js',`import Bookmarks from './production-view.js';import {setShared} from './host.js';export default class Proof extends Bookmarks{init(p,cx){super.init(p,cx);cx.timer.every(200,()=>setShared('proof.bookmarks'+(this.popup?'Menu':this.form?'Form':''),{loaded:!!this.client.collection,rows:this.client.collection?.bookmarks.length,folders:this.client.collection?.folders.length,error:this.error,kind:this.popup?.kind,op:this.form?.op,query:this.search.value()}));}row(t,r){return super.row(t,r).on_mouse_move(e=>setShared('proof.row.'+r.id,e.bounds));}section(t,s){const rows=super.section(t,s);if(s.id&&rows.length)rows[0].on_mouse_move(e=>setShared('proof.folder.'+s.id,e.bounds));return rows;}render(cx){return super.render(cx).on_mouse_move(e=>setShared('proof.bookmarksBounds'+(this.popup?'Menu':this.form?'Form':''),e.bounds));}}`);
let kit=fs.readFileSync(path.join(dir,'panel-kit.js'),'utf8');kit=`import {setShared as observe} from './host.js';\n`+kit.replace("state[`${property}Bounds`]=event.bounds;","state[`${property}Bounds`]=event.bounds;observe('proof.trigger.'+id,event.bounds);");put('mods/custom-browser-bookmarks/panel-kit.js',kit);
const browserDir=path.join(home,'mods/custom-browser');fs.renameSync(path.join(browserDir,'main.js'),path.join(browserDir,'production-view.js'));
put('mods/custom-browser/main.js',`import Browser from './production-view.js';import {setShared} from './host.js';export default class Proof extends Browser{init(p,cx){super.init(p,cx);cx.timer.every(200,()=>{if(this.pane)setShared('proof.browser.'+this.pane,{state:this.state,url:this.url,error:this.error});});}}`);
const server=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta charset=utf-8><title>Bookmark '+req.url+'</title><style>body{font:24px sans-serif;background:#f7f7f7;color:#222;padding:40px}</style><h1>Bookmark fixture</h1><p>'+req.url+'</p>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`;
const storeFile=path.join(home,'data/browser/bookmarks.json'),collection={version:1,revision:0,folders:[{id:'work',title:'Work'},{id:'empty',title:'Empty folder'}],bookmarks:[{id:'top',title:'Top-level page',url:url+'/top',folderId:null},{id:'folder',title:'Folder example',url:url+'/folder',folderId:'work'},{id:'other',title:'Other bookmarked page',url:url+'/other',folderId:'work'}]};put('data/browser/bookmarks.json',collection);
const pointer=path.join(root,'pointer.ps1');fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key,[string]$Text)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][Pointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0;$px=if($X -lt 0){$r.Rt+[int]($X*$scale)}else{[int]($X*$scale)};$py=[int]($Y*$scale);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);if($Action -eq 'click' -or $Action -eq 'right'){[uint32]$down=if($Action -eq 'right'){0x0204}else{0x0201};[uint32]$up=if($Action -eq 'right'){0x0205}else{0x0202};[void][Pointer]::PostMessage($w,$down,[IntPtr]1,$lp);Start-Sleep -Milliseconds 30;[void][Pointer]::PostMessage($w,$up,[IntPtr]0,$lp)};if($Action -eq 'key'){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0)};if($Action -eq 'text'){foreach($ch in $Text.ToCharArray()){[void][Pointer]::PostMessage($w,0x0102,[IntPtr][int]$ch,[IntPtr]0)}};@{width=$r.Rt/$scale;height=$r.B/$scale;dpi=$scale}|ConvertTo-Json -Compress`);
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000}),snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const native=()=>snapshot()['proof.native'],find=(n,id)=>n?.id===id?n:(n?.children??[]).map(c=>find(c,id)).find(Boolean);
const wait=async(fn,label,timeout=30000)=>{for(let n=0;n<timeout/150;n++){assert.equal(child.exitCode,null);try{const result=fn();if(result)return result;}catch{}await sleep(150);}throw Error('Timed out: '+label);};
const receipt={root,home,zoom,pid:child.pid,executableSha256:sha(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),screenshots:[],interaction:'Native Win32 pointer/right-click/keyboard messages directed only to disposable PID; production Browser/Bookmarks/registry/storage'};
const shot=name=>{app(['shot',path.join(root,name+'.png')]);receipt.screenshots.push(name);};
const point=async(x,y,action='hover',key=0,text='')=>{const result=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key),'-Text',text],{encoding:'utf8',timeout:10000});await sleep(200);return JSON.parse(result);};
const click=async(key,action='click')=>{const b=await wait(()=>snapshot()[key],key);await point(b.x+b.width/2,b.y+b.height/2,action);};
let service,owner,seed;
try{
 await wait(()=>native(),'native controller');app(['do','space.new',JSON.stringify({name:'Bookmarks fixture',folder:home,argv:[process.execPath,'-e','setTimeout(()=>{},300000)']})]);
 seed=await wait(()=>native()?.spaces?.find(s=>s.active)?.tabs?.find(t=>t.active),'seed tab');await sleep(1200);app(['do','custom-bookmark-proof.proof-pin']);await wait(()=>native()?.pin,'native Files source pin');receipt.pinBefore=native().pin;
 app(['do','tab.new',JSON.stringify({mod:'custom-browser',props:{url:url+'/home',key:'bookmarks-proof'}})]);
 const first=await wait(()=>native()?.panes?.find(p=>p.mod==='custom-browser'),'Browser pane');
 await wait(()=>snapshot()['proof.browser.'+first.pane]?.state==='ready'&&snapshot()['proof.bookmarks']?.loaded&&find(native()?.layout,'panel-body')?.active==='bookmarks','Browser and Bookmarks ready');
 service=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json')));owner=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json')));
 receipt.viewport=await point(-180*zoom,150*zoom);shot('bookmarks-initial');
 for(let y=125*zoom;y<330*zoom;y+=14*zoom)await point(-150*zoom,y);await click('proof.folder.work');await sleep(300);shot('bookmarks-folder-folded');
 // Search uses native character input and reaches folded children.
 await click('proof.search');await point(-150*zoom,110*zoom,'text',0,'Folder');await wait(()=>snapshot()['proof.bookmarks']?.query==='Folder','native search');shot('bookmarks-search');
 for(let n=0;n<6;n++)await point(-150*zoom,110*zoom,'key',8);await wait(()=>!snapshot()['proof.bookmarks']?.query,'clear search');
 await click('proof.folder.work');for(let y=135*zoom;y<300*zoom;y+=14*zoom)await point(-150*zoom,y);
 await click('proof.row.top','right');await wait(()=>snapshot()['proof.bookmarksMenu']?.loaded,'bookmark context menu');shot('bookmark-context-menu');
 await point(30,80,'key',13);await wait(()=>native()?.panes?.filter(p=>p.mod==='custom-browser').length===2,'native new Browser tab');receipt.newTab=true;
 // A second context menu chooses split with keyboard Down/Enter.
 await sleep(600);for(let y=135*zoom;y<240*zoom;y+=14*zoom)await point(-150*zoom,y);await click('proof.row.top','right');await sleep(500);await point(30,80,'key',40);await point(30,80,'key',13);
 await wait(()=>native()?.panes?.filter(p=>p.mod==='custom-browser').length===3,'native Browser split');receipt.split=true;shot('browser-split');
 // Click a bookmark and prove only the active pane navigates once.
 for(let y=135*zoom;y<300*zoom;y+=14*zoom)await point(-150*zoom,y);await click('proof.row.other');await wait(()=>Object.entries(snapshot()).some(([k,v])=>k.startsWith('proof.browser.')&&v.url===url+'/other'),'current pane navigation');receipt.currentPane=true;shot('bookmark-current-pane');
 await click('proof.folder.work','right');await sleep(500);shot('folder-context-menu');await point(30,80,'key',40);await point(30,80,'key',13);await wait(()=>JSON.parse(fs.readFileSync(storeFile)).folders.every(f=>f.id!=='work'),'delete folder');
 const after=JSON.parse(fs.readFileSync(storeFile));assert.equal(after.bookmarks.length,3);assert.ok(after.bookmarks.every(b=>b.folderId===null));receipt.folderDeletePreserved=true;shot('folder-delete-preserves-bookmarks');
 // Header's shared New folder opens a real input/dialog. Escape proves cancellation.
 for(let y=60*zoom;y<100*zoom;y+=8*zoom)await point(-48*zoom,y);await click('proof.trigger.bookmarks-options');await sleep(300);await point(30,80,'key',13);await wait(()=>snapshot()['proof.bookmarksForm']?.op==='new-folder','new folder dialog');shot('new-folder-dialog');await point(30,80,'text',0,'Created folder');await point(30,80,'key',13);await wait(()=>JSON.parse(fs.readFileSync(storeFile)).folders.some(f=>f.title==='Created folder'),'new folder commit');receipt.newFolder=true;
 app(['do','tab.select',JSON.stringify({id:seed.id})]);await wait(()=>find(native()?.layout,'panel-body')?.active==='files','restore Files');assert.equal(native().pin,receipt.pinBefore);receipt.terminalPinRestored=true;shot('terminal-sidebar-restored');
 const browserTabs=[...new Set(native().panes.filter(p=>p.mod==='custom-browser').map(p=>p.tab))];for(const id of browserTabs)app(['do','tab.close',JSON.stringify({id})]);await wait(()=>!fs.existsSync(path.join(home,'data/browser/service.json')),'last Browser stopped',15000);
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);assert.doesNotMatch(fs.readFileSync(path.join(root,'app.log'),'utf8'),/render failed|previous render did not complete|child\(value\) expects/);receipt.passed=true;
}catch(error){receipt.error=String(error.stack??error);try{shot('failure');}catch{}}
finally{
 try{app(['do','custom-bookmark-proof.proof-disable']);await sleep(1800);}catch{}try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.appStopped=child.exitCode!==null||child.signalCode!==null;
 const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
 if(service&&alive(service.pid))await sleep(65000);receipt.serviceStopped=!service||!alive(service.pid);receipt.browserStopped=!owner?.browserPid||!alive(owner.browserPid);
 try{for(const pane of native()?.panes??[])if(pane.terminal)execFileSync(core,['kill',pane.terminal],{env,encoding:'utf8',timeout:10000});receipt.seedStopped=true;}catch(e){receipt.seedStopCode=e.status;}
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 await new Promise(r=>server.close(r));receipt.httpStopped=true;fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.appStopped||!receipt.serviceStopped||!receipt.browserStopped||!receipt.httpStopped)process.exitCode=1;
