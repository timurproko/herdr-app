// Opt-in Windows proof, only disposable App/Core/browser/server ownership.
// HERDR_APP_BIN=<verified 0.1.18> node tests/features/browser-polish-native.mjs --run --output <outside> --zoom 1.3 [--baseline <commit>]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null);
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.25,1.3,1.5].includes(zoom));
const bin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(bin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(bin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`${baseline?'before':'after'}-${zoom}-`)),home=path.join(root,'home');fs.mkdirSync(home);
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`browser-polish-${Date.now()}`,HERDR_APP_ID:`browser-polish-${Date.now()}`,HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
deploy(build().output,home,{repair:false});
if(baseline){const config=JSON.parse(execFileSync('git',['show',`${baseline}:customization.json`],{encoding:'utf8'}));for(const [dest,source]of Object.entries(config.files))if((dest.startsWith('mods/')||dest.includes('/lib/browser/'))&&/\.(js|cjs)$/.test(source)&&fs.existsSync(path.join(home,dest)))put(dest,execFileSync('git',['show',`${baseline}:${source}`],{encoding:'utf8'}));}
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'BrowserPolish','frame.welcomed':'skipped','custom.plugins':{browser:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}}});
put('layouts/BrowserPolish.json',{id:'root',type:'column',theme:'Custom',children:[{id:'bar',type:'block',size:{px:40},content:{mod:'custom-tabs'}},{id:'control',type:'block',size:{px:24},content:{mod:'custom-workspace-chrome'}},{id:'main',type:'block',content:{tab:'active',pane:{lone:true,background:'background',header:{size:{px:32},content:{mod:'custom-pane'}}}}}]});
put('mods/custom-workspace-chrome/main.js',`import {View,div} from 'gpui-kit';import {pluginEvent,pluginById,setPluginEnabled} from './plugins.js';import {theme,nextCommand,openOverlay} from './host.js';export default class Fixture extends View{init(p,cx){pluginEvent('sidebar.sync',{owner:this,cx});cx.spawn(async cx=>{for(;;){const c=await nextCommand();if(c==='proof-menu')openOverlay({mod:'custom-new-menu',kind:'popup',frame:'none',width:320,height:580});if(c==='proof-settings'){setPluginEnabled(pluginById('browser'),false);openOverlay({mod:'custom-settings',kind:'dialog',frame:'none',width:900,height:620,props:{section:'plugins',plugin:'browser'}});}}});}render(cx){pluginEvent('sidebar.sync',{owner:this,cx});return div().bg(theme().chrome).child('Disposable Browser polish · ${zoom*100}% app zoom');}}`);
const settingsDir='mods/custom-settings/';put(settingsDir+'production.js',fs.readFileSync(path.join(home,settingsDir+'main.js'),'utf8'));put(settingsDir+'main.js',`import Production from './production.js';export default class Fixture extends Production{init(p,cx){super.init(p,{focus_handle:()=>cx.focus_handle(),notify:()=>cx.notify(),spawn(){},timer:{after(){return{cancel(){}}},every(){return{cancel(){}}}}});} }`);
const browserDir='mods/custom-browser/';put(browserDir+'production.js',fs.readFileSync(path.join(home,browserDir+'main.js'),'utf8'));
put(browserDir+'main.js',`import Browser from './production.js';import {setShared,nextCommand} from './host.js';export default class Fixture extends Browser{init(p,cx){super.init(p,cx);cx.timer.every(500,()=>{const snapshot={pane:this.pane,state:this.state,frame:this.frame,root:this.root,pageSize:this.pageSize,received:this.received,iframes:this.iframeCount,cursor:this.cursor,display:this.display,capture:this.capture,viewportGeneration:this.viewportGeneration,menuBounds:this.optionsBounds,optionsOpen:Boolean(this.options),frames:this.fps.total,fps:this.fps.value(),at:Date.now()};setShared('fixture.browser',snapshot);if(this.pane)setShared('fixture.browser.'+this.pane,snapshot);});cx.spawn(async cx=>{for(;;){const c=await nextCommand();if(c.startsWith('navigate:'))this.go(c.slice(9),cx);if(c.startsWith('display:')){const [_,zoom,quality]=c.split(':');this.changeDisplay({zoom:Number(zoom),quality},cx);} }});}menuKey(e,cx,...args){this.keyTrace??=[];this.keyTrace.push({key:e.key,at:this.options?.at});setShared('fixture.menuKeys',this.keyTrace.slice(-20));return super.menuKey(e,cx,...args);}changeDisplay(patch,...args){setShared('fixture.displayAction',patch);return super.changeDisplay(patch,...args);}mouse(type,e,extra){setShared('fixture.pointer',{type,point:e.local_position,bounds:e.bounds,box:this.box()});return super.mouse(type,e,extra);}}`);
const events=[];
const fixture=`<!doctype html><meta charset=utf-8><title>Browser geometry proof</title><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#fff;color:#123;font:18px Arial}.grid{height:100vh;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}.cell{border:2px solid #123;padding:12px;background:#dceffc}.cell:hover{background:#96e9bd;cursor:pointer}#cross{position:fixed;pointer-events:none;width:15px;height:15px;border:2px solid red;border-radius:50%;transform:translate(-50%,-50%)}#read{position:fixed;top:45%;left:30%;pointer-events:none;background:#fff;padding:6px}iframe{position:absolute;right:4%;bottom:4%;width:180px;height:75px;border:2px solid #123}.box{pointer-events:none;position:absolute;width:60px;height:30px;background:#e98a21;top:45%;animation:move 2s linear infinite alternate}@keyframes move{from{left:5%}to{left:85%}}</style><div class=grid>${Array.from({length:9},(_,i)=>`<div class=cell data-cell=${i}>Cell ${i} · sharp text 0123456789</div>`).join('')}</div><div class=box></div><div id=read>Click corners and centre</div><div id=cross></div><iframe src=IFRAME_URL></iframe><script>document.querySelectorAll('.cell').forEach(e=>e.addEventListener('pointerenter',()=>fetch('/event?kind=hover&cell='+e.dataset.cell)));addEventListener('pointerdown',e=>{cross.style.left=e.clientX+'px';cross.style.top=e.clientY+'px';read.textContent='received '+e.clientX+','+e.clientY+' cell '+e.target.dataset.cell;fetch('/event?'+new URLSearchParams({x:e.clientX,y:e.clientY,cell:e.target.dataset.cell,width:innerWidth,height:innerHeight,dpr:devicePixelRatio}))});</script>`;
const iframe=http.createServer((req,res)=>{if(req.url.startsWith('/event?'))events.push({iframe:true,...Object.fromEntries(new URL(req.url,'http://localhost').searchParams)});res.writeHead(200,{'content-type':'text/html'});res.end(`<label style="font:20px Arial"><input type=checkbox onchange="fetch('/event?checked='+this.checked)"> Checkbox</label><script>const r=document.querySelector('input').getBoundingClientRect();fetch('/event?kind=ready&x='+(r.x+r.width/2)+'&y='+(r.y+r.height/2));</script>`);});
await new Promise(r=>iframe.listen(0,'127.0.0.1',r));
const server=http.createServer((req,res)=>{if(req.url.startsWith('/event?'))events.push(Object.fromEntries(new URL(req.url,'http://localhost').searchParams));res.writeHead(200,{'content-type':'text/html'});res.end(fixture.replace('IFRAME_URL',`http://localhost:${iframe.address().port}/`));});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`;
const pointer=path.join(root,'pointer.ps1');fs.writeFileSync(pointer,`param([int]$AppPid,[double]$X,[double]$Y,[string]$Action,[int]$Key)
Add-Type @'
using System;using System.Runtime.InteropServices;public class P{[StructLayout(LayoutKind.Sequential)]public struct Point{public int X,Y;}[DllImport("user32.dll")]public static extern bool GetCursorPos(out Point p);[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref Point p);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern uint GetDpiForWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
[void][P]::SetProcessDPIAware();if($Action-eq 'restore'){[void][P]::SetCursorPos([int]$X,[int]$Y);'{}';exit};$original=New-Object P+Point;[void][P]::GetCursorPos([ref]$original);$h=(Get-Process -Id $AppPid).MainWindowHandle;if(!$h){throw 'Disposable window missing'};$d=[P]::GetDpiForWindow($h)/96.0;if($Action-eq 'key'){[void][P]::PostMessage($h,0x100,[IntPtr]$Key,[IntPtr]0);[void][P]::PostMessage($h,0x101,[IntPtr]$Key,[IntPtr]0);'{}';exit};$px=[int]($X*$d);$py=[int]($Y*$d);$screen=New-Object P+Point;$screen.X=$px;$screen.Y=$py;[void][P]::ClientToScreen($h,[ref]$screen);[void][P]::SetForegroundWindow($h);[void][P]::SetCursorPos($screen.X,$screen.Y);$p=[IntPtr](($py -shl 16)-bor($px-band 65535));[void][P]::PostMessage($h,0x200,[IntPtr]0,$p);if($Action-eq 'click'){[void][P]::PostMessage($h,0x201,[IntPtr]1,$p);Start-Sleep -Milliseconds 40;[void][P]::PostMessage($h,0x202,[IntPtr]0,$p)};@{dpiScale=$d;x=$X;y=$Y;original=@{x=$original.X;y=$original.Y}}|ConvertTo-Json -Compress`);
const fd=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(bin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(bin,args,{env,encoding:'utf8',timeout:20000});
let currentPane;
const shared=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'))),sample=()=>shared()[currentPane?'fixture.browser.'+currentPane:'fixture.browser'];
const wait=async(f,ms=25000)=>{for(let n=0;n<ms/200;n++){try{const r=f();if(r)return r;}catch{}await sleep(200);}throw Error('Native proof timed out');};
const receipt={root,zoom,baseline,pid:child.pid,executableSha256:sha(fs.readFileSync(bin)),sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),screenshots:[],clicks:[]};let seed,owner;
const shot=name=>{app(['shot',path.join(root,name+'.png')]);receipt.screenshots.push(name);};
const point=async(x,y,action='move',key=0)=>{const r=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',pointer,'-AppPid',String(child.pid),'-X',String(x),'-Y',String(y),'-Action',action,'-Key',String(key)],{encoding:'utf8',timeout:10000}));await sleep(250);return r;};
try{
 await wait(()=>{app(['status']);return true;});app(['do','space.new',JSON.stringify({name:'Disposable Browser',argv:[process.execPath,'-e','setTimeout(()=>{},120000)']})]);seed=JSON.parse(app(['ls']));
 app(['do','tab.new',JSON.stringify({name:'Browser',mod:'custom-browser'})]);await wait(()=>sample()?.state==='ready');currentPane=sample().pane;shot('blank-pane-tab-fps');
 app(['do','custom-browser.navigate:'+url]);await wait(()=>sample()?.frames>=5);owner=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json')));
 receipt.nativePointer=await point(200,250);const bounds=await wait(()=>shared()['fixture.pointer']?.bounds);receipt.pageBounds=bounds;receipt.first=sample();shot('grid-before-clicks');
 for(const [name,rx,ry]of [['top-left',.06,.08],['top-right',.94,.08],['centre',.5,.5],['bottom-left',.06,.92],['bottom-right',.99,.99]]){
  const before=events.length;await point(bounds.x+bounds.width*rx,bounds.y+bounds.height*ry,'click');await sleep(300);const received=events.slice(before);receipt.clicks.push({name,rx,ry,received,pointer:shared()['fixture.pointer']});
  if(!baseline){const event=received.find(e=>!e.iframe&&e.kind!=='hover');assert.ok(event,'Native grid received '+name);assert.equal(Number(event.cell),Math.floor(ry*3)*3+Math.floor(rx*3));assert.ok(Math.abs(Number(event.x)-rx*Number(event.width))<=1&&Math.abs(Number(event.y)-ry*Number(event.height))<=1,'Pointer/received crosshair agree '+name);}
  shot('click-'+name);
 }
 if(!baseline){
  await point(bounds.x+bounds.width*.15,bounds.y+bounds.height*.15);await point(bounds.x+bounds.width*.8,bounds.y+bounds.height*.8);await wait(()=>events.filter(e=>e.kind==='hover').at(-1)?.cell==='8'&&sample()?.cursor==='pointer');receipt.hover={last:events.filter(e=>e.kind==='hover').at(-1),cursor:sample().cursor};shot('hover-final-cell');
  const child=await wait(()=>events.find(e=>e.iframe&&e.kind==='ready'));await wait(()=>sample()?.iframes>=1);receipt.oopifTargets=sample().iframes;
  const width=Number(receipt.clicks.at(-1).received.find(e=>e.width)?.width),height=Number(receipt.clicks.at(-1).received.find(e=>e.height)?.height);
  await point(bounds.x+(width*.96-180+2+Number(child.x))*bounds.width/width,bounds.y+(height*.96-75+2+Number(child.y))*bounds.height/height,'click');await wait(()=>events.some(e=>e.iframe&&e.checked==='true'));receipt.iframeChecked=true;shot('cross-origin-checkbox');
 }
 if(!baseline&&process.argv.includes('--controls')){
  await point(bounds.x+bounds.width-14*zoom,bounds.y-17*zoom);const more=await wait(()=>sample()?.menuBounds);const right=more.x+more.width,top=more.y+more.height+2*zoom;
  await point(more.x+more.width/2,more.y+more.height/2,'click');await wait(()=>sample()?.optionsOpen);shot('browser-options');
  await point(right-24*zoom,top+22*zoom,'click');await wait(()=>sample()?.display?.zoom===1.25);assert.equal(sample().optionsOpen,true,'Zoom step keeps menu open');shot('browser-zoom-125');
  await point(0,0,'key',37);await wait(()=>sample()?.display?.zoom===1);await point(0,0,'key',36);await point(0,0,'key',13);await wait(()=>sample()?.display?.quality==='low'&&!sample()?.optionsOpen);receipt.nativeOptions=true;
  app(['do','tab.new',JSON.stringify({name:'Quality inheritance',mod:'custom-browser',props:{url}})]);const newPane=JSON.parse(app(['status'])).focused_pane;
  const inherited=await wait(()=>{const s=shared()['fixture.browser.'+newPane];return s?.state==='ready'?s:false;});assert.deepEqual(inherited.display,{zoom:1,quality:'low'});receipt.inheritedDisplay=inherited.display;shot('new-tab-remembers-quality');app(['do','tab.close']);await sleep(500);
  // Restore High through the same captured production action before matrix trials.
  receipt.matrix=[];
  for(const quality of process.argv.includes('--no-matrix')?[]:['low','medium','high','max'])for(const pageZoom of [.75,1,1.25,1.5]){
   const generation=sample().frame.viewport.generation;app(['do',`custom-browser.display:${pageZoom}:${quality}`]);await wait(()=>{const s=sample();return s.display.quality===quality&&s.display.zoom===pageZoom&&s.frame?.viewport?.generation>generation&&s.frame?.viewport?.generation===s.viewportGeneration;});
   const trial={quality,zoom:pageZoom,capture:sample().capture,frame:sample().frame,clicks:[]};
   for(const [rx,ry]of [[.06,.08],[.94,.08],[.5,.5],[.06,.92],[.99,.99]]){
    const before=events.length;await point(bounds.x+bounds.width*rx,bounds.y+bounds.height*ry,'click');const event=await wait(()=>events.slice(before).find(e=>e.width));
    assert.equal(Number(event.cell),Math.floor(ry*3)*3+Math.floor(rx*3));const error={x:Math.abs(Number(event.x)-rx*Number(event.width)),y:Math.abs(Number(event.y)-ry*Number(event.height))};assert.ok(error.x<=1&&error.y<=1,JSON.stringify({quality,pageZoom,error}));trial.clicks.push({rx,ry,event,error});
   }
   const last=trial.clicks.at(-1).event;const count=events.filter(e=>e.iframe&&e.checked).length;
   await point(bounds.x+(Number(last.width)*.96-180+2+Number(events.find(e=>e.iframe&&e.kind==='ready').x))*bounds.width/Number(last.width),bounds.y+(Number(last.height)*.96-75+2+Number(events.find(e=>e.iframe&&e.kind==='ready').y))*bounds.height/Number(last.height),'click');await wait(()=>events.filter(e=>e.iframe&&e.checked).length>count);trial.iframeToggle=true;receipt.matrix.push(trial);shot(`quality-${quality}-zoom-${pageZoom}`);
  }
  app(['do','custom-browser.display:1:high']);await wait(()=>sample().display.zoom===1&&sample().display.quality==='high'&&sample().frame.viewport.width===1280);
 }
 const start=sample();await sleep(8000);const end=sample();receipt.animation={milliseconds:end.at-start.at,publishedFps:(end.frames-start.frames)*1000/(end.at-start.at),receivedFps:(end.received-start.received)*1000/(end.at-start.at)};shot('animation');receipt.events=events;
 app(['do','custom-workspace-chrome.proof-menu']);await sleep(1000);shot('plus-menu');app(['do','overlay.close']);
 app(['do','custom-workspace-chrome.proof-settings']);await sleep(1000);shot('disabled-plugin-card');app(['do','overlay.close']);
 receipt.status=JSON.parse(app(['status']));receipt.passed=!receipt.status.errors?.length;
}catch(e){receipt.error=String(e.stack??e);try{receipt.last=sample();receipt.menuKeys=shared()['fixture.menuKeys'];receipt.displayAction=shared()['fixture.displayAction'];}catch{}}
finally{
 try{shot('final');}catch{}
 if(receipt.nativePointer?.original){try{await point(receipt.nativePointer.original.x,receipt.nativePointer.original.y,'restore');receipt.pointerRestored=true;}catch(e){receipt.pointerRestoreError=String(e);}}
 try{app(['do','app.quit']);}catch{}await sleep(1000);if(child.exitCode===null){child.kill();await sleep(500);}receipt.appStopped=child.exitCode!==null||child.signalCode!==null;
 const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
 // A closed desktop has no lifecycle renewals: allow the exact service's bounded lease cleanup.
 if(owner&&alive(owner.pid))await sleep(50000);
 receipt.serviceStopped=!owner||!alive(owner.pid);receipt.browserStopped=!owner?.browserPid||!alive(owner.browserPid);
 if(owner&&!receipt.serviceStopped){process.kill(owner.pid);receipt.forcedServiceStop=true;}
 if(owner?.browserPid&&!receipt.browserStopped){process.kill(owner.browserPid);receipt.forcedBrowserStop=true;}
 try{for(const space of seed?.spaces??[])for(const tab of space.tabs??[])for(const t of tab.terminals??[])execFileSync(core,['kill',t.terminal],{env,timeout:10000});}catch{}
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 await Promise.all([new Promise(r=>server.close(r)),new Promise(r=>iframe.close(r))]);receipt.serversStopped=true;fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(receipt.error||!receipt.passed||receipt.forcedServiceStop||receipt.forcedBrowserStop)process.exitCode=1;
