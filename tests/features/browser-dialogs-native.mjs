// Local deterministic dialogs only; no site challenges. Packaged helper + production service.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import {createRequire} from 'node:module';import {watchDesktop} from '../support/browser-desktop-watch.mjs';
assert.ok(process.argv.includes('--run'));const out=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(process.cwd(),out).startsWith('..'));await fs.mkdir(out,{recursive:true});
const require=createRequire(import.meta.url),{executable}=require('../../src/services/browser/browser.cjs'),{startBrowser}=require('../../dist/lib/browser/launch.cjs'),{BrowserService}=require('../../src/services/browser/service.cjs');
const home=await fs.mkdtemp(path.join(out,'dialogs-')),profile=path.join(home,'profile');await fs.mkdir(profile);const notices=[],events=[],delay=ms=>new Promise(r=>setTimeout(r,ms)),until=async fn=>{for(let n=0;n<200;n++){if(await fn())return;await delay(50);}throw Error('Dialog proof timed out');};
const server=http.createServer((req,res)=>{if(req.url.startsWith('/event?'))events.push(Object.fromEntries(new URL(req.url,'http://localhost').searchParams));if(req.url==='/auth'){res.writeHead(401,{'WWW-Authenticate':'Basic realm="Owned fixture"'});res.end('Authentication required');return;}res.writeHead(200,{'content-type':'text/html'});res.end(`<style>body{margin:0}button,input{display:block;width:300px;height:60px}</style><button onclick="alert('Owned test');fetch('/event?alert=returned')">Alert</button><button onclick="fetch('/event?confirm='+confirm('Owned test'))">Confirm</button><button onclick="fetch('/event?prompt='+prompt('Owned test'))">Prompt</button><input type=file><button onclick="open('about:blank');fetch('/event?popup=attempted')">Popup</button><button onclick="print();fetch('/event?print=returned')">Print</button>`);});
const receipt={home};let failure,launched,service,stopObserver;
try{
 if(process.argv.includes('--observe'))stopObserver=await watchDesktop(home);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 launched=await startBrowser(executable(),profile,2,'a'.repeat(32));const {pipe}=launched;receipt.mode=launched.mode;assert.equal(launched.mode,'headed-desktop','dialog qualification cannot use fallback');
 service=new BrowserService(home,pipe,{mode:launched.mode});const socket={readyState:1,send(raw){const m=JSON.parse(raw);if(m.event==='notice')notices.push(m.text);if(m.event==='frame')service.operation(socket,'frameAck',{path:m.frame.path}).catch(()=>{});}};
 receipt.browser=(await pipe.send('Browser.getVersion')).product;await pipe.send('Browser.setDownloadBehavior',{behavior:'deny'});await pipe.send('Target.setDiscoverTargets',{discover:true});await service.operation(socket,'acquire',{pane:'p',url:`http://127.0.0.1:${server.address().port}/`});await service.operation(socket,'resize',{width:400,height:500,generation:1,zoom:1,quality:'medium'});await until(()=>socket.tab.frame?.viewport?.generation===1&&!socket.tab.loading);
 receipt.webdriver=(await pipe.send('Runtime.evaluate',{expression:'navigator.webdriver',returnByValue:true},socket.tab.session)).result.value;assert.equal(receipt.webdriver,true,'ordinary automation reporting is not hidden');
 const click=async y=>{await service.operation(socket,'mouse',{type:'mousePressed',x:80,y,button:'left',buttons:1,clickCount:1});await service.operation(socket,'mouse',{type:'mouseReleased',x:80,y,button:'left',buttons:0,clickCount:1});};
 await click(30);await until(()=>events.some(e=>e.alert==='returned'));await click(90);await until(()=>events.some(e=>e.confirm==='false'));await click(150);await until(()=>events.some(e=>e.prompt==='null'));await click(210);await until(()=>notices.some(x=>x.includes('File selection')));await click(270);await until(()=>events.some(e=>e.popup==='attempted'));
 await delay(300);const targets=await pipe.send('Target.getTargets');assert.ok(!targets.targetInfos.some(t=>t.openerId),'popup closed');
 await click(330);await delay(500);receipt.printReturned=events.some(e=>e.print==='returned');
 if(!receipt.printReturned){
  // Printing is unsupported: exercise the person's existing explicit Reload action,
  // not automatic navigation recovery in production or a fake window.print override.
  const alerts=events.filter(e=>e.alert==='returned').length;
  await service.operation(socket,'reload');await until(()=>!socket.tab.loading);await delay(200);
  await click(30);await until(()=>events.filter(e=>e.alert==='returned').length>alerts);receipt.printRecovery='explicit reload';
 }
 await until(async()=>!(await pipe.send('Target.getTargets')).targetInfos.some(t=>/^(chrome|edge):\/\/print/.test(t.url)));receipt.printPreviewClosed=true;
 // A 401 is not exhaustive OS credential-dialog proof; it must remain on the owned desktop.
 try{await service.operation(socket,'navigate',{url:`http://127.0.0.1:${server.address().port}/auth`});receipt.authResult='navigation returned';}catch{receipt.authResult='bounded navigation refusal';}await delay(800);receipt.authNavigationAttempted=true;receipt.events=events;receipt.notices=notices;receipt.passed=true;
}catch(e){failure=e;receipt.error=String(e.stack??e);if(launched)try{receipt.targets=(await launched.pipe.send('Target.getTargets')).targetInfos.map(t=>({id:t.targetId,type:t.type,url:t.url,opener:t.openerId}));}catch{}}

finally{
 receipt.events=events;receipt.notices=notices;
 await service?.stop().catch(()=>{});if(launched){await launched.pipe.send('Browser.close').catch(()=>{});receipt.desktopAndTreeStopped=await launched.stop();}
 server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));receipt.serverStopped=true;
 if(stopObserver)try{const observation=await stopObserver();receipt.observer={newWindows:observation.windows.length,exposed:observation.windows.filter(x=>x.window.visible||x.window.foreground).length,taskbar:observation.taskbar.length,maxSampleGapMs:observation.maxSampleGapMs};assert.equal(receipt.observer.exposed,0);assert.equal(receipt.observer.taskbar,0);}catch(e){failure=e;receipt.observerError=String(e);}
 // Keep observer receipts, but no running process, profile or frame cache.
 if(receipt.desktopAndTreeStopped)await fs.rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});await fs.writeFile(path.join(home,'receipt.json'),JSON.stringify(receipt,null,2));await fs.writeFile(path.join(out,'dialogs-receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt));if(failure||!receipt.desktopAndTreeStopped)process.exitCode=1;
