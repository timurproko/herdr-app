// Opt-in Windows proof: production footer components, Usage summary and Settings.
// Only topology, enrollment facts and Settings background work are synthetic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null),hoverRelease=process.argv.includes('--hover-release');
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`${baseline?'before':'after'}-${Math.round(zoom*100)}-`)),home=path.join(root,'home'),control=path.join(root,'control');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`enrollment-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-enrollment',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[key];
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(name,value)=>{const file=path.join(home,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
deploy(build().output,home,{repair:false});
const sourceHashes={};
// Baseline uses its actual component bytes, not a reconstruction of the old card.
for(const [mod,files]of Object.entries({'custom-changes':{'main.js':'src/plugins/git/mod/main.js','enrollment-picker.js':'src/plugins/git/mod/enrollment-picker.js','panel-kit.js':'src/ui/panel-kit.js','choice-menu.js':'src/ui/choice-menu.js','ui.js':'src/ui/ui.js'},'custom-usage':{'main.js':'src/plugins/usage/mod/main.js','panel-kit.js':'src/ui/panel-kit.js','ui.js':'src/ui/ui.js'}}))for(const [dest,src]of Object.entries(files)){
 const code=baseline?execFileSync('git',['show',`${baseline}:${src}`],{encoding:'utf8'}):fs.readFileSync(path.join(project,src),'utf8');put(`mods/${mod}/${dest}`,code);sourceHashes[mod+'/'+dest]=sha(code);
}
const pin=JSON.stringify(['fixture-quota','weekly']),now=Date.now();
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'EnrollmentProof','frame.welcomed':'skipped','custom.plugins':{git:{enabled:true},files:{enabled:false},usage:{enabled:true},crew:{enabled:false}},
 'custom.usage.local.preferences':{enabled:true,summary:true,remaining:true,pins:[pin]},
 'custom.usage.local.cache':{version:5,at:now,loading:false,reports:[{id:'fixture-quota',sourceLabel:'Codex',checkedAt:now,fetchedAt:new Date(now).toISOString(),report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:18}]}}]}});
put('layouts/EnrollmentProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'sidebar',type:'block',size:{px:260},content:{mod:'custom-usage',props:{summary:true}}},{id:'note',type:'block',content:{mod:'custom-proof-note'}},{id:'git-proof',type:'block',size:{px:390},content:{mod:'custom-changes'}}]});
put('mods/custom-proof-note/mod.json',{place:'none'});put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().size_full().p(24).bg('#303840').text_color('#eeeeee').child('Disposable footer proof · ${zoom*100}%').child(div().mt(16).child('Synthetic repositories and quotas; no terminals or network.'));}}`);
for(const mod of ['custom-changes','custom-usage']){
 fs.renameSync(path.join(home,'mods',mod,'main.js'),path.join(home,'mods',mod,'production.js'));
 // Bounds/size observation only; no replacement click/focus/hover ownership.
 const observe=`.on_size_change(size=>proofSet('fixture.row.'+id,size)).on_mouse_move(e=>proofSet('fixture.bounds.'+id,e.bounds))`;
 for(const name of ['panel-kit.js','ui.js']){const f=path.join(home,'mods',mod,name);let code=fs.readFileSync(f,'utf8');
  if(name==='panel-kit.js')code=code.replace('return div().id(id).flex().w_full()',`return div().id(id)${observe}.flex().w_full()`);
  else code=code.replace('return div().id(id).flex().h(U.control).px(PILL.inset)',`return div().id(id)${observe}.flex().h(U.control).px(PILL.inset)`);
  put(`mods/${mod}/${name}`,`import {setShared as proofSet} from './host.js';\n`+code);
 }
}
// Usage has a baseline inline trigger; observe it without altering its skin.
let usage=fs.readFileSync(path.join(home,'mods/custom-usage/production.js'),'utf8');
usage=usage.replaceAll(".id('usage-summary-open')",".id('usage-summary-open').on_size_change(size=>proofSet('fixture.row.usage-summary-open',size)).on_mouse_move(e=>proofSet('fixture.bounds.usage-summary-open',e.bounds))");
usage=usage.replace('.on_size_change((size,cx)=>{const width=size.width/zoom;if(Number.isFinite(width)&&Math.abs(width-(this.summaryWidth',".on_size_change((size,cx)=>{proofSet('fixture.row.usage-summary-open',size);const width=size.width/zoom;if(Number.isFinite(width)&&Math.abs(width-(this.summaryWidth");
if(hoverRelease)usage=usage.replace("sidebarFooterRow(t,{id:'usage-summary-open',label})","sidebarFooterRow(t,{id:'usage-summary-open',label}).track_focus(this.footerProofFocus).tab_index(0)")
  .replaceAll(".on_mouse_down('left',(_e,cx)=>cx.stop_propagation())",".on_mouse_down('left',(_e,cx)=>{cx.stop_propagation();this.footerProofFocus.focus();})");
