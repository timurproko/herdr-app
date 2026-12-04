// Opt-in source/file-stage diagnostic only. This is NOT a native host display test.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';
import {createRequire} from 'node:module';import {spawn} from 'node:child_process';
import {pipelinePage} from '../support/browser-workloads.mjs';import {serveVideo} from '../support/browser-video.mjs';import {distribution} from '../support/browser-profile.mjs';
const require=createRequire(import.meta.url),arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
assert.ok(process.argv.includes('--run'),'Explicit --run required');
const output=path.resolve(arg('--output')),video=path.resolve(arg('--video'));
assert.ok(path.relative(process.cwd(),output).startsWith('..'),'Private output must be outside checkout');
await fs.mkdir(output,{recursive:true});const home=await fs.mkdtemp(path.join(output,'source-')),profile=path.join(home,'profile');await fs.mkdir(profile);
const config=require.resolve('../../src/services/browser/config.cjs');require(config);require.cache[config].exports={...require.cache[config].exports,FRAME_DIAGNOSTICS:true};
const {executable}=require('../../src/services/browser/browser.cjs'),{Pipe}=require('../../src/services/browser/transport.cjs'),{BrowserService,browserArgs}=require('../../src/services/browser/service.cjs');
const server=http.createServer((req,res)=>{if(req.url==='/proof.mp4'){serveVideo(req,res,video);return;}res.writeHead(200,{'content-type':'text/html'});res.end(pipelinePage('video'));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const child=spawn(executable(),browserArgs(profile,2),{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});const pipe=new Pipe(child),service=new BrowserService(home,pipe,{displayScale:2}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const receipt={home,meaning:'Source/file stages with immediate in-process ACK; no native image decode or display FPS',rows:[],trace:[]};let frames=[],session;
const socket={readyState:1,send(text){const msg=JSON.parse(text);if(msg.event==='frame'){frames.push({at:Date.now(),...msg.frame.timings});if(frames.length>4096)frames.shift();queueMicrotask(()=>service.operation(socket,'frameAck',{path:msg.frame.path}));}}};
pipe.on('event',event=>{if(event.method==='Tracing.dataCollected')for(const e of event.params.value??[])if(/screencast|encode|readback|capture|copyoutput|clock_sync/i.test(e.name)){if(receipt.trace.length<40000)receipt.trace.push({name:e.name,cat:e.cat,ph:e.ph,ts:e.ts,dur:e.dur,pid:e.pid,tid:e.tid,...(e.name==='clock_sync'?{args:e.args}:{} )});else receipt.traceDropped=(receipt.traceDropped??0)+1;}});
try{
 receipt.browser=await pipe.send('Browser.getVersion');await service.acquire(socket,{pane:'source'});session=socket.tab.session;
 await pipe.send('Tracing.start',{categories:'cc,devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.screenshot,viz,gpu,blink',transferMode:'ReportEvents'});
 for(const quality of ['low','medium','high','max']){
  await service.operation(socket,'resize',{width:1280,height:660,quality,generation:receipt.rows.length+1});await service.operation(socket,'navigate',{url:`http://127.0.0.1:${server.address().port}/`});await sleep(2000);
  const state=async()=>{const r=await pipe.send('Runtime.evaluate',{expression:'JSON.stringify({time:document.querySelector("video").currentTime,ready:document.querySelector("video").readyState,error:document.querySelector("video").error?.code,paused:document.querySelector("video").paused})',returnByValue:true},session);return JSON.parse(r.result.value);};
  const before=await state();frames=[];const received=socket.tab.received,start=Date.now();await pipe.send('Tracing.recordClockSyncMarker',{syncId:quality+'-start'});await sleep(Number(arg('--duration','3000')));const elapsed=Date.now()-start,after=await state();await pipe.send('Tracing.recordClockSyncMarker',{syncId:quality+'-end'});
  assert.ok(after.time>before.time,'Video must play: '+JSON.stringify({before,after}));
  receipt.rows.push({quality,before,after,start,elapsed,sourceFps:(socket.tab.received-received)*1000/elapsed,publishedFps:frames.length*1000/elapsed,capture:socket.tab.capture,stages:Object.fromEntries(['transportParseMs','pipeReadMs','captureToArrivalMs','captureClockResidualMs','pacingMs','queueMs','decodeBase64Ms','hashMs','writeMs','renameMs','manifestMs','totalMs','captureBytes'].map(k=>[k,distribution(frames.map(f=>f[k]))]))});
 }
 await pipe.send('Tracing.end');await sleep(500);receipt.passed=true;
}catch(e){receipt.error=String(e.stack??e);}
finally{
 await service.stop();await pipe.send('Browser.close').catch(()=>{});for(let n=0;n<40&&child.exitCode===null&&child.signalCode===null;n++)await sleep(100);if(child.exitCode===null&&child.signalCode===null){child.kill();await sleep(500);}pipe.close();receipt.browserStopped=child.exitCode!==null||child.signalCode!==null;
 server.closeAllConnections();await new Promise(r=>server.close(r));receipt.serverStopped=true;await fs.rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:200});receipt.profileRemoved=true;
 await fs.writeFile(path.join(home,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify({receipt:path.join(home,'receipt.json'),passed:receipt.passed,error:receipt.error,browserStopped:receipt.browserStopped,serverStopped:receipt.serverStopped,rows:receipt.rows},null,2));if(!receipt.passed||!receipt.browserStopped)process.exitCode=1;
