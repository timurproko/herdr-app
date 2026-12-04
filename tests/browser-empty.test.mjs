import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-empty-'));
class Cdp extends EventEmitter{calls=[];async send(method,params,session){this.calls.push({method,params,session});if(method==='Target.createTarget')return {targetId:'t'};if(method==='Target.attachToTarget')return {sessionId:'s'};return {};}}
const cdp=new Cdp(),service=new BrowserService(home,cdp),messages=[],socket={readyState:1,send:text=>messages.push(JSON.parse(text))};
const wait=async f=>{for(let n=0;n<100;n++){if(f())return;await new Promise(r=>setTimeout(r,5));}throw Error('frame timeout');};
try{
 await service.acquire(socket,{pane:'p'});const tab=socket.tab;
 await service.operation(socket,'resize',{width:1279.5,height:612.5,generation:1,quality:'max'});
 assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').length,0,'No frame producer for an unrequested about:blank document, even after Max resize');
 const frame=()=>service.event({method:'Page.screencastFrame',sessionId:'s',params:{sessionId:1,metadata:{deviceWidth:tab.viewport.surfaceWidth,deviceHeight:tab.viewport.surfaceHeight},data:'YWJj'}});
 const original=tab.frames.put.bind(tab.frames);let writes=0;tab.frames.put=async p=>{writes++;throw Error('Invalid browser frame');};
 frame();await new Promise(r=>setTimeout(r,30));assert.equal(writes,0,'Late blank capture cannot enter the writer');assert.ok(cdp.calls.some(c=>c.method==='Page.screencastFrameAck'));assert.equal(messages.filter(m=>m.event==='notice').length,0);
 await service.operation(socket,'navigate',{url:'https://example.com/'});assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').length,1);assert.equal(cdp.calls.find(c=>c.method==='Page.startScreencast').params.format,'png','First requested document uses the already chosen capture plan');
 frame();await wait(()=>messages.some(m=>m.event==='notice'));assert.equal(messages.find(m=>m.event==='notice').text,'A browser frame could not be displayed.','The same real writer error remains actionable after a page is requested');
 tab.frames.put=original;frame();await wait(()=>tab.published===1);assert.ok(tab.frame);await service.operation(socket,'frameAck',{path:tab.frame.path});assert.equal(tab.waiting,false);
 console.log('PASS empty acquisition/resize has no capture producer, stale ACKs settle, requested-page errors and recovery remain');
}finally{await service.stop();await fs.rm(home,{recursive:true,force:true});}
