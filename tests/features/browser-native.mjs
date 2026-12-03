// Opt-in App 0.1.18 / local Chromium proof. Isolated homes, no credentials or user sessions.
// HERDR_APP_BIN=<verified exe> node tests/features/browser-native.mjs --run --output <outside> --interval 250
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(key,defaultValue)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:defaultValue;
const output=path.resolve(arg('--output')),interval=Number(arg('--interval','50'));
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([250,125,62,50,31,0].includes(interval));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=data=>createHash('sha256').update(data).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`interval-${interval}-`)),home=path.join(root,'home');fs.mkdirSync(home);
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`browser-proof-${Date.now()}`,HERDR_APP_ID:'herdr-browser-proof-'+Date.now(),HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[key];
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(name,data)=>{const file=path.join(home,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data));};
deploy(build().output,home,{repair:false});
const configFile='.customizations/runtime/lib/browser/config.cjs';put(configFile,fs.readFileSync(path.join(home,configFile),'utf8').replace(/FRAME_INTERVAL_MS:\s*\d+/,`FRAME_INTERVAL_MS:${interval}`));
put('settings.json',{core,telemetry:false,zoom:1});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
const enabled={browser:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}};
put('shared.json',{layout:'BrowserProof','frame.welcomed':'skipped','custom.plugins':enabled});
put('layouts/BrowserProof.json',{id:'root',type:'column',theme:'Custom',children:[
 {id:'control',type:'block',size:{px:30},content:{mod:'custom-workspace-chrome'}},
 {id:'main',type:'block',content:{tab:'active',pane:{lone:true,background:'background'}}}
]});
// Actual production registry lifecycle in a minimal mounted chrome, without unrelated sidebar work.
put('mods/custom-workspace-chrome/main.js',`import {View,div} from 'gpui-kit';import {pluginEvent,pluginById,setPluginEnabled} from './plugins.js';import {theme,nextCommand} from './host.js';export default class Proof extends View{init(p,cx){pluginEvent('sidebar.sync',{owner:this,cx});cx.spawn(async cx=>{for(;;){if(await nextCommand()==='proof-disable')setPluginEnabled(pluginById('browser'),false);}});}render(cx){pluginEvent('sidebar.sync',{owner:this,cx});return div().bg(theme().chrome).child('Disposable Browser proof · ${interval} ms');}}`);
const paletteDir=path.join(home,'mods/custom-palette');fs.renameSync(path.join(paletteDir,'main.js'),path.join(paletteDir,'palette-production.js'));
put('mods/custom-palette/main.js',`import Palette from './palette-production.js';export default class Proof extends Palette{init(p,cx){super.init(p,cx);this.input.set_value('Open Browser');this.query='Open Browser';}}`);
const keyScript=path.join(root,'key.ps1');fs.writeFileSync(keyScript,`param([int]$AppPid)\nAdd-Type @'\nusing System;using System.Runtime.InteropServices;public class K{[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}\n'@\n$h=(Get-Process -Id $AppPid).MainWindowHandle;[void][K]::PostMessage($h,0x100,[IntPtr]13,[IntPtr]0);Start-Sleep -Milliseconds 40;[void][K]::PostMessage($h,0x101,[IntPtr]13,[IntPtr]0);`);
// Observations and deterministic event dispatch only; the rendered Browser is production code.
const dir=path.join(home,'mods/custom-browser');fs.renameSync(path.join(dir,'main.js'),path.join(dir,'browser-production.js'));
put('mods/custom-browser/main.js',`import Browser from './browser-production.js';import {setShared,nextCommand} from './host.js';export default class Proof extends Browser{init(p,cx){super.init(p,cx);cx.timer.every(1000,()=>setShared('fixture.browser.'+this.pane,{state:this.state,url:this.url,error:this.error,frames:this.fps.total,fps:this.fps.value(),received:this.received,root:this.root,pageSize:this.pageSize,frame:this.frame,at:Date.now()}));cx.spawn(async cx=>{for(;;){const command=await nextCommand();if(command==='proof-navigate'){this.address.set_value('${'URL_PLACEHOLDER'}');this.address.focus();}if(command==='proof-type')this.key({key:'x',key_char:'x',modifiers:{}},cx);if(command==='proof-click')this.press('left',{local_position:{x:50,y:95},click_count:1,modifiers:{}});if(command==='proof-release')this.mouse('mouseReleased',{local_position:{x:50,y:95},modifiers:{}},{button:'left',clickCount:1});if(command==='proof-scroll')this.mouse('mouseWheel',{local_position:{x:200,y:200},modifiers:{}},{deltaX:0,deltaY:400});if(command==='proof-copy')this.key({key:'c',modifiers:{control:true}},cx);if(command==='proof-paste')this.key({key:'v',modifiers:{control:true}},cx);}});}}`);
const html=`<!doctype html><meta charset=utf-8><title>Browser performance fixture</title><style>body{margin:0;background:#172634;color:#fff;font:20px sans-serif}h1{font-size:22px;margin:20px}input{position:absolute;left:20px;top:80px;width:300px;height:30px;font:20px sans-serif}.box{position:absolute;left:20px;top:150px;width:160px;height:100px;background:#67d8af;animation:move 2s linear infinite alternate}@keyframes move{to{transform:translateX(600px) rotate(90deg)}}.long{height:1800px}</style><h1>CDP screencast · animated fixture</h1><input placeholder='Type here'><div class=box></div><div class=long></div><script>document.querySelector('input').addEventListener('input',e=>fetch('/input?text='+encodeURIComponent(e.target.value)));addEventListener('scroll',()=>fetch('/scroll?y='+scrollY));</script>`;
const input=[],scroll=[];const server=http.createServer((req,res)=>{if(req.url.startsWith('/input?'))input.push(new URL(req.url,'http://localhost').searchParams.get('text'));if(req.url.startsWith('/scroll?'))scroll.push(req.url);res.writeHead(200,{'content-type':'text/html'});res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/`;
const file=path.join(dir,'main.js');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('URL_PLACEHOLDER',url+'?address=1'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={root,home,interval,sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),executableSha256:sha(fs.readFileSync(appBin)),sourceDirty:execFileSync('git',['status','--porcelain','src'],{encoding:'utf8'}).trim().split('\n').filter(Boolean),sourceHashes:Object.fromEntries(['src/plugins/browser/mod/main.js','src/services/browser/service.cjs','src/services/browser/frames.cjs','src/services/browser/config.cjs'].map(file=>[file,sha(fs.readFileSync(path.join(project,file)))])),appVersion:execFileSync(appBin,['--version'],{encoding:'utf8'}).trim(),frames:[]};
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]});receipt.appPid=child.pid;
const shared=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'),'utf8'));
const samples=()=>Object.entries(shared()).filter(([k,v])=>k.startsWith('fixture.browser.')&&v?.state==='ready').map(([,v])=>v);
const wait=async(fn,ms=25000)=>{for(let n=0;n<ms/250;n++){try{const result=fn();if(result)return result;}catch{}await sleep(250);}throw Error('Native proof timed out');};
const shot=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push(name);};
let serviceInfo;
try {
 await wait(()=>{try{app(['status']);return true;}catch{return false;}});
 // Native tab.new requires an existing space. Seed only this isolated Core with a bounded disposable process.
 app(['do','space.new',JSON.stringify({name:'Browser fixture',argv:[process.execPath,'-e','setTimeout(()=>{},120000)']})]);
 receipt.seedTopology=JSON.parse(app(['ls']));
 app(['do','mod.open',JSON.stringify({name:'custom-palette'})]);await sleep(1000);shot('open-browser-palette');
 const enter=()=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',keyScript,'-AppPid',String(child.pid)],{encoding:'utf8',timeout:10000});
 enter();const blank=await wait(()=>samples()[0]);assert.equal(blank.url,'about:blank');receipt.paletteOpenedCentralTab=true;
 app(['do','custom-browser.proof-navigate']);await sleep(300);enter();await wait(()=>samples().some(s=>s.url.endsWith('?address=1')));receipt.nativeAddressSubmit=true;
 const first=await wait(()=>{const s=samples()[0];return s?.frames>=4?s:false;});receipt.first=first;shot('browser-tab');
 serviceInfo=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json'),'utf8'));receipt.servicePid=serviceInfo.pid;receipt.browserVersion=serviceInfo.browserVersion;receipt.userAgent=serviceInfo.userAgent;
 receipt.owner=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'),'utf8'));
 const start=await wait(()=>{const s=samples()[0];return s?.frames>=4?s:false;});for(let i=0;i<4;i++){await sleep(3000);shot('animation-sample-'+i);}const finish=samples()[0];
 const pixels=path.join(root,'pixels.ps1');fs.writeFileSync(pixels,`Add-Type -AssemblyName System.Drawing; @(${Array.from({length:4},(_,i)=>`'${path.join(root,'animation-sample-'+i+'.png').replaceAll("'","''")}'`).join(',')}) | ForEach-Object {$b=[System.Drawing.Bitmap]::new($_);try{$c=$b.GetPixel([int](250*$b.Width/1280),[int](190*$b.Width/1280));@{name=$_;r=$c.R;g=$c.G;b=$c.B}}finally{$b.Dispose()}} | ConvertTo-Json -Compress`);
 receipt.sampledPixels=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pixels],{encoding:'utf8',timeout:10000}));receipt.blankSamples=receipt.sampledPixels.filter(p=>p.r<100||p.g<100||p.b<100).length;
 receipt.measurement={durationMs:finish.at-start.at,published:finish.frames-start.frames,publishedFps:(finish.frames-start.frames)*1000/(finish.at-start.at),received:finish.received-start.received,receivedFps:(finish.received-start.received)*1000/(finish.at-start.at),readout:finish.fps,viewport:finish.root};shot('animation');
 const extraPixel=path.join(root,'animation-pixel.ps1');fs.writeFileSync(extraPixel,`Add-Type -AssemblyName System.Drawing;$b=[System.Drawing.Bitmap]::new('${path.join(root,'animation.png').replaceAll("'","''")}');try{$c=$b.GetPixel([int](250*$b.Width/1280),[int](190*$b.Width/1280));@{r=$c.R;g=$c.G;b=$c.B}|ConvertTo-Json -Compress}finally{$b.Dispose()}`);receipt.extraAnimationPixel=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',extraPixel],{encoding:'utf8',timeout:10000}));
 app(['do','app.zoom_in']);await wait(()=>{const s=samples()[0];return (s.root.width!==finish.root.width||s.root.height!==finish.root.height)&&s.frame?.viewport?.width===Math.round(s.pageSize.width)&&s.frame?.viewport?.height===Math.round(s.pageSize.height);});receipt.nativeResize=true;app(['do','app.zoom_reset']);await wait(()=>samples()[0].root.width===finish.root.width&&samples()[0].root.height===finish.root.height);receipt.addressNavigation=true;
 app(['do','custom-browser.proof-click']);app(['do','custom-browser.proof-release']);app(['do','custom-browser.proof-type']);await wait(()=>input.includes('x'));receipt.typed=input.slice();
 app(['do','custom-browser.proof-scroll']);await wait(()=>scroll.length);receipt.scroll=scroll.slice();shot('scrolled');
 app(['do','tab.new',JSON.stringify({name:'Second Browser',mod:'custom-browser',props:{url:url+'?second=1'}})]);await wait(()=>samples().some(s=>s.url.endsWith('?second=1')));receipt.twoIndependentTabs=samples().length===2;shot('second-tab');
 const info=JSON.parse(app(['ls']));receipt.topology=info;
 // Close the active second tab: first hidden page must survive.
 app(['do','tab.close']);await sleep(3000);assert.ok(fs.existsSync(path.join(home,'data/browser/service.json')));receipt.remainingTabSurvived=true;
 const frameRoot=path.join(home,'data/browser/frames');receipt.frameFiles=fs.readdirSync(frameRoot).map(name=>({name,count:fs.readdirSync(path.join(frameRoot,name)).length}));assert.ok(receipt.frameFiles.every(x=>x.count<=44));
 // The last close must stop the service and owned browser without ending the disposable app.
 app(['do','tab.close']);await wait(()=>!fs.existsSync(path.join(home,'data/browser/service.json')),15000);receipt.lastTabStopped=true;
 app(['do','tab.new',JSON.stringify({name:'Disable Browser proof',mod:'custom-browser',props:{url}})]);await wait(()=>fs.existsSync(path.join(home,'data/browser/service.json')));
 const disableState=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'),'utf8'));receipt.disableOwner=disableState;
 app(['do','custom-workspace-chrome.proof-disable']);await wait(()=>!fs.existsSync(path.join(home,'data/browser/service.json')),15000);receipt.disableStopped=true;shot('disabled');
 receipt.status=JSON.parse(app(['status']));receipt.logErrors=(fs.readFileSync(path.join(root,'app.log'),'utf8').match(/.*(render failed|previous render did not complete|child\(value\) expects).*/g)??[]);receipt.passed=!receipt.status.errors?.length&&!receipt.logErrors.length;
} catch(error){receipt.error=String(error.stack??error);}
finally {
 try{shot('final');}catch{}
 // Explicit disable through the production registry state before quitting, including error paths.
 try{const state=shared();state['custom.plugins']={...enabled,browser:{enabled:false}};fs.writeFileSync(path.join(home,'shared.json'),JSON.stringify(state));await sleep(2500);}catch{}
 try{app(['do','app.quit']);}catch{}await sleep(800);if(child.exitCode===null){child.kill();await sleep(500);}receipt.appStopped=child.exitCode!==null||child.signalCode!==null;
 // Wait the bounded crash fallback if ordinary lifecycle cleanup could not run.
 const statePath=path.join(home,'data/browser/service.json');if(fs.existsSync(statePath)){try{serviceInfo=JSON.parse(fs.readFileSync(statePath));}catch{}await sleep(65000);}
 const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
 receipt.serviceStopped=!serviceInfo||!alive(serviceInfo.pid);receipt.browserStopped=(!receipt.owner?.browserPid||!alive(receipt.owner.browserPid))&&(!receipt.disableOwner?.browserPid||!alive(receipt.disableOwner.browserPid));
 if(!receipt.serviceStopped&&serviceInfo){process.kill(serviceInfo.pid);await sleep(500);receipt.forcedServiceStop=true;receipt.serviceStopped=!alive(serviceInfo.pid);}
 try{for(const space of receipt.seedTopology?.spaces??[])for(const tab of space.tabs??[])for(const terminal of tab.terminals??[])execFileSync(core,['kill',terminal.terminal],{env,encoding:'utf8',timeout:10000});receipt.seedStopped=true;}catch(e){receipt.seedStopCode=e.status;}
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 await new Promise(r=>server.close(r));receipt.httpStopped=true;fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.serviceStopped||!receipt.browserStopped)process.exitCode=1;
