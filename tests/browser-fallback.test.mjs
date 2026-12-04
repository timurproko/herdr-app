import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';
const require=createRequire(import.meta.url),{modeInfo,startBrowser,verifiedHelper,browserArgs}=require('../src/services/browser/launch.cjs');
const {start}=require('../src/services/browser/service.cjs');
const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-fallback-')),owner='a'.repeat(32),calls=[];
function launch(file,args,options){
 calls.push({file,args,options});const child=new EventEmitter();child.pid=2147483647;child.exitCode=null;child.signalCode=null;child.stdio=Array.from({length:5},()=>new PassThrough());child.stdin=child.stdio[0];child.stdout=child.stdio[1];child.kill=()=>{child.signalCode='SIGTERM';child.emit('exit',null,'SIGTERM');child.emit('close',null,'SIGTERM');};
 child.stdin.on('finish',()=>{if(child.exitCode===null&&child.signalCode===null){child.exitCode=2;child.emit('exit',2,null);child.emit('close',2,null);}});
 if(args.length===0)queueMicrotask(()=>{
  if(launch.late){child.exitCode=2;child.emit('exit',2,null);}
  child.stdout.write(JSON.stringify({version:1,owner,phase:launch.phase??'unavailable',desktop:null})+'\n');
  if(launch.late)setImmediate(()=>child.emit('close',2,null));
 });
 return child;
}
try{
 assert.deepEqual(await modeInfo(null,{platform:'linux'}),{mode:'headless',fallbackReason:'platform'});assert.deepEqual(await modeInfo(null,{platform:'win32',arch:'arm64'}),{mode:'headless',fallbackReason:'platform'});
 await assert.rejects(verifiedHelper(root),/Rebuild and deploy/);
 const exe=path.join(root,'desktop-launcher.exe'),bytes=Buffer.from('fixture helper');await fs.writeFile(exe,bytes);const receipt={version:1,sourceHash:'a'.repeat(64),binaryHash:createHash('sha256').update(bytes).digest('hex')};await fs.writeFile(path.join(root,'desktop-launcher.json'),JSON.stringify(receipt));
 assert.equal(await verifiedHelper(root),exe);assert.equal((await modeInfo(null,{platform:'win32',arch:'x64',base:root,probe:async()=>({elevated:false})})).mode,'headed-desktop');
 await assert.rejects(modeInfo(null,{platform:'win32',arch:'x64',base:root,probe:async()=>({elevated:true})}),/normal user/);
 launch.late=true; // Final stdout status can arrive after exit but before stdio close.
 const native=await startBrowser('/browser','/private',2,owner,undefined,{platform:'win32',arch:'x64',base:root,launch,inspect:async()=>true});assert.equal(native.mode,'headless');assert.equal(native.fallbackReason,'desktop-unavailable');await native.stop();assert.equal(calls.length,2);assert.ok(calls[1].args.includes('--headless=new'));
 calls.length=0;launch.late=false;launch.phase='uncertain';await assert.rejects(startBrowser('/browser','/private',2,owner,undefined,{platform:'win32',arch:'x64',base:root,launch,inspect:async()=>false}),/did not start/);assert.equal(calls.length,1,'no fallback after uncertain cleanup');
 await fs.writeFile(exe,'tampered');calls.length=0;await assert.rejects(startBrowser('/browser','/private',2,owner,undefined,{platform:'win32',arch:'x64',base:root,launch}),/Rebuild and deploy/);assert.equal(calls.length,0,'no launch or downgrade for bad helper');
 const fallback=await startBrowser('/browser','/private',2,owner,undefined,{platform:'linux',launch});assert.equal(fallback.mode,'headless');assert.equal(fallback.fallbackReason,'platform');await fallback.stop();
 assert.ok(browserArgs('/private').includes('--remote-debugging-pipe'));assert.ok(!browserArgs('/private').some(x=>/user-agent|remote-debugging-port|disable-blink-features|no-sandbox/.test(x)));
 const main=await fs.readFile('src/plugins/browser/mod/main.js','utf8');assert.match(main,/authenticated.mode!==info.mode/);assert.match(main,/authenticated.fallbackReason/);
 // Existing Requirements detail, not menu/empty-page/chrome additions.
 const plugin=await fs.readFile('src/plugins/browser/plugin.js','utf8');assert.match(plugin,/Headless fallback; some sites may refuse Browser/);assert.match(plugin,/'check', appHome\(\)/);
 const dir=path.join(root,'data/browser');await fs.mkdir(dir,{recursive:true});
 for(const record of [{owner:'unknown',pid:-1},{owner:'unknown',pid:2147483647,helperPid:'123'},{owner:'unknown',pid:2147483647,browserPid:null}]){
  const bytes=JSON.stringify(record);await fs.writeFile(path.join(dir,'owner.json'),bytes);
  await assert.rejects(start(root,'unused',{launch(){throw Error('must not launch');}}),/starting or already owned/);
  assert.equal(await fs.readFile(path.join(dir,'owner.json'),'utf8'),bytes,'malformed process identities are preserved');
 }
 console.log('PASS platform/architecture fallback, safe pre-creation capability downgrade, unsafe/integrity/malformed-owner refusal, private args and existing feedback surfaces');
}finally{await fs.rm(root,{recursive:true,force:true});}