put('mods/custom-usage/production.js',`import {setShared as proofSet} from './host.js';\n`+usage);
put('mods/custom-usage/main.js',`import Production from './production.js';import {div} from 'gpui-kit';import {theme} from './host.js';export default class Fixture extends Production{init(p,cx){this.footerProofFocus=cx.focus_handle();}close(){}render(){const t=theme();return div().size_full().flex().flex_col().bg(t.surface).text_color(t.foreground).child(div().p(14).child('Spaces')).child(div().p(14).child('This computer')).child(div().flex_1()).child(div().h(36).flex_none().child(this.summary(t)));}}`);
fs.renameSync(path.join(home,'mods/custom-changes/host.js'),path.join(home,'mods/custom-changes/native-host.js'));
put('mods/custom-changes/fixture.js',`import {setShared,openOverlay as nativeOpen} from './native-host.js';export const state={mode:'ordinary',revision:0};export const context={kind:'tasks',scope:'fixture-home',parent:'coordinator',stale:false,links:[]};export const spaces=()=>[{id:state.mode,machine:null,active:true,tabs:[{id:'tab',active:true}]}];export const panes=()=>[{pane:'pane',tab:'tab',terminal:'owner',cwd:'/fixture',app:'shell'}];export const terminals=()=>[{address:'owner',state:'live',labels:{}}];export const focused=()=>({space:state.mode,tab:'tab',terminal:'owner',pane:'pane',cwd:'/fixture'});export const openOverlay=spec=>{setShared('fixture.opened',spec);return nativeOpen(spec);};`);
put('mods/custom-changes/host.js',`export * from './native-host.js';export {spaces,panes,terminals,focused,openOverlay} from './fixture.js';export const agents=()=>[];export const machines=()=>[];export const exec=()=>{throw Error('No live IO');};export const run=exec;export const props=()=>({});export const layout=()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]});`);
fs.renameSync(path.join(home,'mods/custom-changes/plugins.js'),path.join(home,'mods/custom-changes/native-plugins.js'));
put('mods/custom-changes/plugins.js',`export * from './native-plugins.js';import {state,context} from './fixture.js';export const pluginPullPresentations=groups=>Object.fromEntries(groups.map(s=>[s,state.mode==='coordinator'?context:null]));export const pluginPullRevisions=()=>0;export const pluginEvent=()=>{};`);
put('mods/custom-changes/main.js',`import Production from './production.js';import {EnrollmentPicker} from './enrollment-picker.js';import {div} from 'gpui-kit';import {theme,readTextFile,setShared} from './host.js';import {openSettings} from './settings-dialog.js';import {state,context} from './fixture.js';
export default class Fixture extends Production{init(p,cx){this.resetRepository();EnrollmentPicker.bindKeys?.(cx);this.enrollmentFocus=cx.focus_handle();this.enrollmentTriggerFocus=cx.focus_handle();this.start=cx.focus_handle();this.start.focus();this.repo={name:'fixture/repo'};this.context=JSON.stringify(['/fixture',null]);this.aggregate={context,frameContext:()=>context,repositories:()=>['fixture/repo','fixture/second']};this.notices={presentation:()=>({choices:['fixture/repo','fixture/second'],key:'confirmed'}),configuration:()=>({scope:'confirmed'})};this.enrollmentPicker=new EnrollmentPicker({focus:this.enrollmentFocus,triggerFocus:this.enrollmentTriggerFocus,current:()=>this.enrollmentPresentation(),onChoose:repository=>openSettings({section:'plugins',plugin:'git',pluginSection:'repository',pluginSearch:repository})});cx.timer.every(80,cx=>cx.spawn(async view=>{const command=JSON.parse(await readTextFile(${JSON.stringify(control)}));if(command.revision!==state.revision){Object.assign(state,command);this.context=state.mode==='coordinator'?'tasks:fixture-home':JSON.stringify(['/fixture',null]);this.enrollmentPicker.stop();this.start.focus();view.notify();}setShared('fixture.state',{mode:state.mode,revision:state.revision,open:Boolean(this.enrollmentPicker.opening),index:this.enrollmentPicker.index,triggerFocused:this.enrollmentTriggerFocus.is_focused(),menuFocused:this.enrollmentFocus.is_focused(),frameKey:this.enrollmentPresentation(this.captureInput())?.key,liveKey:this.enrollmentPresentation()?.key});}));}
close(){this.enrollmentPicker.stop();}shown(){return true;}render(cx){const t=theme();this.agentPresentation=this.captureInput();const footer=state.mode==='coordinator'?this.enrollmentPicker.render(t,this.enrollmentPresentation(this.agentPresentation),${zoom}):this.liveCIInfo(t,'repository');this.agentPresentation=null;return div().size_full().flex().flex_col().bg(t.background).text_color(t.foreground).text_size(13).border_1().border_color(t.border).child(div().h(32).p(8).child('Git')).child(div().h(32).p(8).child('Open       Closed')).child(div().p(8).child('fixture/repo')).child(div().p(16).child('Synthetic pull request')).child(div().id('proof-start').size(1).tab_index(0).track_focus(this.start)).child(div().flex_1()).child(div().w_full().flex_none().on_size_change(size=>setShared('fixture.footer',size)).on_mouse_move(e=>setShared('fixture.footerBounds',e.bounds)).child(footer));}}
`);
// Real Settings declaration/renderer; all background work is suppressed, not dispatched.
fs.renameSync(path.join(home,'mods/custom-settings/main.js'),path.join(home,'mods/custom-settings/production.js'));
put('mods/custom-settings/main.js',`import Production from './production.js';import {setShared,props} from './host.js';import {pluginById} from './plugins.js';export default class Fixture extends Production{init(p,cx){const frozen={focus_handle:()=>cx.focus_handle(),notify:()=>cx.notify(),spawn(){},timer:{after(){return{cancel(){}}},every(){return{cancel(){}}}}};super.init(p,frozen);if(this.listPicker)Object.assign(this.listPicker,{loading:false,items:[{id:'fixture/repo',label:'fixture/repo'},{id:'fixture/second',label:'fixture/second'}]});this.pluginChecks.git={loading:false,items:[{...pluginById('git').prerequisites.find(p=>p.id==='repository'),status:'ready',usable:true,rows:[]}]};cx.timer.after(100,()=>setShared('fixture.settings',{props:props(),section:this.section,plugin:this.pluginTarget,expanded:this.pluginOpen['git-repository'],search:this.pluginSearches['git:repository']?.value(),picker:this.listPicker?.key}));}loadPreviews(){}}`);
const pointer=path.join(root,'pointer.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[StructLayout(LayoutKind.Sequential)]public struct P{public int X,Y;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);[DllImport("user32.dll")]public static extern bool GetCursorPos(out P p);[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr after,int x,int y,int width,int height,uint flags);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(P p);[DllImport("user32.dll")]public static extern bool ScreenToClient(IntPtr h,ref P p);[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport("kernel32.dll")]public static extern uint GetCurrentThreadId();[DllImport("user32.dll")]public static extern bool AttachThreadInput(uint a,uint b,bool on);}
'@
[void][Pointer]::SetProcessDPIAware();if($Action -eq 'restore'){[void][Pointer]::SetCursorPos([int]$X,[int]$Y);@{restored=$true}|ConvertTo-Json -Compress;exit};$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Owned disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0;$old=New-Object Pointer+P;[void][Pointer]::GetCursorPos([ref]$old);if($Action -eq 'resize'){[void][Pointer]::SetWindowPos($w,[IntPtr]::Zero,0,0,[int]($X*$scale),[int]($Y*$scale),6)}else{$px=[int]($X*$scale);$py=[int]($Y*$scale);$p=New-Object Pointer+P;$p.X=$px;$p.Y=$py;[void][Pointer]::ClientToScreen($w,[ref]$p);if($Action -eq 'activate'){$fg=[Pointer]::GetForegroundWindow();$fp=0;$ft=[Pointer]::GetWindowThreadProcessId($fg,[ref]$fp);$self=[Pointer]::GetCurrentThreadId();$attached=[Pointer]::AttachThreadInput($self,$ft,$true);try{[void][Pointer]::SetForegroundWindow($w)}finally{if($attached){[void][Pointer]::AttachThreadInput($self,$ft,$false)}}};if($Action -ne 'key'){[void][Pointer]::SetForegroundWindow($w);[void][Pointer]::SetCursorPos($p.X,$p.Y)};$target=[Pointer]::WindowFromPoint($p);$owner=0;[void][Pointer]::GetWindowThreadProcessId($target,[ref]$owner);if($owner -eq $AppPid){$w=$target;[void][Pointer]::ScreenToClient($w,[ref]$p);$px=$p.X;$py=$p.Y}elseif($Action -ne 'key'){throw 'Pointer did not reach the owned disposable window'};if($Action -eq 'key'){$foreground=[Pointer]::GetForegroundWindow();$owner=0;[void][Pointer]::GetWindowThreadProcessId($foreground,[ref]$owner);if($owner -eq $AppPid){$w=$foreground}else{$w=(Get-Process -Id $AppPid).MainWindowHandle};$targetOwner=0;[void][Pointer]::GetWindowThreadProcessId($w,[ref]$targetOwner);if($targetOwner -ne $AppPid){throw 'Keyboard target is not the owned disposable process'}};$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));if($Action -ne 'key'){[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp)};if($Action -eq 'click'){[void][Pointer]::PostMessage($w,0x0201,[IntPtr]1,$lp);Start-Sleep -Milliseconds 40;[void][Pointer]::PostMessage($w,0x0202,[IntPtr]0,$lp)};if($Action -eq 'key'){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0)}};@{width=$r.Rt/$scale;height=$r.B/$scale;scale=$scale;originalX=$old.X;originalY=$old.Y;target=$w.ToInt64();foreground=([Pointer]::GetForegroundWindow()).ToInt64()}|ConvertTo-Json -Compress`);
fs.writeFileSync(control,JSON.stringify({mode:'ordinary',revision:1}));const logfile=path.join(root,'app.log'),fd=fs.openSync(logfile,'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const receipt={zoom,baseline,hoverRelease,home,pid:child.pid,executableSha256:sha(fs.readFileSync(appBin)),sourceHashes,frames:[],inputs:[],synthetic:true,interaction:'Actual OS pointer hover plus targeted Win32 click/Tab/Enter/Space messages; no live IO'};
let original,viewport,revision=1;
const point=async(x,y,action='hover',key=0)=>{const r=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key)],{encoding:'utf8',timeout:10000}));original??=r;receipt.inputs.push({x,y,action,key,...r});await sleep(250);return r;};
const wait=async(fn,label)=>{for(let n=0;n<150;n++){await sleep(100);assert.equal(child.exitCode,null);if(fn())return;}throw Error('Timed out '+label+' '+JSON.stringify(snapshot()['fixture.state']));};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push({name,state:snapshot()['fixture.state'],footer:snapshot()['fixture.footer'],rows:Object.fromEntries(Object.entries(snapshot()).filter(([k])=>k.startsWith('fixture.row.'))),bounds:Object.fromEntries(Object.entries(snapshot()).filter(([k])=>k.startsWith('fixture.bounds.'))),settings:snapshot()['fixture.settings']});};
const mode=async value=>{fs.writeFileSync(control,JSON.stringify({mode:value,revision:++revision}));await wait(()=>snapshot()['fixture.state']?.revision===revision,'mode '+value);};
const close=async()=>{for(let n=0;n<4;n++){try{app(['do','overlay.close']);}catch{}await sleep(350);if(!JSON.parse(app(['status'])).overlays.includes('custom-settings'))return;}throw Error('Settings did not close');};
const pixel=(name,box)=>{
 const script=path.join(root,'pixel.ps1');
 if(!fs.existsSync(script))fs.writeFileSync(script,`param([string]$File,[int]$X,[int]$Y)\nAdd-Type -AssemblyName System.Drawing\n$i=[Drawing.Bitmap]::FromFile($File);try{$p=$i.GetPixel($X,$Y);@($p.R,$p.G,$p.B)|ConvertTo-Json -Compress}finally{$i.Dispose()}`);
 return JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',script,'-File',path.join(root,name+'.png'),'-X',String(Math.round((box.x+box.width-24*zoom)*viewport.scale)),'-Y',String(Math.round((box.y+box.height/2)*viewport.scale))],{encoding:'utf8',timeout:10000}));
};
try{
 await wait(()=>snapshot()['fixture.state']?.revision===1,'startup');await point(1280,820,'resize');viewport=await point(400,200);receipt.viewport=viewport;
 for(const value of ['ordinary','coordinator']){
  await mode(value);await point(viewport.width*.5,200);capture(value+'-idle');
  const x=viewport.width-120*zoom,y=viewport.height-18*zoom;
  await point(100*zoom,y);capture(value+'-usage-hover');await point(x,y);capture(value+'-hover');
  assert.ok(snapshot()['fixture.footerBounds'],'Pointer reached the footer');
  if(hoverRelease){
   const bounds=snapshot()[`fixture.bounds.${value==='coordinator'?'git-enrollment':'git-live-ci-title'}`],idle=pixel(value+'-idle',bounds),hover=pixel(value+'-hover',bounds);
   receipt.hoverCases??=[];
   if(value==='ordinary'){
    const usageBounds=snapshot()['fixture.bounds.usage-summary-open'];
    await point(100*zoom,y,'click');await sleep(300);capture('usage-clicked');await close();await point(viewport.width*.5,200);capture('usage-closed-away');
    const rgb=pixel('usage-closed-away',usageBounds),rest=pixel(value+'-idle',usageBounds);receipt.hoverCases.push({row:'usage',route:'click/close/pointer-away',idle:rest,closed:rgb});
    if(!baseline)assert.deepEqual(rgb,rest,'Usage focus must not persist as background after click/close/leave');
    continue;
   }
   for(const route of ['toggle','escape','outside','choose']){
    await point(x,y,'click');await wait(()=>snapshot()['fixture.state']?.open,'hover-release open '+route);await point(viewport.width*.5,200);capture('coordinator-'+route+'-open-away');
    assert.deepEqual(pixel('coordinator-'+route+'-open-away',bounds),hover,'Open anchor stays highlighted while pointer is away');
    if(route==='toggle')await point(x,y,'click');
    else if(route==='escape')await point(viewport.width*.5,200,'key',27);
    else if(route==='outside')await point(viewport.width*.5,200,'click');
    else{await point(viewport.width-350*zoom,viewport.height-82*zoom,'click');await wait(()=>JSON.parse(app(['status'])).overlays.includes('custom-settings'),'choose opens Settings');await close();}
    await wait(()=>!snapshot()['fixture.state']?.open,'hover-release closed '+route);await point(viewport.width*.5,200);capture('coordinator-'+route+'-closed-away');
    const rgb=pixel('coordinator-'+route+'-closed-away',bounds),state=snapshot()['fixture.state'];receipt.hoverCases.push({row:'coordinator',route,idle,hover,closed:rgb,triggerFocused:state.triggerFocused});
    if(!baseline)assert.deepEqual(rgb,idle,'Closed anchor immediately clears after '+route+' despite retained focus');
    else if(route==='toggle')assert.notDeepEqual(rgb,idle,'Reproduce focus-only hover after toggle close and pointer leave');
   }
   continue;
  }
  await point(x,y,'click');await sleep(400);capture(value+'-clicked');
  if(baseline){if(value==='coordinator'){const state=snapshot()['fixture.state'];assert.notEqual(state.frameKey,state.liveKey,'Reproduce pre-fix coordinator identity mismatch');assert.equal(state.open,false,'Old coordinator rejects its own opener');}await close();continue;}
  if(value==='coordinator'){
   await wait(()=>snapshot()['fixture.state']?.open,'coordinator menu');capture(value+'-menu');
   // The popup is above the footer; the first row is two rows (plus menu padding/gap) above it.
   await point(viewport.width-350*zoom,viewport.height-82*zoom,'click');
  }
  await wait(()=>snapshot()['fixture.settings']?.props?.pluginSearch==='fixture/repo' && snapshot()['fixture.settings']?.props?.settingsOpening===snapshot()['fixture.opened']?.props?.settingsOpening && JSON.parse(app(['status'])).overlays.includes('custom-settings'),'filtered Git Settings');
  const settings=snapshot()['fixture.settings'];assert.equal(settings.plugin,'git');assert.equal(settings.section,'plugins');assert.equal(settings.expanded,true);assert.equal(settings.search,'fixture/repo');assert.equal(settings.picker,'git:repository');capture(value+'-settings');await close();
  // Reset focus to the fixture's preceding Tab target; native Tab must reach the row.
  for(const key of [13,32]){
   await point(viewport.width*.5,200,'activate');await mode(value);await point(viewport.width*.5,200,'key',9);await wait(()=>snapshot()['fixture.state']?.triggerFocused,'Native Tab reaches the full row');capture(value+'-tab-'+key);await point(viewport.width*.5,200,'key',key);
   if(value==='coordinator'){
    await wait(()=>snapshot()['fixture.state']?.open,'keyboard coordinator menu');capture(value+'-keyboard-menu-'+key);
    await point(viewport.width*.5,200,'key',40);await wait(()=>snapshot()['fixture.state']?.index===1,'native Down chooses second repository');
    await point(viewport.width*.5,200,'key',38);await wait(()=>snapshot()['fixture.state']?.index===0,'native Up chooses first repository');
    await point(viewport.width*.5,200,'key',13);
   }
   await wait(()=>JSON.parse(app(['status'])).overlays.includes('custom-settings'),'keyboard Settings');capture(value+'-keyboard-'+key);await close();
  }
 }
 if(!baseline){const row=receipt.frames.find(f=>f.name==='ordinary-idle').rows;assert.equal(row['fixture.row.git-live-ci-title'].height,row['fixture.row.usage-summary-open'].height,'Actual native row heights match');assert.ok(Math.abs(row['fixture.row.git-live-ci-title'].height-28*zoom)<=.6);
  const frame=receipt.frames.find(f=>f.name==='coordinator-idle'),coordinator=frame.rows;assert.equal(coordinator['fixture.row.git-enrollment'].height,row['fixture.row.usage-summary-open'].height);assert.equal(coordinator['fixture.row.git-enrollment'].width,row['fixture.row.git-live-ci-title'].width,'Ordinary and coordinator fill the same native content width');assert.ok(Math.abs(coordinator['fixture.row.git-enrollment'].width-(frame.footer.width-14*zoom))<=.6,'Full content width uses the actual native panel, including border rounding');}
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(logfile,'utf8'),/render failed|previous render did not complete|child\(value\) expects/);
}finally{
 if(original)try{receipt.pointerRestored=(await point(original.originalX,original.originalY,'restore')).restored===true;}catch{}
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(receipt.coreStop.stopped,true);if(original)assert.equal(receipt.pointerRestored,true);
}
console.log(JSON.stringify({root,stopped:receipt.stopped,coreStop:receipt.coreStop,frames:receipt.frames.map(f=>f.name)},null,2));
