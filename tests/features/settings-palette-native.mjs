// Opt-in Windows proof: production palette/picker triggers and Settings rows in an isolated host.
// HERDR_APP_BIN=<verified release> node tests/features/settings-palette-native.mjs --run --output <outside> [--zoom 1.3] [--baseline <commit>] [--only triggers|settings]
// triggers records palette/Jump/Settings/Usage center lines and real native search filtering.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null),only=arg('--only','triggers');
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`${only}-z${zoom}-`)),home=path.join(root,'h');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`settings-palette-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-settings-palette',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
if(baseline){const files=JSON.parse(execFileSync('git',['show',`${baseline}:customization.json`],{encoding:'utf8'})).files;for(const [dest,source]of Object.entries(files))if(dest.startsWith('mods/')&&(source.endsWith('.js')||dest.endsWith('/mod.json'))&&fs.existsSync(path.join(home,dest)))put(dest,execFileSync('git',['show',`${baseline}:${source}`],{encoding:'utf8'}));}
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
const layout=JSON.parse(fs.readFileSync(path.join(home,'layouts/Custom.json'),'utf8'));
const walk=(n,f)=>{f(n);for(const c of n.children??[])walk(c,f);};
walk(layout,n=>{if(n.id==='main'){n.content={mod:'custom-proof-note'};delete n.floating;}if(n.id==='panel')n.hidden=true;});
put('layouts/Custom.json',layout);
put('shared.json',{layout:'Custom','frame.welcomed':'skipped','sidebar.width':248,'custom.plugins':{git:{enabled:false},files:{enabled:false},usage:{enabled:true},crew:{enabled:false},'vscode-remote':{enabled:true}}});
put('keys.json',{'global':{'ctrl-shift-p':'mod.open:custom-palette','ctrl-shift-k':'mod.open:custom-picker'}});
put('mods/custom-proof-note/mod.json',{place:'none'});
put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().size_full().p(24).bg('#303840').text_color('#eeeeee').child('Disposable Settings / palette proof · synthetic data · ${zoom*100}%').child(div().mt(16).text_color('#72d69c').child('Synthetic terminal · no process or live session')).child(div().mt(12).child('> command output remains behind the dialog'));}}`);
const fixture=`export const spaces=()=>[{id:'s1',name:'herdr-app',named:true,machine:null,active:true,color:'teal',tabs:[{id:'tab',name:'New tab',named:true,active:true}]}];
export const panes=()=>[];export const terminals=()=>[];export const focused=()=>null;export const agents=()=>[];export const machines=()=>[];
export const checking=()=>true;export async function exec(){throw Error('No live IO in native proof');}export const hc=exec;`;
for(const mod of fs.readdirSync(path.join(home,'mods'))){const dir=path.join(home,'mods',mod);if(!fs.existsSync(path.join(dir,'host.js')))continue;
 fs.renameSync(path.join(dir,'host.js'),path.join(dir,'native-host.js'));put(`mods/${mod}/fixture.js`,fixture);
 put(`mods/${mod}/host.js`,`export * from './native-host.js';export {spaces,panes,terminals,focused,agents,machines,checking,exec,hc} from './fixture.js';`);
}
// Skip background services, not production trigger rendering/handlers.
for(const [mod,body]of [['workspace-chrome',`init(p,cx){this.sidebarClosed=false;this.paletteTimer=null;} `],['workspace-status',`init(){}refreshBranch(){} render(){this.claudeAccount={available:()=>false,render:()=>null};return super.render();}`]]){
 const dir=`mods/custom-${mod}/`;put(dir+'production.js',fs.readFileSync(path.join(home,dir+'main.js'),'utf8'));
 put(dir+'main.js',`import Production from './production.js';export default class Fixture extends Production{${body}}`);
}
const proofSources={};
for(const mod of ['palette','picker']){const dir=`mods/custom-${mod}/`,source=fs.readFileSync(path.join(home,dir+'main.js'),'utf8');
 proofSources[mod]={main:sha(source),metadata:sha(fs.readFileSync(path.join(home,dir+'mod.json')))};
 const needle=mod==='palette'?".id('palette')":'.id("picker")';assert.ok(source.includes(needle));
 put(dir+'production.js',`import {setShared as proofSetShared} from './host.js';\n`+source.replace(needle,needle+`.on_mouse_move(e=>{proofSetShared('fixture.surface.${mod}',e.bounds);proofSetShared('fixture.search.${mod}',{query:this.${mod==='palette'?'query':'filter'},count:this.rows().length});proofSetShared('fixture.scroll.${mod}',{offset:this.listScroll.offset?.(),height:this.listHeight});})`));
 put(dir+'main.js',`import Production from './production.js';import {setShared,shared} from './host.js';export default class Fixture extends Production{init(p,cx){setShared('fixture.${mod}.opens',(shared('fixture.${mod}.opens')??0)+1);super.init(p,cx);}render(cx){return super.render(cx);}}`);
}
// Observe production trigger bounds without replacing handlers.
for(const [mod,needle,id]of [['workspace-status','.id("palette")','palette'],['workspace-chrome','.id(id).size(U.control)','search']]){
 const file=path.join(home,`mods/custom-${mod}/production.js`),source=fs.readFileSync(file,'utf8');assert.ok(source.includes(needle));
 fs.writeFileSync(file,source.replace(needle,needle+`.on_mouse_move(e=>setShared('fixture.trigger.${id}',e.bounds))`));
}
// Use the real Usage renderer/backdrop, but never start its collector or timers.
const usageDir='mods/custom-usage/';put(usageDir+'production.js',fs.readFileSync(path.join(home,usageDir+'main.js'),'utf8'));
put(usageDir+'main.js',`import Production from './production.js';export default class Fixture extends Production{init(p,cx){super.init(p,{focus_handle:()=>cx.focus_handle(),notify:()=>cx.notify(),spawn(){},timer:{every(){return{cancel(){}}}}});}}`);
const settingsDir='mods/custom-settings/';
put(settingsDir+'production.js',fs.readFileSync(path.join(home,settingsDir+'main.js'),'utf8'));
if(only==='settings'){
 const shared=JSON.parse(fs.readFileSync(path.join(home,'shared.json')));shared['custom.usage.local.preferences']={enabled:true,summary:true,automatic:true,automaticReset:true,remaining:true};put('shared.json',shared);
}
const settingsSection=section=>put(settingsDir+'main.js',`import Production from './production.js';export default class Fixture extends Production{init(p,cx){const frozen={focus_handle:()=>cx.focus_handle(),notify:()=>cx.notify(),spawn(){},timer:{after(){return{cancel(){}}},every(){return{cancel(){}}}}};super.init(p,frozen);this.section=${JSON.stringify(section)};this.person={};this.pluginTarget=this.section==='plugins'?'vscode-remote':null;this.pluginOpen['vscode-remote-settings']=true;this.pluginChecks['vscode-remote']={loading:false,items:[]};}loadPreviews(){} }`);
// Record actual native content bounds, not a second geometry implementation.
for(const [mod,needle]of [['settings','.id("settings")'],['usage',".id('usage-dialog')"]]){
 const file=path.join(home,`mods/custom-${mod}/production.js`),source=fs.readFileSync(file,'utf8');assert.ok(source.includes(needle));
 proofSources[mod]={main:sha(source),metadata:sha(fs.readFileSync(path.join(home,`mods/custom-${mod}/mod.json`)))};
 fs.writeFileSync(file,`import {setShared as proofSetShared} from './host.js';\n`+source.replace(needle,needle+`.on_mouse_move(e=>proofSetShared('fixture.surface.${mod}',e.bounds))`));
}
if(only==='triggers')settingsSection('look');
const pointer=path.join(root,'pointer.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key,[string]$Text)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int width,int height,uint flags);[StructLayout(LayoutKind.Sequential)]public struct P{public int X,Y;}[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,IntPtr p);[DllImport("kernel32.dll")]public static extern uint GetCurrentThreadId();[DllImport("user32.dll")]public static extern bool AttachThreadInput(uint a,uint b,bool f);[DllImport("user32.dll")]public static extern bool GetKeyboardState(byte[] s);[DllImport("user32.dll")]public static extern bool SetKeyboardState(byte[] s);}
'@
[void][Pointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0;$px=[int]($X*$scale);$py=[int]($Y*$scale);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);if($Action -eq 'click' -or $Action -eq 'down'){[void][Pointer]::PostMessage($w,0x0201,[IntPtr]1,$lp)};if($Action -eq 'click'){Start-Sleep -Milliseconds 40};if($Action -eq 'click' -or $Action -eq 'up'){[void][Pointer]::PostMessage($w,0x0202,[IntPtr]0,$lp)};if($Action -eq 'key'){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0)};if($Action -eq 'resize'){[void][Pointer]::SetWindowPos($w,[IntPtr]::Zero,0,0,[int]($X*$scale),[int]($Y*$scale),6)};if($Action -eq 'text'){foreach($ch in $Text.ToCharArray()){[void][Pointer]::PostMessage($w,0x0102,[IntPtr][int]$ch,[IntPtr]0)}};if($Action -eq 'erase'){for($i=0;$i -lt $Key;$i++){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]8,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]8,[IntPtr]0)}};if($Action -eq 'wheel'){$p=New-Object Pointer+P;$p.X=$px;$p.Y=$py;[void][Pointer]::ClientToScreen($w,[ref]$p);$wl=[IntPtr](($p.Y -shl 16) -bor ($p.X -band 65535));[void][Pointer]::PostMessage($w,0x020A,[IntPtr]($Key -shl 16),$wl)};if($Action -eq 'chord'){$at=[Pointer]::GetWindowThreadProcessId($w,[IntPtr]::Zero);$ct=[Pointer]::GetCurrentThreadId();if(![Pointer]::AttachThreadInput($ct,$at,$true)){throw 'Cannot attach disposable input thread'};$saved=New-Object byte[] 256;[void][Pointer]::GetKeyboardState($saved);$state=$saved.Clone();try{$state[17]=128;$state[16]=128;[void][Pointer]::SetKeyboardState($state);[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);Start-Sleep -Milliseconds 200}finally{[void][Pointer]::SetKeyboardState($saved);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::AttachThreadInput($ct,$at,$false)}};@{width=$r.Rt/$scale;height=$r.B/$scale;scale=$scale}|ConvertTo-Json -Compress`);
const fd=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={zoom,baseline,only,root,home,pid:child.pid,executableSha256:sha(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),proofSources,frames:[],results:{}};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push(name);};
const point=async(x,y,action='hover',key=0,text='')=>{const r=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key),...(text?['-Text',text]:[])],{encoding:'utf8',timeout:10000});await sleep(200);return JSON.parse(r);};
const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1.5,`${message}: ${actual} vs ${expected}`);
const measured=(mod,viewport)=>{
 const content=snapshot()['fixture.surface.'+mod];assert.ok(content,'Native surface bounds '+mod);
 const outer={x:content.x-zoom,y:content.y-zoom,width:content.width+2*zoom,height:content.height+2*zoom};
 const center={x:outer.x+outer.width/2,y:outer.y+outer.height/2},windowCenter={x:viewport.width/2,y:viewport.height/2};
 const result={content,outer,center,windowCenter,delta:{x:center.x-windowCenter.x,y:center.y-windowCenter.y}};
 near(center.x,windowCenter.x,mod+' horizontal center');
 if(!(baseline&&mod==='palette'))near(center.y,windowCenter.y,mod+' exact native vertical center');
 return result;
};
const observe=async(mod,viewport)=>{await point(viewport.width/2,baseline&&mod==='palette'?80*zoom:viewport.height/2);return measured(mod,viewport);};
const filtered=async(mod,viewport,initial,suffix='')=>{
 const x=viewport.width/2,y=initial.outer.y+(mod==='palette'?28:75)*zoom;
 await point(x,y,'click');const frames={};
 const initialSearch=snapshot()['fixture.search.'+mod];assert.equal(initialSearch.query,'');
 for(const [name,query]of [['short',mod==='palette'?'Settings':'herdr-app'],['empty','zzzzzzzz']]){
  await point(x,y,'text',0,query);await sleep(250);await point(x,y);const value=measured(mod,viewport);
  assert.deepEqual(value.outer,initial.outer,mod+' stable '+name+' bounds');
  const search=snapshot()['fixture.search.'+mod];assert.equal(search.query,query,'Real native text input '+mod);if(name==='empty')assert.equal(search.count,0,'Empty native result list '+mod);
  else assert.ok(search.count>0&&search.count<initialSearch.count,'Short native result list '+mod);
  capture(mod+suffix+'-filtered-'+name);frames[name]={search,...value};await point(x,y,'erase',query.length);await sleep(200);
 }
 await point(x,y);frames.cleared={...measured(mod,viewport),search:snapshot()['fixture.search.'+mod]};assert.equal(frames.cleared.search.query,'','Native query cleared '+mod);capture(mod+suffix+'-filtered-cleared');
 assert.deepEqual(frames.cleared.outer,initial.outer,mod+' stable cleared bounds');
 return frames;
};
const status=()=>JSON.parse(app(['status']));
try{
 await sleep(3500);await point(1280,1000,'resize');await sleep(300);const viewport=await point(5,5);receipt.viewport=viewport;capture('initial');
 if(only==='triggers')for(const [mod,x,y]of [['palette',viewport.width-40*zoom,viewport.height-18*zoom],['picker',198*zoom,20*zoom]]){
  const id=mod==='palette'?'palette':'search';await point(x,y);const b=snapshot()['fixture.trigger.'+id];assert.ok(b,'Trigger bounds '+id);const click=action=>point(b.x+b.width/2,b.y+b.height/2,action);
  await click('click');await sleep(500);const opened=status();assert.ok(opened.overlays.includes('custom-'+mod));
  // The actual search field must remain clickable inside the native dialog.
  const geometry=await observe(mod,viewport),surface=geometry.content;
  await point(viewport.width/2,geometry.outer.y+(mod==='palette'?28:75)*zoom,'click');
  assert.ok(status().overlays.includes('custom-'+mod),'Inside click retains '+mod);
  if(mod==='palette'){near(geometry.outer.width,620*zoom,'Palette width');near(geometry.outer.height,410*zoom,'Palette height');if(baseline)near(geometry.outer.y,60*zoom,'Previous palette top');}
  capture(mod+'-open');const search=await filtered(mod,viewport,geometry);
  await click('down');capture(mod+'-repeat-down');const afterDown=status();await click('up');await sleep(400);capture(mod+'-repeat-up');const afterUp=status();
  receipt.results[mod]={trigger:b,surface,geometry,search,opened:opened.overlays,afterDown:afterDown.overlays,afterUp:afterUp.overlays,observed:snapshot()};
  if(!baseline)assert.ok(!afterUp.overlays.includes('custom-'+mod),'Second click closes '+mod);
  app(['do','overlay.close']);
  const checks=receipt.results[mod].checks={};
  for(const how of ['repeat','outside','escape']){
   await click('click');await sleep(250);assert.ok(status().overlays.includes('custom-'+mod),'Independent reopen '+mod);capture(mod+'-reopen-'+how);
   const opens=snapshot()['fixture.'+mod+'.opens'];
   if(how==='repeat')await click('click');else await point(viewport.width*.9,viewport.height*.9,how==='escape'?'key':'click',how==='escape'?27:0);
   await sleep(250);capture(mod+'-'+how+'-closed');checks[how]={closed:!status().overlays.includes('custom-'+mod),opensBefore:opens,opensAfter:snapshot()['fixture.'+mod+'.opens']};
   if(!baseline){assert.ok(checks[how].closed,how+' closes '+mod);assert.equal(checks[how].opensAfter,opens,'No replacement overlay/flicker '+mod);}
   app(['do','overlay.close']);
  }
  const key=mod==='palette'?80:75;
  await point(5,5,'chord',key);await sleep(300);capture(mod+'-shortcut-open');checks.shortcutOpened=status().overlays.includes('custom-'+mod);
  await point(5,5,'chord',key);await sleep(300);capture(mod+'-shortcut-closed');checks.shortcutClosed=!status().overlays.includes('custom-'+mod);
  assert.ok(checks.shortcutOpened&&checks.shortcutClosed,'Repeated native shortcut toggles '+mod);
 }
 if(only==='settings')for(const section of ['usage','plugins','look','spaces']){
  settingsSection(section);await sleep(300);app(['do','mod.open','--name','custom-settings']);await sleep(1000);if(section==='look'){await point(viewport.width*.65,viewport.height*.55,'wheel',-1200);await sleep(500);}capture(section);const s=status();assert.ok(s.overlays.includes('custom-settings'));assert.deepEqual(s.errors,[],'Native Settings '+section);receipt.results[section]=s;app(['do','overlay.close']);await sleep(300);
 }
 if(only==='triggers'){
  for(const mod of ['settings','usage']){
   app(['do','mod.open','--name','custom-'+mod]);await sleep(800);const geometry=await observe(mod,viewport);capture(mod+'-open');
   receipt.results[mod]={...status(),geometry};assert.ok(receipt.results[mod].overlays.includes('custom-'+mod));assert.deepEqual(receipt.results[mod].errors,[]);
   app(['do','overlay.close']);await sleep(250);
  }
  if(!baseline){
   await point(1280,480,'resize');await sleep(300);const small=await point(5,5);
   app(['do','mod.open','--name','custom-palette']);await sleep(500);const geometry=await observe('palette',small);capture('palette-small');
   assert.ok(geometry.outer.height<=small.height*.85+1.5,'Native 85% height cap');assert.ok(geometry.outer.height>57*zoom,'Search header leaves results space');
   receipt.results.small={viewport:small,geometry,search:await filtered('palette',small,geometry,'-small')};
   const wheelY=geometry.outer.y+150*zoom;await point(small.width/2,wheelY,'wheel',-120);await point(small.width/2,wheelY);capture('palette-small-scrolled');
   receipt.results.small.scroll=snapshot()['fixture.scroll.palette'];assert.ok(Math.abs(receipt.results.small.scroll.offset?.y)>0,'Constrained palette results really scroll');app(['do','overlay.close']);
  }
 }
 if(only==='triggers'){
  const pixels=path.join(root,'pixels.ps1');fs.writeFileSync(pixels,`param([string]$Root)\nAdd-Type -AssemblyName System.Drawing\n$result=@{}\nforeach($name in @('initial','palette-open','picker-open','settings-open','usage-open')){\n $im=[Drawing.Bitmap]::new((Join-Path $Root ($name+'.png')))\n try{$values=@();foreach($p in @(@(($im.Width-32),[int]($im.Height/2)),@(32,400),@(($im.Width-300),36))){$c=$im.GetPixel($p[0],$p[1]);$values+=('#{0:X2}{1:X2}{2:X2}' -f $c.R,$c.G,$c.B)};$result[$name]=$values}finally{$im.Dispose()}\n}\n$result|ConvertTo-Json -Compress\n`);
  receipt.backdropSamples=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pixels,'-Root',root],{encoding:'utf8',timeout:15000}));
  for(const name of ['palette-open','picker-open','usage-open'])assert.deepEqual(receipt.backdropSamples[name],receipt.backdropSamples['settings-open'],'Shared native dimming '+name);
  assert.notDeepEqual(receipt.backdropSamples['initial'],receipt.backdropSamples['palette-open'],'Native dimming differs from unobscured window');
 }
 receipt.status=status();receipt.passed=!receipt.status.errors?.length;
}catch(e){receipt.error=String(e.stack??e);}
finally{try{capture('final');}catch{}try{app(['do','app.quit']);}catch{}await sleep(800);if(child.exitCode===null){child.kill();await sleep(500);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));}
console.log(JSON.stringify(receipt,null,2));if(receipt.error||!receipt.passed)process.exitCode=1;
