// Review regressions: initialization-window contention, real CDP refusal and update guidance.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import net from 'node:net';
import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{withControl}=require('../src/services/browser/profile.cjs'),{boot}=require('../src/services/browser/launch.cjs'),{launchWithRecovery,start}=require('../src/services/browser/service.cjs');
const output=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(output,{recursive:true});
const home=await fs.mkdtemp(path.join(output,'startup-review-')),dir=home+'/data/browser',file=dir+'/control.json';
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const self=pid=>({state:'live',pid,exe:process.execPath,started:'self',argv:[process.execPath]});
const deferred=()=>{let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};};
try {
 await fs.mkdir(dir,{recursive:true});
 // The expensive Windows process query must finish before the lock is created.
 const inspected=deferred(),inspection=deferred();
 const first=withControl(home,'start',async()=> 'ready',{inspectProcess:async pid=>{inspected.resolve();await inspection.promise;return self(pid);}});
 try{await inspected.promise;await assert.rejects(fs.stat(file),{code:'ENOENT'});}finally{inspection.resolve();await first;}

 // Hold the first write immediately after successful exclusive creation. The
 // second caller really reads the zero-byte record, before any worker launches.
 const created=deferred(),write=deferred(),observed=deferred(),open=fs.open;let intercepted=false,active=0,maximum=0,waits=0;
 let one,two;
 fs.open=async function(name,flags,...rest){
  const handle=await open.call(this,name,flags,...rest);
  if(path.resolve(name)===path.resolve(file)&&flags==='wx'&&!intercepted){
   intercepted=true;
   return {async writeFile(...args){created.resolve();await write.promise;return handle.writeFile(...args);},close:()=>handle.close()};
  }
  return handle;
 };
 try {
  const run=label=>async()=>{active++;maximum=Math.max(maximum,active);await pause(2);active--;return label;};
  one=withControl(home,'start',run('first'),{inspectProcess:async pid=>self(pid)});
  await created.promise;assert.equal((await fs.stat(file)).size,0);
  two=withControl(home,'start',run('joined'),{inspectProcess:async pid=>self(pid),pause:async ms=>{waits++;observed.resolve();await pause(ms);}});
  // Attach rejection handling immediately, including when a regression rejects early.
  const both=Promise.all([one,two]);both.catch(()=>{});
  await Promise.race([observed.promise,both]);assert.ok(waits>0,'Peer must wait for initialization, not fail or bypass serialization');
  assert.equal(active,0);write.resolve();assert.deepEqual(await both,['first','joined']);assert.equal(maximum,1);
 }finally{write.resolve();await Promise.allSettled([one,two].filter(Boolean));fs.open=open;}
 await assert.rejects(fs.stat(file),{code:'ENOENT'});
 if(process.platform==='win32'){
  const entered=deferred(),release=deferred(),waiting=deferred();let peer;
  const real=withControl(home,'start',async()=>{entered.resolve();await release.promise;return 'real first';});
  try{await entered.promise;peer=withControl(home,'start',async()=> 'real joined',{pause:async ms=>{waiting.resolve();await pause(ms);}});const both=Promise.all([real,peer]);both.catch(()=>{});await Promise.race([waiting.promise,both]);release.resolve();assert.deepEqual(await both,['real first','real joined']);}
  finally{release.resolve();await Promise.allSettled([real,peer].filter(Boolean));}
 }
 // The same bounded reread handles partial writes; persistent malformed records
 // remain byte-for-byte unchanged and never authorize unlinking an unknown owner.
 const partial='{"pid":';await fs.writeFile(file,partial);
 await assert.rejects(withControl(home,'start',async()=>assert.fail('Malformed record cannot acquire control'),{inspectProcess:async pid=>self(pid),waitMs:30,pause:async()=>pause(2)}),e=>e.browserFailure?.code==='OWNER_UNCERTAIN');
 assert.equal(await fs.readFile(file,'utf8'),partial);await fs.unlink(file);

 // Real Pipe framing/classification + real boot()/restoreSession(), not an
 // injected RESTORE_FAILED exception. Chromium refuses a disappeared target.
 const attempts=[],children=[],order=[];let stops=0,cleanupRefused=false,pipeRefused=false;
 const launch=(exe,args)=>{
  if(children.length)assert.equal(children.at(-1).exitCode,0,'Previous child must be confirmed stopped before fallback spawn');
  const restoring=args.includes('--restore-last-session');attempts.push(args);order.push('launch');
  const child=Object.assign(new EventEmitter(),{pid:300+children.length,exitCode:null,signalCode:null,stdio:[null,null,null,new PassThrough(),new PassThrough()],kill(){if(cleanupRefused)return false;this.exitCode=0;this.emit('exit',0);}});children.push(child);
  let buffer='';child.stdio[3].on('data',bytes=>{
   buffer+=bytes.toString();let at;
   while((at=buffer.indexOf('\0'))>=0){
    const request=JSON.parse(buffer.slice(0,at));buffer=buffer.slice(at+1);let result={},error;
    if(request.method==='Browser.getVersion')result={product:'fixture'};
    if(request.method==='Target.getTargets')result={targetInfos:[{type:'page',url:'about:blank',targetId:'blank'},...(restoring?[{type:'page',url:'http://127.0.0.1/restored',targetId:'gone'}]:[])]};
    if(request.method==='Browser.setDownloadBehavior'&&pipeRefused)error={code:-32000,message:'Before restore'};
    if(request.method==='Browser.close'&&cleanupRefused)error={code:-32000,message:'Close refused'};
    if(request.method==='Target.closeTarget'){error={code:-32000,message:'No target with given id found'};order.push('restore refused');}
    child.stdio[4].write(JSON.stringify({id:request.id,...(error?{error}:{result})})+'\0');
    if(request.method==='Browser.close'&&!cleanupRefused){stops++;child.exitCode=0;order.push('stopped');child.emit('exit',0);}
   }
  });return child;
 };
 const profile=home+'/data/browser/profile';let seenFailure;
 const running=await launchWithRecovery('/fixture/edge',profile,true,{pause:async()=>{},launchBoot:async(exe,args,options)=>{
  try{return await boot(exe,args,{...options,launch});}catch(error){seenFailure=error.browserFailure;throw error;}
 }});
 assert.equal(seenFailure.code,'CDP_REFUSED');assert.equal(seenFailure.step,'restore');assert.equal(attempts.length,2);assert.equal(stops,1);
 assert.ok(attempts[0].includes('--restore-last-session'));assert.equal(attempts[1].includes('--restore-last-session'),false);
 assert.equal(attempts[0].find(x=>x.startsWith('--user-data-dir=')),attempts[1].find(x=>x.startsWith('--user-data-dir=')));
 assert.deepEqual(order,['launch','restore refused','stopped','launch']);assert.equal(await running.stop(),true);assert.equal(stops,2);
 cleanupRefused=true;let before=attempts.length;
 await assert.rejects(launchWithRecovery('/fixture/edge',profile,true,{pause:async()=>{},launchBoot:(exe,args,options)=>boot(exe,args,{...options,launch,pause:async()=>{}})}),e=>e.browserFailure.code==='PROFILE_BUSY'&&e.browserFailure.step==='ownership');
 assert.equal(attempts.length-before,1,'A restore refusal cannot authorize fallback after uncertain cleanup');
 children.at(-1).exitCode=0;children.at(-1).emit('exit',0);cleanupRefused=false;pipeRefused=true;before=attempts.length;
 await assert.rejects(launchWithRecovery('/fixture/edge',profile,true,{pause:async()=>{},launchBoot:(exe,args,options)=>boot(exe,args,{...options,launch})}),e=>e.browserFailure.code==='CDP_REFUSED'&&e.browserFailure.step==='pipe');
 assert.equal(attempts.length-before,1,'CDP refusal outside restore must not trigger the restore fallback');

 // A real loopback refusal during verified old-service retirement must keep
 // restart/update guidance, preserve safe OS details, and never launch over it.
 const listener=net.createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));
 const owner='a'.repeat(32),pid=12345,serviceFile=path.resolve('src/services/browser/service.cjs');
 const ownerBytes=JSON.stringify({owner,pid}),serviceBytes=JSON.stringify({owner,pid,port,capability:'a'.repeat(64),protocol:2});
 await fs.writeFile(dir+'/owner.json',ownerBytes);await fs.writeFile(dir+'/service.json',serviceBytes);
 let updateFailure;
 await assert.rejects(start(home,'/fixture/edge',{control:{inspectProcess:async id=>self(id)},recovery:{inspectProcess:async()=>({state:'live',pid,exe:process.execPath,started:'old',argv:[process.execPath,serviceFile,'worker',home,owner,'/fixture/edge']})},launch:()=>assert.fail('Unreachable verified old worker cannot be replaced without confirmed shutdown')}),error=>{
  updateFailure=error.browserFailure;return updateFailure.code==='UPDATE_REQUIRED'&&updateFailure.step==='connect'&&updateFailure.osCode==='ECONNREFUSED';
 });
 assert.match(updateFailure.message,/Herdr was updated.*Restart Herdr/);assert.match(updateFailure.diagnostic,/code=UPDATE_REQUIRED step=connect os=ECONNREFUSED/);
 assert.equal(await fs.readFile(dir+'/owner.json','utf8'),ownerBytes);assert.equal(await fs.readFile(dir+'/service.json','utf8'),serviceBytes);
 console.log('PASS immediate-create contention waits, malformed controls preserved, transport CDP restore refusal falls back after stop, and unreachable old worker retains update guidance');
} finally {await fs.rm(home,{recursive:true,force:true});}
