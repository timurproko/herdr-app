// Opt-in native Settings proof. Browser views keep production address normalization,
// but suppress companion startup and record navigate destinations instead of visiting providers.
// HERDR_APP_BIN=<reviewed-exe> node tests/features/browser-search-native.mjs --run --output <outside>
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';import {temporaryMod,installTemporaryHostFacade} from '../../tools/temporary-mod.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run')&&process.argv.includes('--foreground-approved'),'Coordinate exclusive foreground use before --run --foreground-approved');
const output=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(project,output).startsWith('..'));fs.mkdirSync(output,{recursive:true});
const bin=path.resolve(process.env.HERDR_APP_BIN),archive=path.resolve(bin,'../../app.tar.gz'),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(bin)));
const root=fs.mkdtempSync(path.join(output,'proof-')),home=path.join(root,'home'),control=path.join(root,'control.json');fs.mkdirSync(home);
const env={...process.env,HOME:home,USERPROFILE:home,HERDR_APP_HOME:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_CONFIG_HOME:path.join(root,'config'),XDG_STATE_HOME:path.join(root,'state'),HERDR_APP_ID:'browser-search-'+Date.now(),HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of Object.keys(env))if(key.startsWith('HC_')||['GH_TOKEN','GITHUB_TOKEN','NODE_OPTIONS'].includes(key))delete env[key];env.HC_SESSION='test-browser-search-'+Date.now();
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});deploy(build().output,home,{repair:false});
const put=(rel,value)=>{const file=path.join(home,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
put('settings.json',{telemetry:false,zoom:1,core:path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe')});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'SearchProof','frame.welcomed':'skipped','custom.plugins':{browser:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}}});
put('layouts/SearchProof.json',{id:'root',type:'column',theme:'Custom',titlebar:'system',children:[{id:'control',type:'block',size:{px:30},content:{mod:'custom-search-proof'}},{id:'both',type:'row',children:[{id:'one',type:'block',content:{mod:'custom-browser',props:{slot:'one'}}},{id:'two',type:'block',content:{mod:'custom-browser',props:{slot:'two'}}}]}]});
const dispose=temporaryMod(home,'custom-search-proof');
installTemporaryHostFacade(path.join(home,'mods/custom-search-proof'));
put('mods/custom-search-proof/mod.json',{place:'none'});
put('mods/custom-search-proof/main.js',`import {View,div} from 'gpui-kit';import {checking,readTextFile,openOverlay,closeOverlay,setShared} from './host.js';export default class Proof extends View{init(p,cx){if(checking())return;cx.timer.every(200,cx=>cx.spawn(async()=>{const c=JSON.parse(await readTextFile(${JSON.stringify(control)})||'{}');if(c.seq===this.seq)return;this.seq=c.seq;if(c.op==='settings')openOverlay({mod:'custom-settings',kind:'dialog',frame:'none',width:900,height:620,props:{section:'plugins',plugin:'browser'}});if(c.op==='close')closeOverlay();setShared('proof.control',c);}));}render(){return div().child('Disposable Browser search settings proof · two existing address views · no provider requests');}}`);
const settings='mods/custom-settings/';put(settings+'production.js',fs.readFileSync(path.join(home,settings+'main.js'),'utf8'));
put(settings+'main.js',`import Settings from './production.js';import {shared,setShared,checking} from './host.js';export default class Proof extends Settings{init(p,cx){super.init(p,{focus_handle:()=>cx.focus_handle(),notify:()=>cx.notify(),spawn(){},timer:{after(){return{cancel(){}}},every(){return{cancel(){}}}}});this.proofInstance=String(Date.now());if(!checking())cx.timer.every(200,()=>{const state={instance:this.proofInstance,open:this.pluginOpen['browser-settings'],engine:shared('custom.plugins')?.browser?.settings?.searchEngine??'google',dropdown:this.pluginOpen['browser-searchEngine-select']===true};const text=JSON.stringify(state);if(text!==this.last){this.last=text;setShared('proof.settings',state);}});}}`);
// Both mounted native Browser views were created before any Settings choice. No Core
// space, terminal, browser companion or public search request is needed for this proof.
const browser='mods/custom-browser/';put(browser+'production.js',fs.readFileSync(path.join(home,browser+'main.js'),'utf8'));
fs.renameSync(path.join(home,browser+'host.js'),path.join(home,browser+'native-host.js'));
put(browser+'host.js',`export * from './native-host.js';export const checking=()=>true;`);
put(browser+'main.js',`import Browser from './production.js';import {props,shared,setShared,readTextFile} from './host.js';export default class Proof extends Browser{init(p,cx){super.init(p,cx);this.slot=props()?.slot;this.state='ready';cx.timer.every(200,cx=>cx.spawn(async()=>{const c=JSON.parse(await readTextFile(${JSON.stringify(control)})||'{}');if(c.seq===this.proofSeq)return;this.proofSeq=c.seq;if(c.op==='search')this.go(c.text,cx);}));}action(op,args){if(op==='navigate')setShared('proof.addresses',{...(shared('proof.addresses')??{}),[this.slot]:{url:args.url,seq:this.proofSeq}});}}`);
const pointer=path.join(root,'pointer.ps1');fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y)
Add-Type @'
using System;using System.Runtime.InteropServices;public class P{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][P]::SetProcessDPIAware();$h=(Get-Process -Id $AppPid).MainWindowHandle;if(!$h){throw 'Owned native window missing'};$d=[P]::GetDpiForWindow($h)/96.0;$p=[IntPtr](([int]($Y*$d)-shl 16)-bor([int]($X*$d)-band 65535));[void][P]::PostMessage($h,0x200,[IntPtr]0,$p);[void][P]::PostMessage($h,0x201,[IntPtr]1,$p);Start-Sleep -Milliseconds 40;[void][P]::PostMessage($h,0x202,[IntPtr]0,$p)`);
const receipt={root,home,pid:null,executableSha256:sha(fs.readFileSync(bin)),interaction:'Real native Settings controls and two existing native Browser address views; startup and navigation transport suppressed, destinations recorded; no provider content acceptance claim',pictures:[],actions:[]};
let child,seq=0;const fd=fs.openSync(path.join(root,'app.log'),'w');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(bin,args,{env,encoding:'utf8',timeout:15000}),read=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'))),command=(op,extra={})=>{const c={seq:++seq,op,...extra};fs.writeFileSync(control,JSON.stringify(c));return c;};
const wait=async(f,label)=>{for(let n=0;n<150;n++){try{const result=f();if(result)return result;}catch{}await sleep(200);}throw Error('Timed out: '+label);};
const shot=name=>{const file=path.join(root,name+'.png');app(['shot',file]);receipt.pictures.push(file);};
try{
 fs.writeFileSync(control,'{}');child=spawn(bin,[],{env,stdio:['ignore',fd,fd]});receipt.pid=child.pid;
 await wait(()=>{app(['status']);return true;},'app startup');
 command('settings');await wait(()=>read()['proof.settings'],'native Settings');assert.equal(read()['proof.settings'].engine,'google');await sleep(500);shot('settings-initial');
 // Interactive phase controlled from the task output folder. Every request is
 // bounded to this PID and disposable app home; the outer deadline cleans up.
 fs.writeFileSync(path.join(output,'active-proof.json'),JSON.stringify({root,home,pid:child.pid,pointer,control,bin,env:Object.fromEntries(['HERDR_APP_HOME','HC_SESSION','HERDR_APP_ID','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','XDG_CONFIG_HOME','XDG_STATE_HOME','HERDR_RELEASES_URL'].map(k=>[k,env[k]]))}));
 for(let tick=0;tick<2400;tick++){
  assert.equal(child.exitCode,null,'Owned app must remain alive during proof');
  const requestFile=path.join(root,'request.json');
  if(fs.existsSync(requestFile)){
   const request=JSON.parse(fs.readFileSync(requestFile));fs.unlinkSync(requestFile);receipt.actions.push(request);
   if(request.click){execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(request.click[0]),'-Y',String(request.click[1])],{timeout:10000});await sleep(500);}
   if(request.command){const c=command(request.command,request.extra);await wait(()=>read()['proof.control']?.seq===c.seq,'control dispatch');await sleep(500);}
   if(request.abort)throw Error('Native proof aborted for exclusive foreground coordination');
   if(request.expect)await wait(()=>Object.entries(request.expect).every(([k,v])=>read()['proof.settings']?.[k]===v),'expected native Settings state');
   if(request.expectNoNavigation)assert.equal(read()['proof.addresses'],undefined,'Choosing an engine alone never navigates the existing Browser views');
   if(request.shot)shot(request.shot);
   fs.writeFileSync(path.join(root,'state.json'),JSON.stringify(read(),null,2));
   if(request.done){receipt.settings=read()['proof.settings'];receipt.addresses=read()['proof.addresses'];receipt.status=JSON.parse(app(['status']));assert.equal(receipt.settings.engine,'bing');for(const slot of ['one','two'])assert.equal(receipt.addresses[slot].url,'https://www.bing.com/search?q=native%20search%20%26%20test');assert.deepEqual(receipt.status.errors,[]);receipt.passed=true;break;}
  }
  await sleep(250);
 }
 assert.equal(receipt.passed,true,'Proof must finish explicitly before deadline');
 command('close');await sleep(300);app(['do','app.quit']);await sleep(1000);assert.notEqual(child.exitCode,null,'First app stops before restart');
 child=spawn(bin,[],{env,stdio:['ignore',fd,fd]});receipt.restartPid=child.pid;
 await wait(()=>{app(['status']);return true;},'restarted app');command('settings');await sleep(1000);
 await wait(()=>read()['proof.settings']?.instance!==receipt.settings.instance&&read()['proof.settings']?.engine==='bing','selection survives app restart');
 const toggle=receipt.actions.find(a=>a.click&&a.expect?.open===true);assert.ok(toggle,'Proof includes a real native Settings disclosure click');
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(toggle.click[0]),'-Y',String(toggle.click[1])],{timeout:10000});await wait(()=>read()['proof.settings']?.open===true,'restored Settings disclosure');await sleep(500);shot('settings-restored-bing');receipt.restartPersisted=true;
}catch(error){receipt.error=String(error.stack);process.exitCode=1;}
finally{
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child?.exitCode===null){child.kill();await sleep(500);}receipt.appStopped=!child||child.exitCode!==null||child.signalCode!==null;
 // Exact isolated Core session only; no terminal is created and no browser or server starts.
 try{execFileSync(path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe'),['server','stop'],{env,timeout:10000,stdio:'pipe'});receipt.coreStopped=true;}catch{receipt.coreStopped='not running or stop refused';}
 fs.closeSync(fd);dispose();fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
}
