// Real packaged service/launcher, private fixtures only. No live sites or challenge interaction.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';
import {createRequire} from 'node:module';import {once} from 'node:events';import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url),{candidates}=require('../src/services/browser/browser.cjs'),{WebSocket}=require('../src/services/private-actions/vendor/ws');
const delay=ms=>new Promise(r=>setTimeout(r,ms)),alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
if(process.platform!=='win32'||process.arch!=='x64'){console.log('headed service: Windows x64 native cases unavailable; headless fallback covered separately');process.exit(0);}
const {start}=require('../dist/lib/browser/service.cjs'),{desktopGone}=require('../dist/lib/browser/launch.cjs');
if(JSON.parse(execFileSync(path.resolve('dist/lib/browser/desktop-launcher.exe'),['--check'],{windowsHide:true,encoding:'utf8'})).elevated){console.log('Headed service: elevated context refused by policy; normal-user native streams are not certified here. Launcher test verifies pre-creation refusal.');process.exit(0);}
const scratch=path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts');await fs.mkdir(scratch,{recursive:true});const root=await fs.mkdtemp(path.join(scratch,'headed-service-'));
const reports=[],events=[],cookieReads=[],server=http.createServer((req,res)=>{if(req.url.startsWith('/event?'))events.push(Object.fromEntries(new URL(req.url,'http://localhost').searchParams));if(req.url==='/retained')cookieReads.push(req.headers.cookie??'');res.writeHead(200,{'content-type':'text/html',...(req.url==='/'?{'Set-Cookie':'owned=durable; Max-Age=3600; Path=/; SameSite=Lax'}:{})});res.end('<!doctype html><title>Owned headed fixture</title><style>body{margin:0;background:#fdfdfd;height:4000px}input{width:200px;height:60px}div{width:100px;height:100px;background:red;animation:m 1s infinite alternate}@keyframes m{to{transform:translateX(300px)}}</style><input oninput="fetch(\'/event?text=\'+encodeURIComponent(this.value))"><div></div><script>onmousedown=e=>fetch(\'/event?kind=down\');onmouseup=e=>fetch(\'/event?kind=up\');onscroll=()=>fetch(\'/event?scroll=\'+scrollY);</script>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/`,sockets=[],owners=[];
const until=async f=>{for(let n=0;n<200;n++){if(await f())return;await delay(50);}throw Error('Headed service proof timed out');};
let seq=0;const frames=new Map();
const connect=async info=>{const ws=new WebSocket(`ws://127.0.0.1:${info.port}`);sockets.push(ws);await once(ws,'open');const response=once(ws,'message');ws.send(JSON.stringify({auth:info.capability}));const auth=JSON.parse((await response)[0]);assert.equal(auth.mode,'headed-desktop');assert.equal(auth.protocol,info.protocol);frames.set(ws,[]);ws.on('message',raw=>{const m=JSON.parse(raw);if(m.event==='frame'){frames.get(ws).push(m.frame);ws.send(JSON.stringify({id:++seq,op:'frameAck',args:{path:m.frame.path}}));}});return ws;};
const call=(ws,op,args={})=>new Promise((resolve,reject)=>{const id=++seq,t=setTimeout(()=>{ws.off('message',receive);reject(Error(op+' timed out'));},12000);function receive(raw){const m=JSON.parse(raw);if(m.id===id){clearTimeout(t);ws.off('message',receive);m.error?reject(Error(m.error)):resolve(m.result);}}ws.on('message',receive);ws.send(JSON.stringify({id,op,args}));});
try{
 for(const exe of [...new Set(candidates())].filter(x=>/^(?:.*[\\/])(?:msedge|chrome)\.exe$/i.test(x))){
  try{await fs.access(exe);}catch{continue;}
  const home=path.join(root,String(reports.length));await fs.mkdir(home);const info=await start(home,exe),owner=JSON.parse(await fs.readFile(path.join(home,'data/browser/owner.json')));owners.push({home,...owner});assert.equal(info.mode,'headed-desktop');assert.ok(owner.helperPid&&owner.browserPid&&owner.helperCreated&&owner.browserCreated&&owner.desktop);
  const a=await connect(info),b=await connect(info);await call(a,'acquire',{pane:'p1',url});await call(b,'acquire',{pane:'p2',url});
  await call(a,'resize',{width:400,height:300,generation:1,zoom:1,quality:'high',displayScale:1});await call(b,'resize',{width:400,height:300,generation:1,zoom:1,quality:'medium',displayScale:1});
  await until(()=>frames.get(a).length>2&&frames.get(b).length>2);
  await call(a,'mouse',{type:'mouseMoved',x:80,y:30});await call(a,'mouse',{type:'mousePressed',x:80,y:30,button:'left',buttons:1,clickCount:1});await call(a,'mouse',{type:'mouseReleased',x:80,y:30,button:'left',buttons:0,clickCount:1});await call(a,'paste',{text:'human input fixture'});await until(()=>events.some(e=>e.text==='human input fixture'));
  await call(a,'mouse',{type:'mouseWheel',x:150,y:160,deltaY:200,deltaX:0});await until(()=>events.some(e=>Number(e.scroll)>0));
  await call(a,'sync',{enabled:true,panes:['p1','p2']});await call(b,'release');assert.equal(alive(owner.browserPid),true,'closing one pane keeps browser');await call(a,'release');await until(()=>!alive(owner.pid));assert.equal(alive(owner.helperPid),false);assert.equal(alive(owner.browserPid),false);assert.equal(await desktopGone(owner.desktop),true);
  // Durable profile is not deleted on normal shutdown; explicit restart gets a new owner/desktop.
  const marker=path.join(home,'data/browser/profile/keep');await fs.writeFile(marker,'durable');const restarted=await start(home,exe),crashed=JSON.parse(await fs.readFile(path.join(home,'data/browser/owner.json')));owners.push({home,...crashed});const c=await connect(restarted);const beforeCookies=cookieReads.length;await call(c,'acquire',{pane:'crash',url:url+'retained'});await until(()=>frames.get(c).length>1);assert.ok(cookieReads.slice(beforeCookies).some(value=>value.includes('owned=durable')),'ordinary site-set cookie survives normal close/restart, without setting it on the restart response');
  process.kill(crashed.pid);await until(()=>!alive(crashed.pid)&&!alive(crashed.helperPid)&&!alive(crashed.browserPid));assert.equal(await desktopGone(crashed.desktop),true);assert.equal(await fs.readFile(marker,'utf8'),'durable');
  reports.push({engine:path.basename(exe),browser:info.browserVersion,mode:info.mode,frames:[frames.get(a).length,frames.get(b).length],input:true,normalCleanup:true,workerCrashCleanup:true,desktopGone:true,profilePreserved:true,ordinaryCookiePreserved:true});
 }
 assert.ok(reports.length,'at least one installed browser required');console.log(JSON.stringify({passed:true,reports}));await fs.writeFile(path.join(scratch,'headed-service-receipt.json'),JSON.stringify({passed:true,reports},null,2));
}finally{
 for(const ws of sockets)ws.terminate();
 for(const owner of owners){if(alive(owner.pid)){try{process.kill(owner.pid);}catch{}}}
 for(const owner of owners)await until(()=>!alive(owner.pid)&&!alive(owner.helperPid)&&!alive(owner.browserPid));
 await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
