// Opt-in Windows native proof of the shared menu-trigger pattern: trigger-to-menu gap,
// content-sized width, same-trigger close, outside/Escape close, non-overlap, the collapsed
// rail's centre axis and the + menu's Start Crew states. Production renderers and native
// Popover; synthetic spaces/agents/profiles only. No terminals, credentials or live reads.
// HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/menu-trigger-native.mjs --run --zoom 1|1.3 [--rail] --output <outside>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),rail=process.argv.includes('--rail');
const startPage=process.argv.includes('--start-page'),updatePage=process.argv.includes('--updates'),remote=process.argv.includes('--remote'),baseline=arg('--baseline',null),realPointer=process.argv.includes('--real-pointer');
const agentsSpacing=process.argv.includes('--agents-spacing');
// `--only a,b` runs just those cases (e.g. plus, start-crew, rail-footer-menu) to rerun a single failure.
const only=arg('--only',null)?.split(','),wanted=name=>!only||only.includes(name);
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
const archiveSha256=sha(fs.readFileSync(archive));
assert.equal(archiveSha256,'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});
const root=fs.mkdtempSync(path.join(output,`${rail?'rail':'wide'}-z${zoom}-`)),home=path.join(root,'h');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`menu-trigger-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-menu-trigger',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
// Compare the shared inline-action skin against a source baseline without altering source.
if(baseline)for(const mod of fs.readdirSync(path.join(home,'mods')))for(const [name,source]of [['ui.js','src/ui/ui.js'],...(updatePage?['plugins-update-model.js','customization-update-model.js'].map(name=>[name,`src/shared/${name}`]):[])]){const file=path.join(home,'mods',mod,name);if(fs.existsSync(file))fs.writeFileSync(file,execFileSync('git',['show',`${baseline}:${source}`],{encoding:'utf8'}));}
if(baseline&&agentsSpacing)put('mods/custom-agents/main.js',execFileSync('git',['show',`${baseline}:src/features/agents/main.js`],{encoding:'utf8'}));
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
// The production Custom layout, with the terminal pane replaced by a static note: no terminals.
const layout=JSON.parse(fs.readFileSync(path.join(home,'layouts/Custom.json'),'utf8'));
const walk=(n,f)=>{f(n);for(const c of n.children??[])walk(c,f);};
walk(layout,n=>{if(n.id==='sidebar')n.size={px:rail?44:248};if(n.id==='main'){n.content={mod:startPage?'custom-space-start':updatePage?'custom-settings':'custom-proof-note'};delete n.floating;}if(n.id==='panel-body')n.active='changes';});
put('layouts/MenuTriggerProof.json',layout);
put('shared.json',{layout:'MenuTriggerProof','frame.welcomed':'skipped','agents.sort':'grouped','sidebar.width':248,
 'custom.plugins':{git:{enabled:true},files:{enabled:true},usage:{enabled:false},crew:{enabled:false}}});
put('mods/custom-proof-note/mod.json',{place:'none'});
for(const file of ['host.js','compatibility.js','exec-admission.js','exec-clock.js'])put('mods/custom-proof-note/'+file,fs.readFileSync(path.join(home,'mods/custom-new-menu',file),'utf8'));
put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().size_full().p(24).child('Disposable menu trigger proof · synthetic data · ${zoom*100}%');}}`);
const fixture=`export const spaces=()=>[{id:'s1',name:'coordinator',named:true,machine:null,active:true,color:'teal',tabs:[{id:'tab',active:true}]},{id:'s2',name:'herdr-app',named:true,machine:null,color:'teal',tabs:[]}];
export const panes=()=>[];export const terminals=()=>[];export const focused=()=>({space:'s1',tab:'tab'});
export const agents=()=>[{address:'a1',space:'s1',space_name:'coordinator',pane:'p1',title:'Synthetic agent',program:{key:'claude',name:'Claude Code'},status:'idle',pinned:false,seq:0},{address:'a2',space:'s2',space_name:'herdr-app',pane:'p2',title:'Second agent',program:{key:'a1',name:'A1'},status:'working',pinned:false,seq:1}];
export async function exec(command){throw Error('No live IO: '+command);}
`;
// Observations only: trigger/menu bounds from the shared dropdown; production Popover and handlers.
const observe=dir=>{
 const file=path.join(dir,'ui.js');if(!fs.existsSync(file))return;
 let ui=fs.readFileSync(file,'utf8');
 ui=`import {setShared as __observe} from './host.js';\n`+ui.replace("  // Native anchoring already selects the appropriate trigger edge.","  trigger.on_mouse_move(e=>__observe('fixture.trigger.'+id,{...e.bounds,at:Date.now(),open}));\n  if(open&&content&&content.on_mouse_move)content.on_mouse_move(e=>__observe('fixture.menu.'+id,{...e.bounds,at:Date.now()}));\n  // Native anchoring already selects the appropriate trigger edge.");
 assert.ok(ui.includes('fixture.menu.'),'Observation patch applied '+dir);fs.writeFileSync(file,ui);
};
for(const mod of fs.readdirSync(path.join(home,'mods'))){
 const dir=path.join(home,'mods',mod);if(!fs.existsSync(path.join(dir,'host.js'))||mod==='custom-proof-note')continue;
 observe(dir);
 if(['custom-spaces','custom-agents','custom-tabs',...(startPage?['custom-space-start']:[])].includes(mod)){
  fs.renameSync(path.join(dir,'host.js'),path.join(dir,'native-host.js'));put(`mods/${mod}/fixture.js`,fixture);
  put(`mods/${mod}/host.js`,`export * from './native-host.js';export {exec,spaces,panes,terminals,focused,agents} from './fixture.js';export const machines=()=>[];export const hc=async()=>({code:1,stdout:''});export const run=()=>{throw Error('No native mutation');};export const setAgentOrder=()=>{};`);
  // ui.js imports './host.js' for observation; keep it resolving to the native host.
  const ui=path.join(dir,'ui.js');fs.writeFileSync(ui,fs.readFileSync(ui,'utf8').replace("from './host.js';\n","from './native-host.js';\n"));
 }
}
// The real + renderer with a fixed catalog (one Crew-role profile) and no discovery/launch work.
fs.renameSync(path.join(home,'mods/custom-tabs/new-tab-menu.js'),path.join(home,'mods/custom-tabs/new-tab-production.js'));
put('mods/custom-tabs/new-tab-menu.js',`import NewMenu from './new-tab-production.js';import {setShared} from './native-host.js';import {menuFootprint} from './ui.js';
export default class Fixture extends NewMenu{init(_p,cx){this.space='s1';this.machine=null;this.items=[{key:'terminal',name:'Terminal',available:true,show:true},{key:'a1',name:'a1',available:true,show:true},{key:'claude',name:'Claude Code',available:true,show:true,role:'firstmate'}];this.menuHeight=menuFootprint(7,{headings:1,gaps:9})+34;this.handle=cx.focus_handle();this.handle.focus();}
roles(){return ['firstmate'];}activeSpace(){return {id:'s1'};}scopeValid(){return true;}launch(){setShared('fixture.launch',Date.now());}
render(){const view=super.render();return view.on_mouse_move(e=>setShared('fixture.plus-menu',{...e.bounds,at:Date.now()}));}}`);
if(agentsSpacing){
 const file=path.join(home,'mods/custom-agents/main.js'),source=fs.readFileSync(file,'utf8');
 assert.ok(source.includes('.id("ag-header")'));
 fs.writeFileSync(file,source.replace('.id("ag-header")','.id("ag-header").on_mouse_move(e=>setShared("fixture.agents-header",e.bounds))'));
 fs.renameSync(file,path.join(home,'mods/custom-agents/agents-production.js'));
 put('mods/custom-agents/main.js',`import Agents from './agents-production.js';import {setShared} from './native-host.js';export default class Fixture extends Agents{render(cx){return super.render(cx).on_mouse_move(e=>setShared('fixture.agents-panel',e.bounds));}}`);
}
if(startPage){
 fs.renameSync(path.join(home,'mods/custom-space-start/main.js'),path.join(home,'mods/custom-space-start/start-production.js'));
 put('mods/custom-space-start/main.js',`import Start from './start-production.js';export default class Fixture extends Start{init(p,cx){this.spaceId='s1';this.machine=null;this.handle=cx.focus_handle();this.handle.focus();}render(){this.hoverRow='space-start-profile-claude';return super.render();}roles(){return ['firstmate'];}profileItems(){return [{key:'terminal',name:'Terminal',available:true},{key:'claude',name:'Claude Code',available:true,role:'firstmate'}];}}`);
 put('mods/custom-space-start/profile-actions.js','export const pendingSpaceProfile=()=>null;export const launchSpaceProfile=()=>{throw Error("No launches in native proof");};');
}
if(updatePage){
 fs.renameSync(path.join(home,'mods/custom-workspace-chrome/host.js'),path.join(home,'mods/custom-workspace-chrome/native-host.js'));
 put('mods/custom-workspace-chrome/host.js',`export * from './native-host.js';export const checking=()=>true;export const exec=()=>{throw Error('No background update reads in native proof');};export const hc=exec;`);
 const file=path.join(home,'shared.json'),s=JSON.parse(fs.readFileSync(file));
 s['custom.customization-update']={revision:'a'.repeat(40),job:{token:'proof',state:'running',deadline:Date.now()+120000,activeMachine:remote?'pc2':null}};
 s['custom.plugin-updates']={batch:{token:'proof',running:true,activeRow:'proof',expires:Date.now()+120000},rows:[{id:'proof',machine:remote?'pc2':null,outcome:'running'}]};put('shared.json',s);
 fs.renameSync(path.join(home,'mods/custom-settings/host.js'),path.join(home,'mods/custom-settings/native-host.js'));
 put('mods/custom-settings/host.js',`export * from './native-host.js';export const updates=()=>({app:{version:'0.1.18',updates:true},core:{version:'0.1.22',updating:true},checks:false});export const machines=()=>[{name:'pc2',layout:'ready'}];export const checking=()=>true;export const exec=()=>{throw Error('No update or live read in native proof');};export const hc=exec;export const run=exec;`);
 fs.renameSync(path.join(home,'mods/custom-settings/main.js'),path.join(home,'mods/custom-settings/settings-production.js'));
 put('mods/custom-settings/main.js',`import Settings from './settings-production.js';import {div} from 'gpui-kit';import {theme} from './host.js';export default class Fixture extends Settings{init(){this.section='updates';this.settingsMachine='unrelated';}render(){return div().size_full().p(24).child(this.updates(theme()));}}`);
}
const pointer=path.join(root,'pointer.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key,[int]$RealPointer)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[StructLayout(LayoutKind.Sequential)]public struct P{public int X,Y;}[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref P p);[DllImport("user32.dll")]public static extern bool GetCursorPos(out P p);[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);}
'@
[void][Pointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0;$px=[int]($X*$scale);$py=[int]($Y*$scale);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));$original=New-Object Pointer+P;[void][Pointer]::GetCursorPos([ref]$original);if($Action -eq 'restore'){[void][Pointer]::SetCursorPos([int]$X,[int]$Y);exit};if($RealPointer){$p=New-Object Pointer+P;$p.X=$px;$p.Y=$py;[void][Pointer]::ClientToScreen($w,[ref]$p);[void][Pointer]::SetForegroundWindow($w);[void][Pointer]::SetCursorPos($p.X,$p.Y)};[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);if($Action -eq 'click'){[void][Pointer]::PostMessage($w,0x0201,[IntPtr]1,$lp);Start-Sleep -Milliseconds 40;[void][Pointer]::PostMessage($w,0x0202,[IntPtr]0,$lp)};if($Action -eq 'key'){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0)};@{width=$r.Rt/$scale;height=$r.B/$scale;scale=$scale;originalX=$original.X;originalY=$original.Y}|ConvertTo-Json -Compress`);
const logfile=path.join(root,'app.log'),fd=fs.openSync(logfile,'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={zoom,rail,startPage,updatePage,remote,agentsSpacing,baseline,realPointer,only,home,pid:child.pid,archiveSha256,executableSha256:sha(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
 sourceDirty:execFileSync('git',['status','--porcelain','src'],{encoding:'utf8'}).trim().split('\n').filter(Boolean),frames:[],menus:{},synthetic:true,interaction:'Win32 move/down/up and key messages addressed only to the disposable PID'};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push(name);};
let viewport;
const point=async(x,y,action='hover',key=0)=>{const r=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key),'-RealPointer',realPointer?'1':'0'],{encoding:'utf8',timeout:10000});await sleep(160);return JSON.parse(r);};
const trig=id=>snapshot()['fixture.trigger.'+id],menu=id=>snapshot()['fixture.menu.'+id];
const wait=async(predicate,label,n=80)=>{for(let i=0;i<n;i++){await sleep(100);assert.equal(child.exitCode,null,'App alive');if(predicate())return;}throw Error('Timed out: '+label);};
// Find a trigger by sweeping the pointer over candidate points until its bounds are observed.
const discover=async(id,points)=>{for(const [x,y]of points){await point(x,y);if(trig(id))return trig(id);}throw Error('Trigger not found '+id);};
// Sweep from the trigger's edge in the expected direction until the menu surface reports bounds.
const findMenu=async(id,b,dir)=>{const since=Date.now();for(let s=1;s<60;s++){const x=dir==='right'?b.x+b.width+s*2:b.x+Math.min(b.width/2,12),y=dir==='right'?b.y+b.height/2:dir==='up'?b.y-s*2:b.y+b.height+s*2;await point(x,y);const m=menu(id);if(m&&m.at>=since)return m;}return null;};
const intersects=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
// The trigger reports the open state the shared dropdown received; hover it to read it.
const openState=async(id,b)=>{const t=Date.now();for(let i=0;i<10;i++){await point(b.x+b.width/2+(i%3)-1,b.y+b.height/2+(i%2));await sleep(120);const o=trig(id);if(o&&o.at>=t)return o.open;}return null;};
async function exercise(id,points,{dir='down',name=id}={}){
 if(!wanted(name))return null;
 const b=await discover(id,points);const click=()=>point(b.x+b.width/2,b.y+b.height/2,'click');
 await click();await sleep(500);capture(name+'-after-click');
 let m=await findMenu(id,b,dir);if(!m&&dir==='down')m=await findMenu(id,b,'up');
 assert.ok(m,'Menu observed '+name);
 const gap=dir==='right'?m.x-(b.x+b.width):m.y>=b.y+b.height?m.y-(b.y+b.height):b.y-(m.y+m.height);
 const r={trigger:b,menu:m,gapLogical:+(gap/zoom).toFixed(2),widthLogical:+(m.width/zoom).toFixed(2),covers:intersects(b,m),placement:dir==='right'?'beside':m.y>=b.y?'below':'above'};
 assert.equal(r.covers,false,'Menu never covers its trigger '+name);
 capture(name+'-open');
 // Same trigger closes: the next hover over the old menu area reports nothing new.
 await click();await sleep(500);const after=Date.now();await point(m.x+m.width/2,m.y+Math.min(m.height/2,14));await sleep(250);
 r.secondClickClosed=!(menu(id)?.at>after);assert.ok(r.secondClickClosed,'Same trigger closes '+name);
 await point(b.x+b.width/2,b.y+b.height/2);capture(name+'-closed-hovered');
 await point(viewport.width*0.55,viewport.height*0.85);await sleep(200);capture(name+'-closed-away');
 for(const [how,act,key]of [['outside','click',0],['escape','key',27]]){
  await click();await sleep(400);capture(name+'-reopen-'+how);assert.equal(await openState(id,b),true,'Reopen '+name);
  await point(viewport.width*0.55,viewport.height*0.85,act,key);await sleep(400);
  r[how+'Closed']=(await openState(id,b))===false;assert.ok(r[how+'Closed'],how+' closes '+name);
 }
 receipt.menus[name]=r;return r;
}
try{
 await wait(()=>child.exitCode===null&&fs.existsSync(path.join(home,'shared.json')),'app start',150);await sleep(2500);
 viewport=await point(5,5);receipt.viewport=viewport;capture('initial');
 const W=viewport.width,H=viewport.height,ys=(from,to,step=6)=>{const out=[];for(let y=from;y<to;y+=step)out.push(y);return out;};
 if(!rail){
  const Z=zoom,side=248*Z;
  await exercise('spaces-options-popup',ys(40*Z,120*Z).map(y=>[side-22*Z,y]),{name:'spaces-options'});
  await exercise('agents-options-popup',ys(H*0.4,H-60*Z).map(y=>[side-22*Z,y]),{name:'agents-options'});
  await exercise('git-options-popup',ys(40*Z,150*Z).map(y=>[W-26*Z,y]),{name:'git-options'});
  await exercise('git-title-choices-popup',ys(40*Z,80*Z,4).flatMap(y=>[[W-368*Z+20*Z,y],[W-368*Z+40*Z,y]]),{name:'git-title-chevron'});
  await exercise('tab-new-popup',[...Array(40)].map((_,i)=>[side+i*8,20*Z]),{name:'plus'});
  // Start Crew: row hovered with pointer off the button, pointer on the button, keyboard focus.
  if(wanted('start-crew')){const b=trig('tab-new-popup')??await discover('tab-new-popup',[...Array(40)].map((_,i)=>[side+i*8,20*Z]));await point(b.x+b.width/2,b.y+b.height/2,'click');await sleep(600);
  const pm=await findMenu('tab-new-popup',b,'down');const rowY=pm.y+(4+28+2+30+2+28+2+14)*zoom;
  await point(pm.x+40*zoom,rowY);await sleep(300);capture('start-crew-row-hover-off-button');
  const plusMenu=snapshot()['fixture.plus-menu'];receipt.plusMenu=plusMenu;
  // The pill sits left of the right-aligned hint column; hover its centre.
  await point(pm.x+pm.width-75*zoom,rowY);await sleep(300);capture('start-crew-button-hover');
  await point(pm.x+pm.width+40*zoom,pm.y+pm.height+40*zoom);await sleep(300);
  for(let i=1;i<=6;i++){await point(pm.x+pm.width+40*zoom,pm.y+pm.height+40*zoom,'key',9);await sleep(250);capture('start-crew-keyboard-tab-'+i);}
  await point(viewport.width*0.55,viewport.height*0.85,'key',27);}
 } else {
  capture('rail');
  await exercise('agents-options-popup',ys(H*0.4,H-90*zoom).map(y=>[22*zoom,y]),{name:'rail-agents-options'});
  await exercise('footer-menu-popup',ys(H-36*zoom,H,4).map(y=>[22*zoom,y]),{dir:'right',name:'rail-footer-menu'});
 }
 if(agentsSpacing){
  assert.ok(realPointer,'Spacing proof requires an actually hovered native button');
  const x=(rail?22:248-20)*zoom;
  const b=await discover('agents-options-popup',ys(H/2,H/2+64*zoom,4*zoom).map(y=>[x,y]));
  await point(b.x+b.width/2,b.y+b.height/2);await sleep(300);capture('agents-options-hover');
  const s=snapshot(),panel=s['fixture.agents-panel'],header=s['fixture.agents-header'];assert.ok(panel&&header,'Native panel/header bounds observed');
  const button=trig('agents-options-popup');
  // Native mouse bounds are the content box: panel.y is already below its top border.
  const top=(button.y-panel.y)/zoom,right=(panel.x+panel.width-button.x-button.width)/zoom;
  receipt.agentsSpacing={panel,header,button,topLogical:top,rightLogical:right,headerHeight:header.height/zoom,buttonWidth:button.width/zoom,buttonHeight:button.height/zoom};
  assert.ok(Math.abs(button.width/zoom-28)<0.6&&Math.abs(button.height/zoom-28)<0.6,'Button remains 28px');
  assert.ok(Math.abs(header.height/zoom-32)<0.6,'Header remains 32px');
  if(!baseline)assert.ok(Math.abs(top-right)<0.6,`Clear top/right gaps match: ${top} vs ${right}`);
 }
 // Rail/sidebar pixel geometry: non-background ink per row band in the first 44px column.
 const pixels=path.join(root,'pixels.ps1');
 fs.writeFileSync(pixels,`Add-Type -AssemblyName System.Drawing;$i=[System.Drawing.Bitmap]::FromFile('${path.join(root,'initial.png').replaceAll("'","''")}');$s=$i.Width/${W};$bg=$i.GetPixel([int](${40*zoom}*$s),[int](${H/2}*$s));$out=@();$cols=[int](${44*zoom}*$s);for($y=[int](4*$s);$y -lt $i.Height-2;$y+=2){$xs=@();for($x=0;$x -lt $cols;$x++){$c=$i.GetPixel($x,$y);if([Math]::Abs($c.R-$bg.R)+[Math]::Abs($c.G-$bg.G)+[Math]::Abs($c.B-$bg.B) -gt 60){$xs+=$x}};if($xs.Count -gt 0){$out+=@{y=$y/$s;min=($xs|Measure-Object -Minimum).Minimum/$s;max=($xs|Measure-Object -Maximum).Maximum/$s}}};$i.Dispose();ConvertTo-Json -Compress -InputObject $out`);
 if(rail)receipt.railInk=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pixels],{encoding:'utf8',maxBuffer:20*1024*1024}));
 receipt.status=JSON.parse(app(['status']));receipt.errors=receipt.status.errors;
 receipt.logErrors=(fs.readFileSync(logfile,'utf8').match(/.*(render failed|previous render did not complete|child\(value\) expects).*/g)??[]);
 receipt.passed=!receipt.errors?.length&&!receipt.logErrors.length;
} catch(error){receipt.error=String(error.stack??error);}
finally{
 try{capture('final');}catch{}if(realPointer&&viewport)try{await point(viewport.originalX,viewport.originalY,'restore');}catch{}try{app(['do','app.quit']);}catch{}await sleep(800);if(child.exitCode===null){child.kill();await sleep(500);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify({root,passed:receipt.passed,error:receipt.error,stopped:receipt.stopped,coreStop:receipt.coreStop,agentsSpacing:receipt.agentsSpacing,menus:Object.fromEntries(Object.entries(receipt.menus).map(([k,v])=>[k,{gap:v.gapLogical,width:v.widthLogical,placement:v.placement,covers:v.covers,closes:[v.secondClickClosed,v.outsideClosed,v.escapeClosed]}]))},null,2));
