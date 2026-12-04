import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async fn=>{for(let n=0;n<200;n++){if(fn())return;await sleep(5);}assert.fail('Pipeline did not settle');};
class Cdp extends EventEmitter{calls=[];async send(method,params){this.calls.push({method,params});if(method==='Target.createTarget')return {targetId:'t'};if(method==='Target.attachToTarget')return {sessionId:'s'};return {};}}
const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'pipeline-')),cdp=new Cdp(),messages=[],service=new BrowserService(root,cdp),socket={readyState:1,send:raw=>messages.push(JSON.parse(raw))};
const png=(w,h)=>{const b=Buffer.alloc(32);b.writeUInt32BE(0x89504e47);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return b.toString('base64');};
const event=(data,w=200,h=100,timestamp)=>cdp.emit('event',{method:'Page.screencastFrame',sessionId:'s',params:{data,sessionId:1,metadata:{deviceWidth:w,deviceHeight:h,timestamp}}});
try{
 await service.acquire(socket,{pane:'p',url:'https://example.test/'});const tab=socket.tab;await service.operation(socket,'resize',{width:200,height:100,quality:'high',generation:1});const plan=tab.capture,viewport=tab.viewport;service.endLoad(tab,tab.loading);
 for(let n=0;n<4;n++){event(Buffer.from('autonomous-'+n).toString('base64'));await sleep(50);}
 await until(()=>tab.contentMotion&&tab.captureMode==='motion'&&!tab.captureFlight);
 const motion=cdp.calls.filter(c=>c.method==='Page.startScreencast').at(-1).params;assert.deepEqual([motion.format,motion.quality,motion.maxWidth,motion.maxHeight],['jpeg',80,150,75]);assert.equal(tab.motion,false,'No input is necessary');assert.equal(tab.capture,plan);assert.equal(tab.viewport,viewport);
 const latest=tab.latest;event(png(200,100));assert.equal(tab.latest,latest,'Late PNG cannot enter a JPEG capture epoch');
 event(Buffer.from('steady-motion').toString('base64'));await until(()=>!tab.contentMotion&&tab.captureMode==='base'&&!tab.captureFlight);
 assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').at(-1).params.format,'png');
 event(png(200,100));const starts=cdp.calls.filter(c=>c.method==='Page.startScreencast').length;for(let n=0;n<5;n++){event(png(200,100));await sleep(70);}assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').length,starts,'Static settled content never loops capture');
 // Completion order is not capture order: acknowledge but refuse an older raster.
 tab.contentSamples=[];const newer=Buffer.from('new-timestamp').toString('base64');event(newer,200,100,200);event(Buffer.from('late-older').toString('base64'),200,100,199);assert.equal(tab.sourceData,newer);event(Buffer.from('future-clock').toString('base64'),200,100,Date.now()/1000+60);assert.equal(tab.sourceData,newer,'Future clock epochs cannot displace live frames');
 // A write already admitted under the old viewport cannot publish after resize.
 await tab.writing;tab.waiting=false;tab.latest=null;const original=tab.frames.put.bind(tab.frames);let release;
 tab.frames.put=async p=>{await new Promise(r=>release=r);return original(p);};const published=tab.published;
 event(Buffer.from('held-old-viewport').toString('base64'));await until(()=>release);const writer=tab.writing;
 await service.operation(socket,'resize',{width:180,height:80,quality:'high',generation:2});release();await writer;assert.equal(tab.published,published,'Obsolete writes do not publish into a replacement viewport');
 tab.frames.put=original;event(png(180,80),180,80,199);assert.equal(tab.sourceData,null,'Capture ordering survives a viewport/capture-mode replacement');event(png(180,80),180,80,201);await until(()=>tab.frame?.viewport?.generation===2);assert.equal(tab.frame.retention,1);
 await service.operation(socket,'frameAck',{path:tab.frame.path,keep:[tab.frame.path],ready:1});assert.equal(tab.consumerFrames,true);
 // A navigation epoch also fences an already-dispatched write.
 release=null;tab.frames.put=async p=>{await new Promise(r=>release=r);return original(p);};const before=tab.published;event(Buffer.from('held-old-document').toString('base64'),180,80);await until(()=>release);const old=tab.writing;
 await service.operation(socket,'navigate',{url:'https://example.test/'});release();await old;assert.equal(tab.published,before);tab.frames.put=original;
 assert.ok(cdp.calls.some(c=>c.method==='Page.screencastFrameAck'),'Dropped old epochs still acknowledge CDP');
 // Privacy retirement must retain its notification AND cancel autonomous settle.
 service.endLoad(tab,tab.loading);const now=Date.now();tab.contentSamples=[now-80,now-40];service.observeContentMotion(tab);await until(()=>tab.contentMotion&&!tab.captureFlight);assert.ok(tab.contentTimer);
 service.privacyStop=true;await service.stop();assert.equal(tab.contentTimer,null);assert.equal(tab.contentMotion,false);assert.equal(messages.findLast(m=>m.event==='retired')?.privacy,true,'Privacy clear must reach the view to discard retained imagery');
 const stoppedStarts=cdp.calls.filter(c=>c.method==='Page.startScreencast').length;await sleep(300);assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').length,stoppedStarts,'Retired content motion cannot restart capture');
 console.log('PASS autonomous motion, geometry-preserving JPEG80, quiet PNG settle, no static restart, capture-time/mode/viewport/navigation fences, independent ACK and privacy retirement cleanup');
}finally{await service.stop();await fs.rm(root,{recursive:true,force:true});}
