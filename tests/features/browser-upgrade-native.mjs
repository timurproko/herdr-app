// Opt-in Windows live-app pre-180 runtime upgrade, isolated home/loopback only.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import {createHash} from 'node:crypto';import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';
const require=createRequire(import.meta.url),{stopService}=require('../../src/services/browser/service.cjs');
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const output=path.resolve(process.argv[process.argv.indexOf('--output')+1]),appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');assert.ok(path.relative(project,output).startsWith('..'));
const sha=data=>createHash('sha256').update(data).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,'u-')),home=path.join(root,'h');fs.mkdirSync(home);
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:'upgrade-proof-'+Date.now(),HERDR_APP_ID:'upgrade-proof-'+Date.now(),HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[key];fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(name,data)=>{const file=path.join(home,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data));};
const built=build();deploy(built.output,home,{repair:false});
const runtime='.customizations/runtime/lib/browser/',before='78f17d3',diagnostics=process.argv.includes('--diagnostics');
if(!diagnostics)for(const file of ['browser.cjs','service.cjs','transport.cjs'])put(runtime+file,execFileSync('git',['show',before+':src/services/browser/'+file],{encoding:'utf8'}));
put('mods/custom-browser/old-view.js',diagnostics?fs.readFileSync(path.join(project,'src/plugins/browser/mod/main.js'),'utf8'):execFileSync('git',['show',before+':src/plugins/browser/mod/main.js'],{encoding:'utf8'}));
if(diagnostics)put('data/browser/control.json',{pid:2147483647,token:'a'.repeat(32),action:'privacy'});
// Keep the pre-update view alive while a new pane uses the current production
// class; neither cohort relaxes its protocol checks after a protocol bump.
put('mods/custom-browser/current-view.js',fs.readFileSync(path.join(project,'src/plugins/browser/mod/main.js'),'utf8'));
put('mods/custom-browser/main.js',`import Browser from './old-view.js';import CurrentBrowser from './current-view.js';import {setShared,props} from './host.js';export default class Proof extends Browser{init(p,cx){if(props()?.upgraded){for(const name of Object.getOwnPropertyNames(CurrentBrowser.prototype))if(name!=='constructor'&&name!=='init')this[name]=CurrentBrowser.prototype[name];CurrentBrowser.prototype.init.call(this,p,cx);}else super.init(p,cx);cx.timer.every(200,()=>{if(this.pane)setShared('upgrade.'+this.pane,{state:this.state,error:this.error,url:this.url,frames:this.fps.total,diagnostic:this.startFailure?.diagnostic});});}navigateBookmark(command,cx){if(command==='proof-retry'||command==='custom-browser.proof-retry')return this.retry(cx);return super.navigateBookmark(command,cx);}}`);
put('mods/custom-workspace-chrome/main.js',`import {View,div} from 'gpui-kit';import {pluginEvent} from './plugins.js';import {setShared,panes} from './host.js';export default class Proof extends View{init(p,cx){cx.timer.every(200,cx=>{pluginEvent('sidebar.sync',{owner:this,cx});setShared('upgrade.panes',panes());});}render(){return div().child('Disposable live Browser upgrade');}}`);
put('settings.json',{core,telemetry:false});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});put('shared.json',{layout:'Proof','frame.welcomed':'skipped','custom.plugins':{browser:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}}});
put('layouts/Proof.json',{id:'root',type:'column',theme:'Custom',children:[{id:'control',type:'block',size:{px:24},content:{mod:'custom-workspace-chrome'}},{id:'main',type:'block',content:{tab:'active',pane:{lone:true,background:'background'}}}]});
const requests=[],server=http.createServer((req,res)=>{requests.push({route:req.url,cookie:req.headers.cookie??''});if(req.url==='/set')res.setHeader('Set-Cookie','durable=one; Max-Age=86400; Path=/');res.setHeader('Content-Type','text/html');res.end('<title>Upgrade fixture</title><body>Owned local fixture</body>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`;
const bookmarks={version:1,revision:0,folders:[],bookmarks:[{id:'kept',title:'Fixture',url:url+'/read',folderId:null}]};put('data/browser/bookmarks.json',bookmarks);
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]}),pause=ms=>new Promise(r=>setTimeout(r,ms));
const app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000}),snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}},wait=async(fn,label,timeout=50000)=>{for(let n=0;n<timeout/150;n++){if(child.exitCode!==null)throw Error('Disposable App exited');try{const value=fn();if(value)return value;}catch{}await pause(150);}throw Error('Timed out: '+label);};
const receipt={home,appPid:child.pid,before,mode:diagnostics?'cold-init':'live-upgrade',appVersion:execFileSync(appBin,['--version'],{encoding:'utf8'}).trim(),owners:[],sourceHashes:Object.fromEntries(['service.cjs','browser.cjs','ownership.cjs','launch.cjs'].map(file=>[file,sha(fs.readFileSync(path.join(project,'src/services/browser',file)))]))};let seed;
try {
 await wait(()=>{try{app(['status']);return true;}catch{return false;}},'App ready');app(['do','space.new',JSON.stringify({name:'Upgrade fixture',argv:[process.execPath,'-e','setTimeout(()=>{},180000)']})]);seed=JSON.parse(app(['ls']));
 app(['do','tab.new',JSON.stringify({mod:'custom-browser',props:diagnostics?{}:{url:url+'/set'}})]);
 if(diagnostics){
  const failed=await wait(()=>Object.values(snapshot()).find(v=>v?.state==='error'&&v.diagnostic),'cold blank init failure');assert.match(failed.diagnostic,/code=PRIVACY_BUSY step=control/);assert.doesNotMatch(failed.error,/Requirements/);receipt.initFailure=failed;app(['shot',path.join(root,'init-failure.png')]);
  fs.unlinkSync(path.join(home,'data/browser/control.json'));
  execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`Add-Type @'
using System;using System.Runtime.InteropServices;public class RetryClick{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Right,Bottom;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][RetryClick]::SetProcessDPIAware();$w=(Get-Process -Id ${child.pid}).MainWindowHandle;$r=New-Object RetryClick+R;[void][RetryClick]::GetClientRect($w,[ref]$r);$scale=[RetryClick]::GetDpiForWindow($w)/96.0;$x=[int](40*$scale);$y=$r.Bottom-[int](30*$scale);$lp=[IntPtr](($y -shl 16)-bor $x);[void][RetryClick]::PostMessage($w,0x200,[IntPtr]0,$lp);[void][RetryClick]::PostMessage($w,0x201,[IntPtr]1,$lp);Start-Sleep -Milliseconds 30;[void][RetryClick]::PostMessage($w,0x202,[IntPtr]0,$lp);`],{encoding:'utf8',timeout:10000});receipt.retryViaNativePointer=true;
  await wait(()=>Object.values(snapshot()).some(v=>v?.state==='ready'&&v.url==='about:blank'),'actual Retry');receipt.retryReady=true;receipt.appNotRestarted=alive(child.pid);assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home,'data/browser/bookmarks.json'))),bookmarks);receipt.bookmarkKept=true;app(['shot',path.join(root,'retry-ready.png')]);receipt.passed=true;
 }else{
 const first=await wait(()=>Object.values(snapshot()).find(v=>v?.state==='ready'&&v.url===url+'/set'&&v.frames>0),'pre-180 Browser');
 const old=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json')));receipt.owners.push(JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'))));receipt.oldProfileVersion=old.profileVersion??null;assert.equal(old.profileVersion,undefined);
 // First reproduce main/PR180's cold acquire against the pre-update live worker.
 for(const name of ['browser.cjs','service.cjs','profile.cjs','transport.cjs'])put(runtime+name,execFileSync('git',['show','e6ce0c3:src/services/browser/'+name],{encoding:'utf8'}));
 app(['do','tab.new',JSON.stringify({mod:'custom-browser',props:{url:url+'/blocked'}})]);
 const blocked=await wait(()=>Object.values(snapshot()).find(v=>v?.state==='error'&&v.url===url+'/blocked'),'unfixed live-runtime mismatch');
 receipt.baselineFailure=blocked.error;assert.match(blocked.error,/companion update required/i);assert.ok(alive(old.pid));app(['shot',path.join(root,'before-fix.png')]);
 // Replace only generated companion output, as deployment does: do not restart
 // App, close the first tab, or modify its pre-180 view. It still owns old service.
 for(const name of fs.readdirSync(path.join(built.output,'lib/browser')))fs.copyFileSync(path.join(built.output,'lib/browser',name),path.join(home,runtime,name));
 assert.ok(alive(old.pid));app(['do','tab.new',JSON.stringify({mod:'custom-browser',props:{url:url+'/read',upgraded:true}})]);
 await wait(()=>Object.values(snapshot()).some(v=>v?.state==='ready'&&v.url===url+'/read'&&v.frames>0),'new Browser after live runtime upgrade');
 const fresh=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json')));receipt.owners.push(JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'))));receipt.oldWorkerStopped=!alive(old.pid);receipt.newProfileVersion=fresh.profileVersion;receipt.revision=fresh.revision;
 assert.equal(fresh.profileVersion,1);assert.match(fresh.revision,/^[a-f0-9]{64}$/);assert.notEqual(old.pid,fresh.pid);assert.ok(receipt.oldWorkerStopped);assert.ok(alive(child.pid));assert.ok(requests.some(r=>r.route==='/read'&&r.cookie.includes('durable=one')));assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home,'data/browser/bookmarks.json'))),bookmarks);receipt.cookieKept=true;receipt.bookmarkKept=true;receipt.appNotRestarted=true;app(['shot',path.join(root,'upgraded.png')]);receipt.passed=true;
 }
}catch(error){receipt.error=String(error.stack??error);receipt.observations=snapshot();try{app(['shot',path.join(root,'failure.png')]);}catch{}}
finally {
 try{receipt.owners.push(JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'))));}catch{}
 try{const info=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json')));await stopService(info);}catch{}
 for(let n=0;n<100;n++){if(receipt.owners.every(o=>!alive(o.pid)&&!alive(o.browserPid)))break;await pause(100);}
 try{app(['do','app.quit']);}catch{}await pause(500);if(child.exitCode===null){child.kill();await pause(300);}receipt.appStopped=!alive(child.pid);
 // Scope cleanup to fixture receipts and verify the exact disposable-home command.
 try{for(const owner of receipt.owners)for(const pid of [owner.pid,owner.browserPid])if(pid&&alive(pid)){const cmd=execFileSync('powershell.exe',['-NoProfile','-Command',`(Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(pid)}').CommandLine`],{encoding:'utf8'}).replaceAll('\\','/').toLowerCase();if(!cmd.includes(home.replaceAll('\\','/').toLowerCase()))throw Error('Refusing unproven fixture cleanup');process.kill(pid);}}catch(error){receipt.cleanupError=error.message;}
 await pause(500);receipt.workersStopped=receipt.owners.every(o=>!alive(o.pid));receipt.browsersStopped=receipt.owners.every(o=>!alive(o.browserPid));
 try{for(const space of seed?.spaces??[])for(const tab of space.tabs??[])for(const terminal of tab.terminals??[])execFileSync(core,['kill',terminal.terminal],{env,encoding:'utf8',timeout:10000});}catch{}
 try{execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000});receipt.coreStopped=true;}catch{receipt.coreStopped=false;}
 await new Promise(r=>server.close(r));receipt.serverStopped=true;fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.appStopped||!receipt.workersStopped||!receipt.browsersStopped||!receipt.coreStopped||receipt.cleanupError)process.exitCode=1;
