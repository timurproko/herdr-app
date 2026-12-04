import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter,once} from 'node:events';
import {exception,failure} from '../src/services/browser/failure.mjs';
const require=createRequire(import.meta.url),{boot}=require('../src/services/browser/launch.cjs'),{launchWithRecovery,start,BROWSER_REVISION,BROWSER_PROTOCOL,BrowserService,stopService}=require('../src/services/browser/service.cjs'),{probe}=require('../src/services/browser/probe.cjs');
const out=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(out,{recursive:true});const home=await fs.mkdtemp(path.join(out,'launch-')),profile=home+'/data/browser/profile';
try {
 await fs.mkdir(profile,{recursive:true});await fs.writeFile(profile+'/saved-cookie-fixture','kept');await fs.writeFile(home+'/data/browser/bookmarks.json','kept');
 const flags=[],delays=[];let calls=0;
 const result=await launchWithRecovery('/fixture/edge',profile,true,{pause:async n=>delays.push(n),launchBoot:async(_exe,args)=>{flags.push(args);if(calls++===0)throw exception('RESTORE_FAILED','restore');return {ready:true};}});
 assert.equal(result.ready,true);assert.ok(flags[0].includes('--restore-last-session'));assert.equal(flags[1].includes('--restore-last-session'),false);assert.equal(flags[0].find(x=>x.startsWith('--user-data-dir=')),flags[1].find(x=>x.startsWith('--user-data-dir=')));assert.deepEqual(delays,[250]);
 calls=0;await assert.rejects(launchWithRecovery('/fixture/edge',profile,false,{pause:async()=>{},launchBoot:async()=>{calls++;throw exception('BROWSER_EXIT','pipe');}}),e=>e.browserFailure.code==='BROWSER_EXIT');assert.equal(calls,3);
 calls=0;await assert.rejects(launchWithRecovery('/fixture/edge',profile,true,{pause:async()=>{},launchBoot:async()=>{calls++;throw exception('RESTORE_FAILED','restore');}}),e=>e.browserFailure.code==='RESTORE_FAILED');assert.equal(calls,2,'Only one normal-start fallback is allowed');
 calls=0;await assert.rejects(launchWithRecovery('/fixture/edge',profile,true,{launchBoot:async()=>{calls++;throw exception('PROFILE_BUSY','ownership');}}),e=>e.browserFailure.code==='PROFILE_BUSY');assert.equal(calls,1,'Unknown child shutdown never authorizes a fallback');
 let stopped=0;
 function fixturePipe(child){return {close(){},async send(method){if(method==='Browser.close'){stopped++;child.exitCode=0;child.emit('exit',0);return {}}if(method==='Browser.getVersion')return {product:'fixture'};return {}}};}
 const spawnFixture=()=>Object.assign(new EventEmitter(),{pid:300,exitCode:null,signalCode:null,kill(){this.exitCode=0;this.emit('exit',0);}});
 await assert.rejects(boot('/fixture',[],{launch:spawnFixture,pipeFactory:fixturePipe,restore:()=>new Promise(()=>{}),timeout:5}),e=>e.browserFailure.code==='RESTORE_FAILED');assert.equal(stopped,1,'Timed-out restore child stopped before fallback');
 const ordinary=await boot('/fixture',[],{launch:spawnFixture,pipeFactory:fixturePipe});assert.equal(ordinary.pipe.timeout,10000,'Startup budget must not shorten ordinary page operations');await ordinary.stop();
 const denied=await probe('/fixture',home,{launchBoot:async()=>{throw exception('ACCESS_DENIED','spawn');}});assert.equal(denied.status,'unavailable');assert.equal(denied.reasonCode,'ACCESS_DENIED');
 let checked=false,closed=false;
 const ready=await probe('/fixture',home,{launchBoot:async(_exe,args)=>{checked=true;assert.ok(!args.includes('--restore-last-session'));assert.ok(!args.includes(`--user-data-dir=${profile}`));return {stop:async()=>{closed=true;return true;}};}});
 assert.equal(ready.status,'ready');assert.ok(checked&&closed);assert.deepEqual(await fs.readdir(home+'/data/browser/probes'),[]);
 const owner='a'.repeat(32),pid=301,dir=home+'/data/browser',serviceFile=path.resolve('src/services/browser/service.cjs');let retired=0,launched=0,live=true;
 const recovery={serviceFile,inspectProcess:async id=>id===pid&&live?{state:'live',pid,exe:process.execPath,started:'old',argv:[process.execPath,serviceFile,'worker',home,owner,'/fixture/edge']}:{state:'gone',pid:id},scan:async()=>({complete:true,pids:[]})};
 const old={owner,pid,protocol:BROWSER_PROTOCOL,profileVersion:1,revision:'old',port:12345,capability:'a'.repeat(64)};
 const oldDiagnostic=dir+'/failure-'+ 'c'.repeat(32)+'.json',unknownDiagnostic=dir+'/failure-'+ 'd'.repeat(32)+'.json';
 await fs.writeFile(oldDiagnostic,JSON.stringify({owner:'c'.repeat(32),pid:2147483647,failure:failure('PIPE_TIMEOUT','pipe')}));await fs.writeFile(unknownDiagnostic,'unknown diagnostic bytes');
 await fs.writeFile(dir+'/owner.json',JSON.stringify({owner,pid}));await fs.writeFile(dir+'/service.json',JSON.stringify(old));
 const fresh=await start(home,'/fixture/edge',{recovery,control:{inspectProcess:async id=>({state:'gone',pid:id})},pause:async()=>{},retire:async info=>{assert.equal(info.revision,'old');retired++;live=false;await fs.unlink(dir+'/owner.json');await fs.unlink(dir+'/service.json');},launch(_node,args){launched++;const child=new EventEmitter();child.unref=()=>{};fs.writeFile(dir+'/service.json',JSON.stringify({owner:args[3],pid:302,protocol:BROWSER_PROTOCOL,profileVersion:1,revision:BROWSER_REVISION,port:23456,capability:'b'.repeat(64)}));return child;}});
 await assert.rejects(fs.stat(oldDiagnostic),/ENOENT/);assert.equal(await fs.readFile(unknownDiagnostic,'utf8'),'unknown diagnostic bytes');
 assert.equal(retired,1);assert.equal(launched,1);assert.equal(fresh.revision,BROWSER_REVISION,'Same protocol with different source revision is not reused');
 const cdp=new EventEmitter();cdp.send=async method=>{if(method==='Target.createTarget')throw Object.assign(Error('C:/Users/Private/history cookie secret'),{code:'CDP_REFUSED'});return {};};let shutdown=0;const service=new BrowserService(home,cdp,{stop:async()=>{shutdown++;}});
 try{const port=await service.listen();
  const {WebSocket}=require('../src/services/private-actions/vendor/ws'),socket=new WebSocket(`ws://127.0.0.1:${port}`);await once(socket,'open');let reply=once(socket,'message');socket.send(JSON.stringify({auth:service.capability}));await reply;const events=[];socket.on('message',bytes=>events.push(JSON.parse(bytes)));
  reply=new Promise(resolve=>{const receive=bytes=>{const value=JSON.parse(bytes);if(value.id===1){socket.off('message',receive);resolve(value);}};socket.on('message',receive);});socket.send(JSON.stringify({id:1,op:'acquire',args:{pane:'cold',url:'about:blank'}}));const failure=await reply;assert.equal(failure.failure.code,'CDP_REFUSED');assert.equal(failure.failure.step,'acquire');assert.ok(events.every(message=>message.event!=='retired'),'Cold acquire error must reach pane before any retirement');assert.doesNotMatch(JSON.stringify(failure),/Private|history|cookie secret/);socket.terminate();
  await stopService({port,capability:service.capability});await new Promise(r=>setTimeout(r,20));assert.equal(shutdown,1,'Authenticated legacy-compatible sync retires service');}finally{await service.stop();}
 assert.equal(await fs.readFile(profile+'/saved-cookie-fixture','utf8'),'kept');assert.equal(await fs.readFile(dir+'/bookmarks.json','utf8'),'kept');
 console.log('PASS bounded backoff/restore fallback, confirmed cleanup, truthful disposable launch probe and authenticated same-protocol source-revision replacement');
} finally {await fs.rm(home,{recursive:true,force:true});}
