// Opt-in: actual installed Lavish + private headless Browser/CDP, no native foreground or live sessions.
// node tests/features/lavish-protocol.mjs --run --package <lavish package> --output <outside checkout>
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import net from 'node:net';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createRequire} from 'node:module';
import {once} from 'node:events';
const require=createRequire(import.meta.url),{BrowserService,browserArgs}=require('../../src/services/browser/service.cjs');
const {Pipe}=require('../../src/services/browser/transport.cjs'),{executable}=require('../../src/services/browser/browser.cjs');
const {WebSocket}=require('../../src/services/private-actions/vendor/ws');
const arg=k=>process.argv[process.argv.indexOf(k)+1];assert.ok(process.argv.includes('--run'));
const output=path.resolve(arg('--output')),pkg=path.resolve(arg('--package'));
assert.ok(path.relative(process.cwd(),output).startsWith('..'));await fs.mkdir(output,{recursive:true});
const root=await fs.mkdtemp(path.join(output,'protocol-')),file=path.join(root,'artifact.html');
await fs.writeFile(file,'<!doctype html><html style="background:white"><meta charset="utf-8"><title>Lavish protocol fixture</title><body><h1>Artifact only</h1><p id="note">A disposable local review.</p></body></html>');
const listener=net.createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));
const base=`http://127.0.0.1:${port}`,cli=path.join(pkg,'dist/cli.mjs');
const env={...process.env,LAVISH_AXI_HOST:'127.0.0.1',LAVISH_AXI_LINK_HOST:'127.0.0.1',LAVISH_AXI_PORT:String(port),LAVISH_AXI_STATE_DIR:path.join(root,'state'),LAVISH_AXI_NO_OPEN:'1',LAVISH_AXI_TELEMETRY:'0',DO_NOT_TRACK:'1'};
let log='';const server=spawn(process.execPath,[cli,'server','--port',String(port)],{env,windowsHide:true,stdio:['ignore','pipe','pipe']});server.stdout.on('data',d=>log+=d);server.stderr.on('data',d=>log+=d);const serverExit=once(server,'exit');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async fn=>{for(let n=0;n<100;n++){try{const result=await fn();if(result)return result;}catch{}await sleep(100);}throw Error('Lavish fixture timed out');};
const request=(route,body)=>fetch(base+route,{method:body?'POST':'GET',headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(3000)});
const receipt={root,serverPid:server.pid};let browser,pipe,service,socket,ownsHealth=false;
try{
 await wait(async()=>{try{return (await request('/health')).ok;}catch{return false;}});
 const health=await (await request('/health')).json();assert.equal(health.version,'0.1.96');assert.equal(path.resolve(health.state_dir).toLowerCase(),path.join(root,'state').toLowerCase());assert.equal(server.exitCode,null);ownsHealth=true;receipt.lavish=health.version;
 const created=await (await request('/api/sessions',{file})).json();const url=base+'/session/'+created.key;
 const profile=path.join(root,'profile');await fs.mkdir(profile);browser=spawn(executable(),browserArgs(profile),{windowsHide:true,stdio:['ignore','ignore','pipe','pipe','pipe']});receipt.browserPid=browser.pid;pipe=new Pipe(browser);
 const version=await pipe.send('Browser.getVersion');receipt.browser=version.product;
 await pipe.send('Browser.setDownloadBehavior',{behavior:'deny'});
 service=new BrowserService(root,pipe,{reviewPort:port});await service.listen();
 const owner={readyState:1,send(){},close(){}};
 const acquired=await service.operation(owner,'acquire',{pane:'review',url,lavish:{url,machine:null}});assert.equal(acquired.url,url);
 const tab=service.tabs.get('review');
 const broker=await wait(async()=>{if(tab.loading)return false;return service.operation(owner,'lavishAttach',{nonce:'protocol-trial'});});
 socket=new WebSocket(`ws://127.0.0.1:${broker.port}`);await once(socket,'open');const auth=once(socket,'message');socket.send(JSON.stringify({review:broker.token}));assert.equal(JSON.parse((await auth)[0]).authenticated,true);
 let seq=0;const call=(action,text='',offset=-1,pages={})=>new Promise((resolve,reject)=>{
  const id=++seq,timer=setTimeout(()=>reject(Error('Review timeout')),5000);const receive=bytes=>{const r=JSON.parse(bytes);if(r.id===id){socket.off('message',receive);clearTimeout(timer);r.error?reject(Error(r.error)):resolve(r.result);}};socket.on('message',receive);socket.send(JSON.stringify({id,op:'lavish',args:{token:broker.token,action,text,offset,pages}}));
 });
 let state=await call('read');assert.equal(state.key,created.key);assert.equal(state.ended,false);
 await service.operation(owner,'resize',{width:1280,height:720});
 await wait(async()=>{const r=await pipe.send('Runtime.evaluate',{expression:'document.getElementById("layoutGateOverlay").hidden',returnByValue:true},tab.session);return r.result.value;});
 const geometry=await pipe.send('Runtime.evaluate',{expression:'JSON.stringify({header:getComputedStyle(document.querySelector(".bar")).display,panel:getComputedStyle(document.getElementById("panel")).display,frame:document.getElementById("artifact").getBoundingClientRect().toJSON(),height:innerHeight,width:innerWidth,sandbox:document.getElementById("artifact").getAttribute("sandbox")})',returnByValue:true},tab.session);
 receipt.geometry=JSON.parse(geometry.result.value);assert.equal(receipt.geometry.header,'none');assert.equal(receipt.geometry.panel,'none');assert.equal(receipt.geometry.frame.height,receipt.geometry.height);assert.ok(!receipt.geometry.sandbox.includes('allow-same-origin'));
 const image=await pipe.send('Page.captureScreenshot',{format:'png'},tab.session);await fs.writeFile(path.join(root,'content-only.png'),Buffer.from(image.data,'base64'));
 await service.operation(owner,'resize',{width:600,height:800});
 const mobile=await pipe.send('Runtime.evaluate',{expression:'({height:innerHeight,frame:document.getElementById("artifact").getBoundingClientRect().height,panel:getComputedStyle(document.getElementById("panel")).display})',returnByValue:true},tab.session);receipt.mobile=mobile.result.value;assert.equal(receipt.mobile.height,receipt.mobile.frame);assert.equal(receipt.mobile.panel,'none');
 await service.operation(owner,'resize',{width:1280,height:720});
 const action=(name,data)=>call(name,JSON.stringify(data));
 assert.equal((await action('annotation',{enabled:true})).annotation,true);
 assert.equal((await action('annotation',{enabled:true})).annotation,true);
 const child=await wait(()=>[...tab.iframes.keys()].at(-1));
 const evaluate=async(expression)=>{const r=await pipe.send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},child);if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await evaluate(`document.getElementById('note').click()`);
 await wait(()=>evaluate(`Boolean(document.querySelector('.lavish-annotation-root')?.shadowRoot?.querySelector('textarea'))`));
 await evaluate(`(()=>{const root=document.querySelector('.lavish-annotation-root').shadowRoot;const field=root.querySelector('textarea');field.value='Element annotation through retained SDK';field.dispatchEvent(new Event('input',{bubbles:true}));root.querySelector('.lavish-send').click();})()`);
 await wait(async()=>{state=await call('read');return state.queued.some(r=>r.text.includes('Element annotation through retained SDK'));});receipt.elementAnnotation=true;
 await evaluate(`(()=>{const el=document.getElementById('note'),range=document.createRange();range.selectNodeContents(el);getSelection().removeAllRanges();getSelection().addRange(range);el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));})()`);
 await wait(()=>evaluate(`Boolean(document.querySelector('.lavish-annotation-root')?.shadowRoot?.querySelector('textarea'))`));
 await evaluate(`(()=>{const root=document.querySelector('.lavish-annotation-root').shadowRoot;root.querySelector('textarea').value='Selected text annotation';root.querySelector('.lavish-send').click();})()`);
 await wait(async()=>{state=await call('read');return state.queued.some(r=>r.text.includes('Selected text annotation'));});receipt.textAnnotation=true;
 assert.equal((await action('annotation',{enabled:false})).annotation,false);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=','base64'),upload={id:'a'.repeat(32)+'-0',name:'native-proof.png',mime:'image/png',size:png.length};
 await action('uploadBegin',upload);await action('uploadChunk',{id:upload.id,offset:0,base64:png.toString('base64')});await action('uploadCommit',{id:upload.id});
 await wait(async()=>{state=await call('read');return state.attachments.some(r=>r.status==='ready');});receipt.imageReady=true;
 await call('draft','Native draft survives sidebar reconnect');await socket.close();
 socket=new WebSocket(`ws://127.0.0.1:${broker.port}`);await once(socket,'open');const auth2=once(socket,'message');socket.send(JSON.stringify({review:broker.token}));await auth2;
 state=await call('read');assert.equal(state.draft,'Native draft survives sidebar reconnect');
 const snapshotCopy=await action('snapshot',{});assert.match(snapshotCopy.text,/Artifact only/);receipt.correlatedSnapshot=true;
 const exported=await action('exportBegin',{}),parts=[];for(let offset=0;offset<exported.size;offset+=20480)parts.push(Buffer.from((await action('exportChunk',{id:exported.id,offset})).base64,'base64'));
 const exportBytes=Buffer.concat(parts);assert.equal(exportBytes.length,exported.size);assert.match(exportBytes.toString('utf8'),/Artifact only/);await action('exportRelease',{id:exported.id});receipt.exportTransfer=true;
 const beforeReload=state.queued.map(row=>row.id),imageId=state.attachments[0].id;
 await pipe.send('Runtime.evaluate',{expression:'reloadArtifact()',returnByValue:true},tab.session);
 await wait(async()=>{state=await call('read');const r=await pipe.send('Runtime.evaluate',{expression:'Boolean(artifactLoadToken)&&artifactSpokeToken===artifactLoadToken',returnByValue:true},tab.session);return r.result.value;});
 assert.deepEqual(state.queued.map(row=>row.id),beforeReload);assert.equal(state.attachments[0].id,imageId);assert.equal(state.draft,'Native draft survives sidebar reconnect');receipt.queueAndImagesSurviveArtifactReload=true;
 await call('send','First native feedback');await wait(async()=>{state=await call('read');return state.chat.some(r=>r.text.includes('First native feedback'));});
 const execute=promisify(execFile),poll=()=>execute(process.execPath,[cli,'poll',file,'--timeout-ms','3000'],{env,windowsHide:true,timeout:10000});
 receipt.firstPoll=(await poll()).stdout;assert.match(receipt.firstPoll,/First native feedback/);assert.match(receipt.firstPoll,/Element annotation through retained SDK/);assert.match(receipt.firstPoll,/Selected text annotation/);assert.match(receipt.firstPoll,/native-proof.png/);receipt.annotationsAndImageDelivered=true;
 await execute(process.execPath,[cli,'reply',file,'--agent-reply','Agent reply received natively'],{env,windowsHide:true,timeout:10000});
 await wait(async()=>{state=await call('read');return state.chat.some(r=>r.role==='agent'&&r.text==='Agent reply received natively');});receipt.agentReply=true;
 const longReply='Long reply '+ 'x'.repeat(20000);await request('/api/'+created.key+'/agent-reply',{text:longReply});
 await wait(async()=>{state=await call('read');return state.chat.at(-1)?.textLength===longReply.length;});
 const index=state.total-1,firstPart=state.chat.at(-1).text,next=await call('read','',-1,{[index]:16384});assert.equal(firstPart+next.chat.at(-1).text,longReply);receipt.longMessagePaging=true;
 // A second socket cannot use Browser operations, and a bad review token never authenticates.
 const denial=new Promise(resolve=>{const id=++seq;const receive=bytes=>{const r=JSON.parse(bytes);if(r.id===id){socket.off('message',receive);resolve(r);}};socket.on('message',receive);socket.send(JSON.stringify({id,op:'navigate',args:{url:'https://example.com'}}));});assert.ok((await denial).error);receipt.observerCannotNavigate=true;
 await call('sendEnd','Final native feedback');await wait(async()=>{state=await call('read');return state.ended;});
 receipt.finalPoll=(await poll()).stdout;assert.match(receipt.finalPoll,/Final native feedback/);assert.match(receipt.finalPoll,/ended/);receipt.userEnded=state.ended;
 const endedPoll=(await poll()).stdout;assert.ok(!endedPoll.includes('Final native feedback'));receipt.finalDeliveredOnce=true;
 await service.operation(owner,'lavishDetach',{});
 const restored=await pipe.send('Runtime.evaluate',{expression:'document.getElementById("herdr-lavish-content")===null',returnByValue:true},tab.session);assert.equal(restored.result.value,true);receipt.samePageFullEditor=true;
 receipt.passed=true;
}catch(e){receipt.error=String(e.stack??e);process.exitCode=1;}
finally{
 socket?.terminate();await service?.stop();await pipe?.send('Browser.close').catch(()=>{});pipe?.close();
 if(browser&&browser.exitCode===null){await sleep(500);if(browser.exitCode===null)browser.kill();}
 try{if(ownsHealth)await request('/shutdown',{});}catch{}
 await Promise.race([serverExit,sleep(5000)]);if(server.exitCode===null)server.kill();
 await sleep(500);receipt.serverStopped=server.exitCode!==null;receipt.browserStopped=!browser||browser.exitCode!==null;
 await fs.writeFile(path.join(root,'server.log'),log);await fs.writeFile(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.serverStopped||!receipt.browserStopped)process.exitCode=1;
