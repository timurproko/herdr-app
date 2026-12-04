// Opt-in Windows proof: production Agents/Spaces, synthetic topology, no terminals.
// HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/agents-dot-native.mjs
//   --run --zoom 1|1.3 --output <outside-checkout> [--baseline <commit>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'),'Explicit Windows --run required');
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null),width=268;
assert.ok(path.relative(project,output).startsWith('..'),'Output must be outside checkout');assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const hash=b=>createHash('sha256').update(b).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
const archiveSha256=hash(fs.readFileSync(archive));
assert.equal(archiveSha256,'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(hash(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),hash(fs.readFileSync(appBin)),'Executable equals verified release');
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`${baseline?'before':'after'}-${zoom}-`)),home=path.join(root,'h'),control=path.join(root,'phase');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`test-group-states-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-group-states',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});fs.writeFileSync(control,'grouped');
const put=(rel,v)=>{const file=path.join(home,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
if(baseline)put('mods/custom-agents/main.js',execFileSync('git',['show',`${baseline}:src/features/agents/main.js`],{encoding:'utf8'}));
const version=execFileSync(appBin,['--version'],{encoding:'utf8'}).trim();assert.match(version,/0\.1\.18/);
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'GroupStatesProof','frame.welcomed':'skipped','custom.plugins':{git:{enabled:false},files:{enabled:false},usage:{enabled:false},crew:{enabled:false}}});
put('layouts/GroupStatesProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'sidebar',type:'column',size:{px:width},children:[{id:'spaces',type:'block',size:{px:180},content:{mod:'custom-spaces'}},{id:'agents',type:'block',content:{mod:'custom-agents'}}]},{id:'note',type:'block',content:{mod:'custom-group-note'}}]});
const groups=[
 {name:'Pinned source',states:['working','done'],count:2,pinned:true},
 {name:'xrbuild',states:['working','done'],count:2},
 {name:'Single Done',states:['done'],count:1},
 {name:'Three states',states:['done','working','blocked'],count:3},
 {name:'A very long group name that truncates before its indicators',states:['working','done','blocked','idle'],count:100},
 {name:'Idle only',states:['idle'],count:1},
 {name:'Single Working',states:['working'],count:1},
 {name:'Single Needs you',states:['blocked'],count:1},
 {name:'Merged local and pc2',states:['working','done'],count:2,remote:true},
 {name:'Nested on pc2',states:['idle','done'],count:2,nested:true},
 {name:'Expanded neighbor',states:['working','done'],count:2,expanded:true},
 {name:'All Done',states:['done'],count:10},
 {name:'Done and Idle',states:['done','idle'],count:2},
 {name:'Unknown only',states:['unknown'],count:1},
];
const fixture=`export const groups=${JSON.stringify(groups)};export let mode='grouped';export const setMode=m=>mode=m;
export const all=groups.flatMap((g,index)=>Array.from({length:g.count},(_,i)=>({address:(g.nested||g.remote&&i===1?'pc2/':'')+'fixture-'+index+'-'+i,space:'g'+index,space_name:g.name,pane:'p'+index+'-'+i,title:g.name==='xrbuild'?(i?'Host launch lock':'Native first run'):'Synthetic agent '+i,program:{key:'a1',name:'A1'},status:g.states[i%g.states.length],pinned:!!g.pinned,seq:index*1000+i})));
export const groupSpaces=()=>groups.map((g,i)=>({id:'g'+i,name:g.name,named:true,machine:g.nested?'pc2':null}));
export const children=[{address:'pc2/live-child',parent:'pc2/fixture-9-0',state:'live',status:'working',name:'Nested working'},{address:'pc2/live-grandchild',parent:'pc2/live-child',state:'live',status:'error',name:'Nested needs you'},{address:'pc2/finished-child',parent:'pc2/fixture-9-1',state:'live',status:'done',name:'Acknowledged child'}];`;
for(const mod of ['custom-agents','custom-spaces']){
 fs.renameSync(path.join(home,'mods',mod,'host.js'),path.join(home,'mods',mod,'native-host.js'));
 put(`mods/${mod}/fixture.js`,fixture);
}
put('mods/custom-agents/host.js',`export * from './native-host.js';import {all,groupSpaces,children,mode} from './fixture.js';export const agents=()=>all;export const spaces=groupSpaces;export const terminals=()=>children;export const panes=()=>[];export const focused=()=>null;export const props=()=>({});export const layout=()=>({id:'sidebar',size:{px:${width}}});export const shared=k=>k==='agents.sort'?mode:null;export const setShared=()=>{};export const setAgentOrder=()=>{};export const exec=()=>{throw Error('No live IO');};export const hc=exec;export const run=exec;`);
fs.renameSync(path.join(home,'mods/custom-agents/main.js'),path.join(home,'mods/custom-agents/agents-production.js'));
put('mods/custom-agents/main.js',`import Agents from './agents-production.js';import {all,groups,children,setMode} from './fixture.js';import {readTextFile,setShared} from './native-host.js';export default class Fixture extends Agents{init(p,cx){super.init(p,cx);this.groupFolds.setAll(true);this.groupFolds.delete('sp-Expanded neighbor');for(const a of all)this.changed[a.address]={s:a.status,at:Date.now()-19*60000};cx.timer.every(100,cx=>cx.spawn(async view=>{const mode=await readTextFile(${JSON.stringify(control)});if(this.mode===mode)return;this.mode=mode;setMode(mode==='nested-working'?'grouped':mode);if(mode==='nested-working')children.find(k=>k.address==='pc2/live-grandchild').status='done';view.notify();setShared('fixture.mode',mode);}));}}`);
// Spaces has its own machine-ready dot and separate disclosures; render it unchanged.
put('mods/custom-spaces/host.js',`export * from './native-host.js';export const spaces=()=>[{id:'parent',name:'Coordinator',named:true,machine:null,active:true},{id:'child',name:'Project child',named:true,machine:null},{id:'remote',name:'Remote project',named:true,machine:'pc2'}];export const panes=()=>[];export const machines=()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}];export const shared=()=>null;export const layout=()=>({id:'sidebar',size:{px:${width}}});export const exec=()=>{throw Error('No live IO');};export const hc=exec;export const run=exec;`);
fs.renameSync(path.join(home,'mods/custom-spaces/plugins.js'),path.join(home,'mods/custom-spaces/native-plugins.js'));
put('mods/custom-spaces/plugins.js',`export * from './native-plugins.js';export const pluginWorkspaceLinks=()=>[{parent:'parent',child:'child',binding:'proof'}];export const pluginSpaceTags=()=>[];export const pluginEvent=()=>{};`);
fs.renameSync(path.join(home,'mods/custom-spaces/main.js'),path.join(home,'mods/custom-spaces/spaces-production.js'));
put('mods/custom-spaces/main.js',`import Spaces from './spaces-production.js';import {ScrollHandle} from 'gpui-base';import {spaces} from './host.js';export default class Fixture extends Spaces{init(p,cx){this.optionsFocus=cx.focus_handle();this.optionsTriggerFocus=cx.focus_handle();this.git={};this.shown=new Set(spaces().map(s=>s.id));this.born={};this.folded=new Set();this.machines=[{name:'pc2',state:'connected'}];this.reconnecting={};this.rebuilt=()=>false;this.rename=null;this.spaceRenameLabel=()=> 'Automatic space';this.listScroll=ScrollHandle.new();this.connectedSelection='parent';}}`);
// Add only passive observation callbacks to disposable copies, never production sources.
for(const [mod,file]of [['custom-agents','agents-production.js'],['custom-agents','ui.js'],['custom-spaces','spaces-production.js'],['custom-spaces','ui.js']]){
 const full=path.join(home,'mods',mod,file);let text=fs.readFileSync(full,'utf8');
 text=`import {setShared as __bounds} from './native-host.js';\n`+text.replace(/\.id\((`[^`]*`|"[^"]*"|'[^']*'|[\w.$]+)\)/g,(_match,id)=>`.id(${id}).on_mouse_move(e=>__bounds('fixture.bounds.'+${id},e.bounds))`);
 fs.writeFileSync(full,text);
}
put('mods/custom-group-note/mod.json',{place:'none'});
put('mods/custom-group-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().size_full().p(24).text_size(16).child('Single-indicator Agents precedence · ${baseline?'before':'after'} · ${zoom*100}% · synthetic local / pc2 agents, no terminals');}}`);
const pointer=path.join(root,'bounds.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$Zoom,[int]$Resize)
Add-Type @'
using System;using System.Runtime.InteropServices;public class GroupPointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int ht,bool paint);}
'@
[void][GroupPointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$scale=[GroupPointer]::GetDpiForWindow($w)/96.0;if($Resize){[void][GroupPointer]::MoveWindow($w,0,0,[int](1000*$scale),[int](950*$scale),$true);Start-Sleep -Milliseconds 600};$r=New-Object GroupPointer+R;[void][GroupPointer]::GetClientRect($w,[ref]$r);$height=$r.B/$scale
for($y=0;$y -lt $height;$y+=6*$Zoom){foreach($x in @(20,80,156,176,196,220,248)){ $px=[int]($x*$Zoom*$scale);$py=[int]($y*$scale);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));[void][GroupPointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);Start-Sleep -Milliseconds 8 }}
[void][GroupPointer]::PostMessage($w,0x0200,[IntPtr]0,[IntPtr]([int](500*$scale) -bor ([int](80*$scale) -shl 16)));@{scale=$scale;width=$r.Rt/$scale;height=$height}|ConvertTo-Json -Compress`);
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]});
const receipt={zoom,baseline,home,pid:child.pid,version,archiveSha256,executableSha256:hash(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),frames:[],synthetic:true,observations:'Native bounds via PID-addressed mouse moves; no terminal creation, live SSH, clicks or keys'};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const capture=name=>{const file=path.join(root,name+'.png');app(['shot',file]);receipt.frames.push(file);return file;};
try{
 for(let n=0;n<150&&snapshot()['fixture.mode']!=='grouped';n++){await sleep(200);assert.equal(child.exitCode,null);}
 assert.equal(snapshot()['fixture.mode'],'grouped');
 receipt.viewport=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-Zoom',String(zoom),'-Resize','1'],{encoding:'utf8',timeout:60000}));
 await sleep(600);capture('grouped');receipt.bounds=Object.fromEntries(Object.entries(snapshot()).filter(([k])=>k.startsWith('fixture.bounds.')).map(([k,v])=>[k.slice('fixture.bounds.'.length),v]));
 const near=(a,b,m)=>assert.ok(Math.abs(a-b)<=0.6,`${m}: ${a} vs ${b}`),center=b=>b.x+b.width/2,bounds=id=>{assert.ok(receipt.bounds[id],`Native bounds found: ${id}`);return receipt.bounds[id];};
 const count=center(bounds('agent-count-sp-xrbuild')),chevron=center(bounds('agent-group-fold-sp-xrbuild'));
 for(const g of groups){const id=g.pinned?'pinned':'sp-'+g.name;near(center(bounds('agent-count-'+id)),count,'Counts align across zero/one/many indicators');near(center(bounds('agent-group-fold-'+id)),chevron,'Chevrons align across groups');}
 near(center(bounds('machine-add-local')),count,'Spaces machine plus aligns with count');near(center(bounds('machine-fold-local')),chevron,'Spaces disclosure aligns with Agents');
 // Exactly the original single slot, for every mixture and on the baseline too.
 for(const g of groups.filter(g=>!g.expanded&&g.name!=='Unknown only'&&(!baseline||g.name!=='Idle only'))){
  const id=g.pinned?'pinned':'sp-'+g.name,slot=bounds('agent-group-status-'+id);
  near(slot.width,16*zoom,'One original status slot, never multiple slots');
  near(center(slot),center(bounds('agent-group-status-sp-Single Done')),'Mixtures keep single-state column');
  near(bounds('agent-count-'+id).x-slot.x-slot.width,4*zoom,'Original 4px status-to-count gap');
 }
 assert.equal(Boolean(receipt.bounds['agent-group-status-sp-Idle only']),!baseline,'Only the current renderer shows the Idle fallback');
 assert.ok(!receipt.bounds['agent-group-status-sp-Unknown only'],'Unknown-only membership has no status');
 assert.ok(!receipt.bounds['agent-group-status-sp-Expanded neighbor']);
 // Phase-separated native pixels retain the shared blue pulse; no JS frame loop.
 await sleep(180);capture('pulse-1');await sleep(350);capture('pulse-2');
 fs.writeFileSync(control,'nested-working');for(let n=0;n<100&&snapshot()['fixture.mode']!=='nested-working';n++)await sleep(100);
 assert.equal(snapshot()['fixture.mode'],'nested-working');await sleep(300);capture('nested-working');
 fs.writeFileSync(control,'priority');for(let n=0;n<100&&snapshot()['fixture.mode']!=='priority';n++)await sleep(100);
 assert.equal(snapshot()['fixture.mode'],'priority');await sleep(300);capture('priority');
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'app.log'),'utf8'),/render failed|previous render did not complete|child\(value\) expects|ReferenceError|TypeError/,'No native rendering errors');
}finally{
 try{app(['do','app.quit']);}catch{}await sleep(600);if(child.exitCode===null){child.kill();await sleep(500);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}).trim();}catch(e){receipt.coreStop=e.stdout?.toString()||String(e.status);}
 fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped,'Disposable app stopped');assert.equal(JSON.parse(receipt.coreStop).stopped,true,'Disposable Core stopped');
}
console.log(JSON.stringify({root,frames:receipt.frames,viewport:receipt.viewport,stopped:receipt.stopped,coreStop:receipt.coreStop},null,2));
