import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {browserView} from './support/browser-view.mjs';
const require=createRequire(import.meta.url),{BrowserService,start,BROWSER_PROTOCOL,BROWSER_REVISION}=require('../src/services/browser/service.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async f=>{for(let i=0;i<200;i++){if(f())return;await sleep(5)}assert.fail('Upgrade view did not settle')},home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-upgrade-'));
class Cdp extends EventEmitter{async send(method){if(method==='Target.createTarget')return {targetId:'t'};if(method==='Target.attachToTarget')return {sessionId:'s'};if(method==='Page.getFrameTree')return {frameTree:{frame:{id:'main',loaderId:'blank'}}};return {}}}
const service=new BrowserService(home,new Cdp(),{displayScale:2});let launches=0,views=[];
async function view(info,reply={authenticated:true,protocol:BROWSER_PROTOCOL,revision:BROWSER_REVISION},backend=null){
 let connects=0,closed=0,waiter,queue=[],operations=[];const sharedValues={};const deliver=value=>{const text=JSON.stringify(value);if(waiter){const r=waiter;waiter=null;r(text)}else queue.push(text)};
 // This fixture has no GPUI layout: provide explicit simulated raster-ready
 // events. Handoff ordering/layout are covered by their own native/regression proof.
 const socket={readyState:1,send:raw=>{const message=JSON.parse(raw);deliver(message);if(message.event==='frame')setImmediate(()=>{for(const c of [...b.frameCandidates.values()])b.framePrepared(c);if(b.frameGate)b.frameApplied(b.frameGate);});}};
 const ws={async write(raw){const m=JSON.parse(raw);if(m.auth){deliver(reply);return}operations.push(m);try{const result=await backend.operation(socket,m.op,m.args);deliver({id:m.id,result});}catch(e){m.failure=String(e.stack??e);deliver({id:m.id,error:e.message})}},read(){if(queue.length)return Promise.resolve(queue.shift());return new Promise(r=>waiter=r)},async close(){closed++;waiter?.('{}');waiter=null}};
 const jobs=[],cx={notify(){},sleep:async()=>{},spawn(fn){const job=fn(cx);jobs.push(job);return job;},focus_handle:()=>({focus(){}}),timer:{after(ms,fn){const t=setTimeout(fn,ms);return {cancel:()=>clearTimeout(t)}}}};
 const {browser:b}=await browserView({appHome:()=>home,panes:()=>[{pane:'p',tab:'t',mod:'custom-browser',focused:true}],exec:async()=>({code:0,stdout:JSON.stringify(info)}),setShared:(key,value)=>{sharedValues[key]=value},shared:key=>Object.hasOwn(sharedValues,key)?sharedValues[key]:key==='custom.plugins'?{browser:{enabled:true}}:key==='custom.browser.display'?{version:2,revision:1,quality:'high',tabs:{}}:0},cx,{websocket:{WebSocket:{async connect(){connects++;return ws}}}});
 b.pageSize={width:400,height:299.5};views.push(b);b.start(cx);await until(()=>!b.starting);
 return {b,socket,operations,connects:()=>connects,closed:()=>closed};
}
try{
 const dir=home+'/data/browser';await fs.mkdir(dir,{recursive:true});await fs.mkdir(dir+'/profile');await fs.writeFile(dir+'/profile/keep','private durable state');
 const owner={owner:'a'.repeat(32),pid:2147483645},legacy={...owner,port:12345,capability:'a'.repeat(64)};await fs.writeFile(dir+'/owner.json',JSON.stringify(owner));await fs.writeFile(dir+'/service.json',JSON.stringify(legacy));
 const serviceFile=path.resolve('src/services/browser/service.cjs');
 const recovery={inspectProcess:async pid=>({state:'live',pid,exe:process.execPath,started:'legacy',argv:[process.execPath,serviceFile,'worker',home,owner.owner,'unused']}),scan:async()=>({complete:true,pids:[]})};
 await assert.rejects(start(home,'unused',{recovery,retire:async()=>{throw Object.assign(Error('Not safely replaceable'),{browserFailure:{code:'UPDATE_REQUIRED',step:'ownership'}});},launch(){launches++;throw Error('Must never launch over a live owner')}}),e=>e.browserFailure.code==='UPDATE_REQUIRED');const info={upgradeRequired:true,protocol:0};assert.equal(launches,0);assert.equal(info.capability,undefined,'An incompatible worker endpoint is not silently handed to the view');
 assert.deepEqual(JSON.parse(await fs.readFile(dir+'/service.json','utf8')),legacy);assert.equal(await fs.readFile(dir+'/profile/keep','utf8'),'private durable state');
 const rejected=await view(info);assert.equal(rejected.b.state,'error');assert.equal(rejected.connects(),0);assert.equal(rejected.b.inputReady(),false);assert.match(rejected.b.error,/Herdr was updated.*Restart Herdr.*Bookmarks.*cookies/i);assert.equal(rejected.operations.length,0);
 const forged={...legacy,protocol:BROWSER_PROTOCOL};const unversioned=await view(forged,{authenticated:true});assert.equal(unversioned.b.state,'error');assert.equal(unversioned.closed(),2,'One bounded pre-acquire reconnect attempt then final failure');assert.equal(unversioned.operations.length,0,'Old authenticated worker never receives acquire/display/title/resize or input');assert.match(unversioned.b.error,/Herdr was updated/);
 const future=await view({...forged,protocol:BROWSER_PROTOCOL+1});assert.equal(future.b.state,'error');assert.equal(future.connects(),0,'Unknown future protocol is refused without destructive downgrade');
 // Model the explicit recovery after all old tabs close/lease ends. Only proven
 // dead ownership permits cleanup/relaunch; no live process is killed or adopted.
 await fs.writeFile(dir+'/owner.json',JSON.stringify({...owner,pid:2147483647}));await fs.writeFile(dir+'/service.json',JSON.stringify({...legacy,pid:2147483647}));
 const fresh=await start(home,'fake',{recovery:{scan:async()=>({complete:true,pids:[]})},launch(_node,args){launches++;const child=new EventEmitter();child.unref=()=>{};setImmediate(()=>fs.writeFile(dir+'/service.json',JSON.stringify({owner:args[3],pid:process.pid,protocol:BROWSER_PROTOCOL,profileVersion:1,revision:BROWSER_REVISION,port:23456,capability:'b'.repeat(64)})));return child;}});assert.equal(fresh.protocol,BROWSER_PROTOCOL);assert.equal(launches,1);assert.equal(await fs.readFile(dir+'/profile/keep','utf8'),'private durable state');
 const upgraded=await view(fresh,undefined,service);assert.equal(upgraded.b.state,'ready',JSON.stringify({error:upgraded.b.error,operations:upgraded.operations}));assert.equal(upgraded.operations.find(m=>m.op==='resize').args.height,299.5,'Fractional viewport reaches the compatible worker unchanged');assert.equal(upgraded.socket.tab.capture.format,'png');assert.equal(upgraded.socket.tab.capture.quality,'high');
 const tab=upgraded.socket.tab;upgraded.b.go('https://example.com/',upgraded.b.cx);await until(()=>tab.captureRequested);
 const frame=()=>{const p=tab.capture;let bytes;
  if(p.format==='png'){bytes=Buffer.alloc(24);bytes.writeUInt32BE(0x89504e47);bytes.writeUInt32BE(p.maxWidth,16);bytes.writeUInt32BE(p.maxHeight,20);}
  else {bytes=Buffer.from([255,216,255,192,0,17,8,0,0,0,0,3,1,17,0,2,17,0,3,17,0,255,217]);bytes.writeUInt16BE(p.maxHeight,7);bytes.writeUInt16BE(p.maxWidth,9);}
  service.event({method:'Page.screencastFrame',sessionId:tab.session,params:{metadata:{deviceWidth:p.surfaceWidth,deviceHeight:p.surfaceHeight},data:bytes.toString('base64')}})};
 frame();await until(()=>upgraded.b.frame?.viewport?.generation===upgraded.b.viewportGeneration);assert.equal(upgraded.b.inputReady(),true,'Recovered compatible view does not get stuck at a rejected generation');
 upgraded.b.changeDisplay({quality:'medium'},upgraded.b.cx);await until(()=>tab.capture.quality==='medium');assert.equal(tab.capture.format,'jpeg');assert.equal(tab.capture.jpegQuality,100);assert.equal(tab.capture.maxWidth,800,'New Medium keeps the former Max physical-pixel contract, not legacy Medium');
 frame();await until(()=>upgraded.b.inputReady());
 console.log('PASS live unversioned/future workers refused before ready, authenticated negotiation, explicit recovery, retained profile, fractional resize and native PNG contract');
}finally{for(const b of views)await b.close();await service.stop();await fs.rm(home,{recursive:true,force:true})}
