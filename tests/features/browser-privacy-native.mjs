// Opt-in real Settings controls + real deployed local privacy worker, disposable home.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';
import {temporaryMod,installTemporaryHostFacade} from '../../tools/temporary-mod.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run')&&process.argv.includes('--foreground-approved'),'Reserve exclusive foreground first');
const output=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(project,output).startsWith('..'));fs.mkdirSync(output,{recursive:true});
const bin=path.resolve(process.env.HERDR_APP_BIN),archive=path.resolve(bin,'../../app.tar.gz'),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(bin)));
const root=fs.mkdtempSync(path.join(output,'proof-')),home=path.join(root,'home'),control=path.join(root,'control.json');fs.mkdirSync(home);
const env={...process.env,HOME:home,USERPROFILE:home,HERDR_APP_HOME:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_CONFIG_HOME:path.join(root,'config'),XDG_STATE_HOME:path.join(root,'state'),HERDR_APP_ID:'browser-privacy-'+Date.now(),HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of Object.keys(env))if(key.startsWith('HC_')||['GH_TOKEN','GITHUB_TOKEN','NODE_OPTIONS'].includes(key))delete env[key];env.HC_SESSION='test-browser-privacy-'+Date.now();
const core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});deploy(build().output,home,{repair:false});
const put=(rel,value)=>{const file=path.join(home,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
put('settings.json',{telemetry:false,zoom:1,core});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'PrivacyProof','frame.welcomed':'skipped','custom.plugins':{browser:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}}});
put('layouts/PrivacyProof.json',{id:'root',type:'column',theme:'Custom',titlebar:'system',children:[{id:'control',type:'block',content:{mod:'custom-privacy-proof'}}]});
put('data/browser/profile/fixture-marker','Disposable browsing-data marker');put('data/browser/unrelated-marker','Must survive clear');
const dispose=temporaryMod(home,'custom-privacy-proof');installTemporaryHostFacade(path.join(home,'mods/custom-privacy-proof'));put('mods/custom-privacy-proof/mod.json',{place:'none'});
put('mods/custom-privacy-proof/main.js',`import {View,div} from 'gpui-kit';import {checking,readTextFile,openOverlay,closeOverlay,setShared} from './host.js';export default class Proof extends View{init(p,cx){if(checking())return;cx.timer.every(200,cx=>cx.spawn(async()=>{const c=JSON.parse(await readTextFile(${JSON.stringify(control)})||'{}');if(c.seq===this.seq)return;this.seq=c.seq;if(c.op==='settings')openOverlay({mod:'custom-settings',kind:'dialog',frame:'none',width:900,height:620,props:{section:'plugins',plugin:'browser'}});if(c.op==='close')closeOverlay();setShared('proof.control',c);}));}render(){return div().child('Disposable Browser privacy Settings proof · no personal browsing data');}}`);
const settings='mods/custom-settings/';put(settings+'production.js',fs.readFileSync(path.join(home,settings+'main.js'),'utf8'));
put(settings+'main.js',`import Settings from './production.js';import {shared,setShared,checking} from './host.js';export default class Proof extends Settings{init(p,cx){super.init(p,cx);this.proofInstance=String(Date.now());if(!checking())cx.timer.every(200,()=>{const state={instance:this.proofInstance,open:this.pluginOpen['browser-settings']===true,profile:this.pluginChecks.browser?.items?.find(i=>i.id==='browser')?.profile??null,confirm:this.pluginConfirm?.item?.id??null,busy:this.pluginFixing??null,error:this.pluginFixError};const text=JSON.stringify(state);if(text!==this.last){this.last=text;setShared('proof.privacy',state);}});}}`);
const pointer=path.join(root,'pointer.ps1');fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[switch]$Escape)
Add-Type @'
using System;using System.Runtime.InteropServices;public class P{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][P]::SetProcessDPIAware();$h=(Get-Process -Id $AppPid).MainWindowHandle;if(!$h){throw 'Owned native window missing'};if($Escape){[void][P]::SetForegroundWindow($h);Start-Sleep -Milliseconds 100;if([P]::GetForegroundWindow()-ne $h){throw 'Owned fixture does not hold foreground; no key sent'};Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.SendKeys]::SendWait('{ESC}');exit};$d=[P]::GetDpiForWindow($h)/96.0;$p=[IntPtr](([int]($Y*$d)-shl 16)-bor([int]($X*$d)-band 65535));[void][P]::PostMessage($h,0x200,[IntPtr]0,$p);[void][P]::PostMessage($h,0x201,[IntPtr]1,$p);Start-Sleep -Milliseconds 40;[void][P]::PostMessage($h,0x202,[IntPtr]0,$p)`);
const receipt={root,home,pid:null,executableSha256:sha(fs.readFileSync(bin)),interaction:'Real native Settings and real deployed privacy worker; no browser, terminal or site contact',pictures:[],actions:[]};let child,seq=0;
const fd=fs.openSync(path.join(root,'app.log'),'w'),sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(bin,args,{env,encoding:'utf8',timeout:15000}),read=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'))),command=op=>fs.writeFileSync(control,JSON.stringify({seq:++seq,op}));
const actions=process.argv.includes('--actions')?JSON.parse(fs.readFileSync(process.argv[process.argv.indexOf('--actions')+1],'utf8')):[];
const wait=async(f,label)=>{for(let n=0;n<150;n++){try{if(f())return;}catch{}await sleep(200);}throw Error('Timed out: '+label);};
try{
 fs.writeFileSync(control,'{}');child=spawn(bin,[],{env,stdio:['ignore',fd,fd]});receipt.pid=child.pid;await wait(()=>{app(['status']);return true;},'app startup');command('settings');await wait(()=>read()['proof.privacy']?.profile,'real local Requirements check');
 fs.writeFileSync(path.join(output,'active-proof.json'),JSON.stringify({root,home,pid:child.pid,pointer,control,bin}));
 for(let tick=0;tick<1200;tick++){
  assert.equal(child.exitCode,null);const file=path.join(root,'request.json');
  if(actions.length||fs.existsSync(file)){
   const request=actions.length?actions.shift():JSON.parse(fs.readFileSync(file));if(fs.existsSync(file))fs.unlinkSync(file);receipt.actions.push(request);
   if(request.click||request.escape){execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),...(request.escape?['-Escape']:['-X',String(request.click[0]),'-Y',String(request.click[1])])],{timeout:10000});await sleep(500);}
   if(request.abort)throw Error('Foreground turn aborted');
   if(request.expect)await wait(()=>Object.entries(request.expect).every(([k,v])=>JSON.stringify(read()['proof.privacy']?.[k])===JSON.stringify(v)),'expected native state');
   if(request.shot){const picture=path.join(root,request.shot+'.png');app(['shot',picture]);receipt.pictures.push(picture);}
   fs.writeFileSync(path.join(root,'state.json'),JSON.stringify(read()['proof.privacy'],null,2));
   if(request.done){receipt.final=read()['proof.privacy'];assert.equal(receipt.final.profile.keep,true);assert.ok(receipt.final.profile.revision>=2);assert.equal(fs.existsSync(path.join(home,'data/browser/profile/fixture-marker')),false);assert.equal(fs.readFileSync(path.join(home,'data/browser/unrelated-marker'),'utf8'),'Must survive clear');receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);receipt.passed=true;break;}
  }await sleep(250);
 }assert.equal(receipt.passed,true,'Proof must finish explicitly');
 app(['do','app.quit']);await wait(()=>child.exitCode!==null,'first app stopped');
 child=spawn(bin,[],{env,stdio:['ignore',fd,fd]});receipt.restartPid=child.pid;await wait(()=>{app(['status']);return true;},'restarted app');command('settings');
 await wait(()=>{const state=read()['proof.privacy'];return state?.instance!==receipt.final.instance&&state?.profile?.keep===true&&state?.profile?.revision===receipt.final.profile.revision;},'policy survives actual app restart');
 receipt.restartPersisted=true;const picture=path.join(root,'restart.png');app(['shot',picture]);receipt.pictures.push(picture);
 receipt.browserNeverStarted=!fs.existsSync(path.join(home,'data/browser/service.json'))&&!fs.existsSync(path.join(home,'data/browser/owner.json'));assert.equal(receipt.browserNeverStarted,true);
}catch(error){receipt.error=String(error.stack);process.exitCode=1;}
finally{
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child?.exitCode===null){child.kill();await sleep(500);}receipt.appStopped=!child||child.exitCode!==null||child.signalCode!==null;
 try{execFileSync(core,['server','stop'],{env,timeout:10000,stdio:'pipe'});receipt.coreStopped=true;}catch{receipt.coreStopped='not running or stop refused';}
 fs.closeSync(fd);dispose();fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
}
