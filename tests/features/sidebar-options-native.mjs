// Opt-in Windows native pointer/keyboard evidence. Production renderers/Popover;
// synthetic topology/transport only. No credentials, real terminals or live deployment.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1'));
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
const archiveSha256=sha(fs.readFileSync(archive));
assert.equal(archiveSha256,'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`z${zoom}-`)),home=path.join(root,'h'),control=path.join(root,'control');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`sidebar-options-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-sidebar-options',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});fs.writeFileSync(control,JSON.stringify({mode:'ordinary',bottom:false}));
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'SidebarOptionsProof','frame.welcomed':'skipped','agents.sort':'grouped','custom.plugins':{git:{enabled:true},files:{enabled:false},usage:{enabled:false},crew:{enabled:false}}});
put('layouts/SidebarOptionsProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'sidebar',type:'column',size:{px:268},children:[{id:'spaces',type:'block',size:{px:220},content:{mod:'custom-spaces'}},{id:'agents',type:'block',content:{mod:'custom-agents'}}]},{id:'note',type:'block',content:{mod:'custom-proof-note'}},{id:'git',type:'block',size:{px:460},content:{mod:'custom-changes'}}]});
for(const file of ['host.js','compatibility.js','exec-admission.js','exec-clock.js'])put('mods/custom-proof-note/'+file,fs.readFileSync(path.join(home,'mods/custom-new-menu',file),'utf8'));
put('mods/custom-proof-note/mod.json',{place:'none'});put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';import {openOverlay,setShared} from './host.js';export default class Note extends View{render(){return div().p(24).child('Disposable sidebar options proof · synthetic topology · ${zoom*100}%').child(div().id('proof-plus').size(28).child('+').on_mouse_move(e=>setShared('fixture.plus-trigger',e.bounds)).on_click(()=>openOverlay({mod:'custom-new-menu',kind:'popup',frame:'none',width:248,height:390})));}}`);
// The real + renderer, with a fixed catalog and no discovery/launch work.
fs.renameSync(path.join(home,'mods/custom-new-menu/main.js'),path.join(home,'mods/custom-new-menu/production-view.js'));
put('mods/custom-new-menu/main.js',`import NewMenu from './production-view.js';import {setShared} from './host.js';export default class Fixture extends NewMenu{render(){return super.render().on_mouse_move(e=>setShared('fixture.plus-menu',e.bounds));}init(_p,cx){this.items=[{key:'terminal',name:'Terminal',available:true,show:true},{key:'a1',name:'a1',available:true,show:true},{key:'claude',name:'Claude Code',available:true,show:true}];this.menuHeight=390;this.handle=cx.focus_handle();this.handle.focus();}roles(){return [];}activeSpace(){return {id:'ordinary'};}launch(){throw Error('No fixture launches');}}`);
const fixture=`import {setShared as write,shared as read} from './native-host.js';
export const state={mode:'ordinary',bottom:false,reads:0};
export const context={kind:'tasks',scope:'fixture-home',parent:'coordinator',machine:null,presentationGeneration:0,links:[{url:'https://github.com/fixture/one/pull/1',task:'one',historical:true},{url:'https://github.com/fixture/two/pull/2',task:'two',historical:true}]};
export const spaces=()=>[{id:state.mode,name:'Project',named:true,machine:null,active:true,tabs:[{id:'tab',active:true}]},{id:'other',name:'Other',named:true,machine:null,tabs:[]}];
export const panes=()=>[{pane:'pane',tab:'tab',terminal:'owner',cwd:'/fixture',app:'shell'}];
export const terminals=()=>[{address:'owner',state:'live',labels:{},cwd:'/fixture'}];
export const focused=()=>({space:state.mode,tab:'tab',terminal:'owner',pane:'pane',cwd:'/fixture'});
export const agents=()=>['one','two','pin'].map((name,seq)=>({address:name,space:seq===1?'other':state.mode,space_name:seq===1?'Other':'Project',pane:name,title:'Synthetic '+name,program:{key:'a1',name:'A1'},status:'idle',pinned:seq===2,seq}));
const raw=(n,repo)=>({number:n,title:'Synthetic '+repo+' PR '+n,url:'https://github.com/'+repo+'/pull/'+n,state:'OPEN',headRefOid:'a'.repeat(40),headRefName:'work-'+n,createdAt:'2026-11-26T10:00:00Z',author:{login:'fixture'},body:'- [ ] native pointer regression',labels:{nodes:[]},commits:{nodes:[{commit:{statusCheckRollup:null}}]}});
export async function exec(command,args){state.reads++;let repo='fixture/one';if(command==='node'){repo=args[2];args=JSON.parse(args[3]);command='gh';}
if(command==='git')return {code:0,stdout:args[0]==='config'?'remote.origin.url https://github.com/fixture/one':args[0]==='rev-parse'?'/fixture':'develop'};
if(command!=='gh')throw Error('No live IO: '+command);
if(args[0]==='repo')return {code:0,stdout:JSON.stringify({nameWithOwner:repo,url:'https://github.com/'+repo})};
const query=args.find(a=>a.startsWith('query='))??'',repository={open:{totalCount:2},closed:{totalCount:0}};
if(query.includes('pullRequests(first:'))repository.pullRequests={totalCount:2,nodes:[raw(1,repo),raw(2,repo)],pageInfo:{endCursor:null,hasNextPage:false}};
for(const [,n]of query.matchAll(/pr(\\d+):pullRequest/g))repository['pr'+n]=raw(Number(n),repo);
return {code:0,stdout:JSON.stringify({data:{repository}})};}
export const iconItems=()=>[{id:'crew-label',label:'Crew label',icon:'mods/custom-workspace-chrome/layers.svg',checked:read('fixture.crew')!==false,run:()=>write('fixture.crew',read('fixture.crew')===false)}];
`;
for(const mod of ['custom-spaces','custom-agents','custom-changes']) {
 const dir=path.join(home,'mods',mod);
 for(const name of ['host','plugins'])fs.renameSync(path.join(dir,name+'.js'),path.join(dir,'native-'+name+'.js'));
 put(`mods/${mod}/fixture.js`,fixture);
 put(`mods/${mod}/host.js`,`export * from './native-host.js';export {exec,spaces,panes,terminals,focused,agents} from './fixture.js';export const machines=()=>[];export const hc=async()=>({code:1,stdout:''});export const run=()=>{throw Error('No native mutation');};export const setAgentOrder=()=>{};export const props=()=>({});export const layout=()=>({id:'sidebar',size:{px:268},children:[{id:'panel-body',active:'changes'}]});`);
 put(`mods/${mod}/plugins.js`,`export * from './native-plugins.js';import {context,state,iconItems} from './fixture.js';export const pluginPullContext=space=>space==='coordinator'?context:null;export const pluginPullPresentations=spaces=>Object.fromEntries(spaces.map(s=>[s,s==='coordinator'?context:null]));export const pluginPullRevisions=()=>0;export const pluginEvent=()=>{};export const pluginWorkspaceLinks=()=>[];export const pluginSpaceTags=()=>[];export const pluginMenuItems=slot=>slot==='spaces.icons'?iconItems():[];`);
 // Observations only: retain production Popover, handlers, menu rows and layout.
 let kit=fs.readFileSync(path.join(dir,'panel-kit.js'),'utf8');
 kit=`import {setShared as observe} from './native-host.js';\n`+kit.replace("menuSurface(t,v_flex()).id(id)","menuSurface(t,v_flex()).id(id).on_mouse_move(e=>observe('fixture.menu.'+id,e.bounds))")
  .replace("state[\x60${property}Bounds\x60]=event.bounds;", "state[\x60${property}Bounds\x60]=event.bounds;observe('fixture.trigger.'+id,event.bounds);");
 put(`mods/${mod}/panel-kit.js`,kit);
 fs.renameSync(path.join(dir,'main.js'),path.join(dir,'production-view.js'));
 const base=mod==='custom-changes'?'Git':mod==='custom-agents'?'Agents':'Spaces';
 put(`mods/${mod}/main.js`,`import ${base} from './production-view.js';import {state} from './fixture.js';import {readTextFile,setShared,shared} from './host.js';import {div} from 'gpui-kit';import {v_flex} from 'gpui-base';
export default class Fixture extends ${base}{
init(p,cx){${mod==='custom-changes'?"this.notices={sync(){},configuration(){return {};},retryNow(){},presentation(){},stop(){}};this.enrollmentPicker={render(){},stop(){}};":''}super.init(p,cx);cx.timer.every(100,cx=>cx.spawn(async view=>{const next=JSON.parse(await readTextFile(${JSON.stringify(control)}));if(next.mode!==state.mode||next.bottom!==state.bottom){Object.assign(state,next);view.notify();}setShared('fixture.${mod}',{open:Boolean(this.${mod==='custom-changes'?'gitOptions':mod==='custom-spaces'?'iconOptions':'options'}),at:this.${mod==='custom-changes'?'gitOptions':mod==='custom-spaces'?'iconOptions':'options'}?.at,focused:this.optionsTriggerFocus.is_focused(),collapsed:this.${mod==='custom-changes'?'foldedRepositories':'groupFolds'}?.collapsed,revision:this.${mod==='custom-changes'?'foldedRepositories':'groupFolds'}?.revision,groups:this.groupIds,sort:shared('agents.sort'),scope:this.pullScope?.value??'tasks',mode:state.mode,bottom:state.bottom,rows:${mod==='custom-changes'?"this.context?.startsWith('tasks:')?this.aggregate?.rows('open').length:(this.pulls.open??[]).length":"0"},cold:${mod==='custom-changes'?'this.disclosureCold()':'false'}});}));}
${mod==='custom-spaces'?'refreshMachines(){}checkNew(){}':mod==='custom-changes'?'shown(){return true;}syncWebhooks(){}syncTaskWebhooks(){}syncChecksFallback(){}':''}
render(cx){const body=super.render(cx);return ${mod==='custom-agents'?"state.bottom?v_flex().size_full().child(div().flex_1()).child(body.h(40).flex_none().overflow_hidden()):body":"body"};}
}`);
}
const pointer=path.join(root,'pointer.ps1');
fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key)
Add-Type @'
using System;using System.Runtime.InteropServices;public class Pointer{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[StructLayout(LayoutKind.Sequential)]public struct R{public int L,T,Rt,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][Pointer]::SetProcessDPIAware();$w=(Get-Process -Id $AppPid).MainWindowHandle;if(!$w){throw 'Disposable window missing'};$r=New-Object Pointer+R;[void][Pointer]::GetClientRect($w,[ref]$r);$scale=[Pointer]::GetDpiForWindow($w)/96.0;$px=if($X -lt 0){$r.Rt+[int]($X*$scale)}else{[int]($X*$scale)};$py=[int]($Y*$scale);$lp=[IntPtr](($py -shl 16) -bor ($px -band 65535));[void][Pointer]::PostMessage($w,0x0200,[IntPtr]0,$lp);if($Action -eq 'click'){[void][Pointer]::PostMessage($w,0x0201,[IntPtr]1,$lp);Start-Sleep -Milliseconds 40;[void][Pointer]::PostMessage($w,0x0202,[IntPtr]0,$lp)};if($Action -eq 'key'){[void][Pointer]::PostMessage($w,0x0100,[IntPtr]$Key,[IntPtr]0);[void][Pointer]::PostMessage($w,0x0101,[IntPtr]$Key,[IntPtr]0)};@{width=$r.Rt/$scale;height=$r.B/$scale}|ConvertTo-Json -Compress`);
const logfile=path.join(root,'app.log'),fd=fs.openSync(logfile,'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={zoom,home,pid:child.pid,archiveSha256,executableSha256:sha(fs.readFileSync(appBin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),frames:[],sourceHashes:Object.fromEntries(['src/ui/panel-kit.js','src/ui/ui.js','src/features/agents/main.js','src/features/spaces/main.js','src/plugins/git/mod/main.js','src/shared/group-disclosure.js'].map(file=>[file,sha(fs.readFileSync(path.join(project,file)))])),synthetic:true,interaction:'Win32 move/down/up and key messages addressed only to disposable PID'};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const info=mod=>snapshot()['fixture.custom-'+mod];
const wait=async(predicate,label)=>{for(let n=0;n<100;n++){await sleep(100);assert.equal(child.exitCode,null);if(predicate())return;}throw Error('Timed out: '+label+' '+JSON.stringify(snapshot()));};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push({name,spaces:info('spaces'),agents:info('agents'),git:info('changes'),geometry:Object.fromEntries(Object.entries(snapshot()).filter(([k])=>k.startsWith('fixture.trigger.')||k.startsWith('fixture.menu.')))});};
const point=async(x,y,action='hover',key=0)=>{const result=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key)],{encoding:'utf8',timeout:10000});await sleep(180);return JSON.parse(result);};
const trigger=id=>snapshot()['fixture.trigger.'+id];
const click=async id=>{const b=trigger(id);assert.ok(b,'Observed trigger '+id);await point(b.x+b.width/2,b.y+b.height/2,'click');};
const menuBounds=id=>snapshot()['fixture.menu.'+id+'-menu'];
const hoverMenu=async(id,index=0,heading=true)=>{const b=trigger(id);await point(b.x+b.width-70*zoom,b.y+b.height+(heading?40:23)*zoom);await wait(()=>menuBounds(id),'menu geometry '+id);const m=menuBounds(id);await point(m.x+60*zoom,m.y+(8+(heading?32:0)+14+30*index)*zoom);return m;};
try {
 await wait(()=>info('agents')&&info('spaces')&&info('changes')&&!info('changes').cold,'all production panels loaded');
 const size=await point(20,40);receipt.viewport=size;capture('initial');
 // Open the existing + menu and hover its first row for a same-palette reference.
 for(let y=65*zoom;y<190*zoom;y+=10*zoom){await point(300*zoom,y);if(snapshot()['fixture.plus-trigger'])break;}
 const plus=snapshot()['fixture.plus-trigger'];assert.ok(plus,'Standard + trigger observed');
 const plusPress={x:plus.x+plus.width/2,y:plus.y+plus.height/2};
 await point(plusPress.x,plusPress.y,'click');await sleep(700);capture('standard-plus-open');
 await point(plusPress.x+40*zoom,plusPress.y+19*zoom);await wait(()=>snapshot()['fixture.plus-menu'],'Standard + menu observed');
 receipt.plusMenu=snapshot()['fixture.plus-menu'];capture('standard-plus-row-hover');await point(700*zoom,180*zoom,'key',27);
 // Discover actual native trigger boxes by hovering their known shared right axes.
 for(let y=40;y<Math.min(size.height,420*zoom);y+=18*zoom){await point(248*zoom,y);if(trigger('spaces-options')&&trigger('agents-options'))break;}
 for(let y=40;y<160*zoom;y+=14*zoom){await point(-20*zoom,y);if(trigger('git-options'))break;}
 capture('triggers');
 for(const [id,mod,heading]of [['spaces-options','spaces',true],['agents-options','agents',false],['git-options','changes',false]]) {
  await click(id);await wait(()=>info(mod).open,id+' opens');const b=trigger(id),m=await hoverMenu(id,0,heading);
  assert.ok(m.y>=b.y+b.height,'Menu below trigger '+id);assert.ok(Math.abs((m.x+m.width)-(b.x+b.width))<=2.5,'Right aligned '+id);
  assert.ok(m.width/zoom>=178&&m.width/zoom<230,'Content-sized menu, not sidebar width '+id);capture(id+'-row-hover');
  await point(400*zoom,180*zoom);capture(id+'-open');
  await click(id);await wait(()=>!info(mod).open,id+' same-trigger closes');await point(400*zoom,180*zoom);await sleep(300);assert.equal(info(mod).open,false);assert.equal(info(mod).focused,true);capture(id+'-toggle-closed-pointer-away');
  await click(id);await wait(()=>info(mod).open,'reopen');await point(400*zoom,180*zoom,'click');await wait(()=>!info(mod).open,'outside close');assert.equal(info(mod).focused,true);
  await click(id);await wait(()=>info(mod).open,'reopen');await point(400*zoom,180*zoom,'key',27);await wait(()=>!info(mod).open,'Escape close');assert.equal(info(mod).focused,true);capture(id+'-escape-closed');
  await point(400*zoom,180*zoom,'key',13);await wait(()=>info(mod).open,'keyboard Enter opens '+id);
  await point(400*zoom,180*zoom,'key',27);await wait(()=>!info(mod).open,'keyboard Escape closes '+id);assert.equal(info(mod).focused,true);
 }
 // Every Spaces icon row toggles and closes; next open reflects stored state.
 for(const [index,key]of ['spaces.show.machineStatus','spaces.show.worktree','fixture.crew'].entries()) {
  await click('spaces-options');await wait(()=>info('spaces').open,'Spaces row menu');const m=await hoverMenu('spaces-options',index,true),before=snapshot()[key]!==false;
  await point(m.x+60*zoom,m.y+(8+32+14+30*index)*zoom,'click');await wait(()=>!info('spaces').open&&snapshot()[key]===!before,'Spaces row '+key);assert.equal(info('spaces').focused,true);capture('spaces-row-'+index);
 }
 // Agents bulk in each grouping, plus both checked grouping rows.
 for(const [mode,index]of [['priority',1],['grouped',2]]) {
  await click('agents-options');await wait(()=>info('agents').open,'Agents sort menu');let m=await hoverMenu('agents-options',0,false);
  await point(m.x+60*zoom,m.y+(8+30+32+14+30*(index-1))*zoom,'click');await wait(()=>!info('agents').open&&info('agents').sort===mode,'sort '+mode);
  for(const collapsed of [true,false]){await click('agents-options');await wait(()=>info('agents').open,'Agents bulk menu');m=await hoverMenu('agents-options',0,false);await point(m.x+60*zoom,m.y+22*zoom,'click');await wait(()=>!info('agents').open&&info('agents').collapsed===collapsed,'Agents bulk choice');const rev=info('agents').revision;await sleep(700);assert.equal(info('agents').revision,rev);capture('agents-'+mode+(collapsed?'-collapsed':'-expanded'));}
 }
 for(const mode of ['ordinary','coordinator']) {
  fs.writeFileSync(control,JSON.stringify({mode,bottom:false}));await wait(()=>info('changes').mode===mode&&!info('changes').cold&&info('changes').rows>=2,'Git '+mode);
  if(mode==='coordinator')for(const reason of ['trigger','outside','escape']){await click('git-options');await wait(()=>info('changes').open,'coordinator open');
   if(reason==='trigger')await click('git-options');else await point(400*zoom,180*zoom,reason==='outside'?'click':'key',reason==='escape'?27:0);
   await wait(()=>!info('changes').open,'coordinator '+reason+' closes');assert.equal(info('changes').focused,true);capture('coordinator-'+reason+'-closed');}
  for(const collapsed of [true,false]){await click('git-options');await wait(()=>info('changes').open,'Git bulk');const m=await hoverMenu('git-options',0,false);await point(m.x+60*zoom,m.y+22*zoom,'click');await wait(()=>!info('changes').open&&info('changes').collapsed===collapsed,'Git bulk choice');capture('git-'+mode+(collapsed?'-collapsed':'-expanded'));}
  if(mode==='coordinator')for(const [scope,index]of [['all',2],['tasks',1]]){await click('git-options');await wait(()=>info('changes').open,'Git scope');const m=await hoverMenu('git-options',0,false);capture(scope==='all'?'git-current-selected-menu':'git-all-selected-menu');await point(m.x+60*zoom,m.y+(8+30+32+14+30*(index-1))*zoom,'click');await wait(()=>!info('changes').open&&info('changes').scope===scope&&!info('changes').cold&&info('changes').rows===(scope==='all'?4:2),'Git scope inventory');capture('git-'+scope);}
 }
 fs.writeFileSync(control,JSON.stringify({mode:'coordinator',bottom:true}));await wait(()=>info('agents').bottom,'bottom layout');
 // Scan the bottom strip for the relocated Agents trigger, then assert real flip.
 for(let y=size.height-75*zoom;y<size.height;y+=10*zoom)await point(248*zoom,y);
 await click('agents-options');await wait(()=>info('agents').open,'bottom menu opens');const b=trigger('agents-options');await point(b.x-80*zoom,b.y-50*zoom);await sleep(300);const m=menuBounds('agents-options');assert.ok(m.y<b.y&&m.y+m.height<=b.y+2,'Bottom-edge menu flips above');capture('agents-bottom-flip');await click('agents-options');await wait(()=>!info('agents').open,'bottom close');
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(logfile,'utf8'),/render failed|previous render did not complete|child\(value\) expects/);
  // Read screenshot pixels, not renderer state, for the two reported visual regressions.
 const samples=[];
 for(const [id,,heading]of [['spaces-options','spaces',true],['agents-options','agents',false],['git-options','changes',false]]) {
  const frame=receipt.frames.find(f=>f.name===id+'-row-hover'),m=frame.geometry['fixture.menu.'+id+'-menu'];
  samples.push({name:id+'-row-hover',x:m.x+7*zoom,y:m.y+(8+(heading?32:0)+14)*zoom});
  const b=frame.geometry['fixture.trigger.'+id];
  for(const name of [id+'-toggle-closed-pointer-away',id+'-escape-closed'])for(const [part,x]of [['button',b.x+4*zoom],['header',b.x-4*zoom]])samples.push({name,part,x,y:b.y+b.height/2});
 }
 // Popup opens at the fixture + press; its first production menu row starts at 5px.
 samples.push({name:'standard-plus-row-hover',x:receipt.plusMenu.x+7*zoom,y:receipt.plusMenu.y+18*zoom});
 const pixels=path.join(root,'pixels.ps1');fs.writeFileSync(pixels,`Add-Type -AssemblyName System.Drawing; $samples=Get-Content -Raw '${path.join(root,'pixel-samples.json').replaceAll("'","''")}'|ConvertFrom-Json; $out=@(); foreach($s in $samples){$image=[System.Drawing.Bitmap]::FromFile((Join-Path '${root.replaceAll("'","''")}' ($s.name+'.png')));$scale=$image.Width/${size.width};$c=$image.GetPixel([int]($s.x*$scale),[int]($s.y*$scale));$out+=@{name=$s.name;part=$s.part;r=[int]$c.R;g=[int]$c.G;b=[int]$c.B};$image.Dispose()};ConvertTo-Json -Compress -InputObject $out`);
 fs.writeFileSync(path.join(root,'pixel-samples.json'),JSON.stringify(samples));
 receipt.pixels=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pixels],{encoding:'utf8'}));
 const rgb=p=>[p.r,p.g,p.b],closeColor=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<=4),selected=JSON.parse(fs.readFileSync(path.join(home,'themes/Custom.json'))).colors.selected.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
 for(const p of receipt.pixels.filter(p=>p.name.endsWith('row-hover')))assert.ok(closeColor(rgb(p),selected),'Standard selected hover pixels '+JSON.stringify(p));
 for(const p of receipt.pixels.filter(p=>p.part==='button'))assert.ok(closeColor(rgb(p),rgb(receipt.pixels.find(q=>q.name===p.name&&q.part==='header'))),'Closed focused trigger blends into header '+JSON.stringify(p));
 receipt.passed=true;
} finally {
 try{capture('final');}catch{}try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(receipt.coreStop.stopped,true);
}
console.log(JSON.stringify({root,passed:receipt.passed,stopped:receipt.stopped,coreStop:receipt.coreStop},null,2));
