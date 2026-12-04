import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),own=require('../src/services/browser/ownership.cjs'),profiles=require('../src/services/browser/profile.cjs');
const output=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(output,{recursive:true});
const home=await fs.mkdtemp(path.join(output,'recovery-')),dir=home+'/data/browser',profile=dir+'/profile',owner='a'.repeat(32),exe=path.join(home,'edge.exe'),serviceFile=path.resolve('src/services/browser/service.cjs');
const gone=pid=>({state:'gone',pid}),live=(pid,exe,started,args)=>({state:'live',pid,exe,started,argv:args});
const current=live(process.pid,process.execPath,'self',[process.execPath,'test']);let states=new Map([[process.pid,current]]),killed=[];
const inspectProcess=async pid=>states.get(pid)??gone(pid),scan=async()=>({complete:true,pids:[]});
const options={inspectProcess,scan,serviceFile,terminate:async pid=>{killed.push(pid);states.set(pid,gone(pid));},pause:async()=>{}};
const record=async value=>fs.writeFile(dir+'/owner.json',JSON.stringify(value));
const control={inspectProcess,pause:async()=>{},waitMs:0};
try {
 await fs.mkdir(profile,{recursive:true});await fs.writeFile(profile+'/saved-cookie-fixture','persistent');await fs.writeFile(dir+'/bookmarks.json','fixture bookmark');
 const controlFile=dir+'/control.json';
 await fs.writeFile(controlFile,JSON.stringify({pid:200,token:owner,action:'start'}));
 await profiles.withControl(home,'start',async()=>assert.equal(JSON.parse(await fs.readFile(controlFile)).pid,process.pid),control);await assert.rejects(fs.stat(controlFile),/ENOENT/);
 states.set(200,live(200,exe,'replacement',[exe]));await fs.writeFile(controlFile,JSON.stringify({pid:200,token:owner,action:'start',identity:{pid:200,exe:process.execPath,started:'old'}}));
 await profiles.withControl(home,'start',async()=>{},control);assert.deepEqual(killed,[],'PID reuse removes only stale metadata, never its replacement process');
 for(const action of ['privacy','future']){const bytes=JSON.stringify({pid:201,token:owner,action});await fs.writeFile(controlFile,bytes);await assert.rejects(profiles.withControl(home,'start',async()=>{},control),e=>e.browserFailure.code==='PRIVACY_BUSY');assert.equal(await fs.readFile(controlFile,'utf8'),bytes);await fs.unlink(controlFile);}
 await profiles.withControl(home,'start',async()=>{await assert.rejects(profiles.withControl(home,'start',async()=>{},control),e=>e.browserFailure.code==='CONTROL_BUSY');},control);
 await fs.writeFile(controlFile,JSON.stringify({pid:process.pid,token:owner,action:'start',identity:{exe:'bad'}}));await assert.rejects(profiles.withControl(home,'start',async()=>{},control),e=>e.browserFailure.code==='OWNER_UNCERTAIN');await fs.unlink(controlFile);
 await own.recover(home,exe,options); // Legacy pre-180 profile has no ownership marker.
 await record({owner,pid:202,browserPid:203});await fs.writeFile(profile+'/lockfile','');await own.recover(home,exe,options);await assert.rejects(fs.stat(profile+'/lockfile'),/ENOENT/);
 const browser=live(204,exe,'edge-start',[exe,'--headless=new','--remote-debugging-pipe',`--user-data-dir=${profile}`]);states.set(204,browser);
 await record({owner,pid:202,browserPid:204,browserIdentity:own.receipt(browser)});await own.recover(home,exe,options);assert.deepEqual(killed,[204]);
 for(const value of [live(205,exe,'reused',[exe,'--headless=new','--remote-debugging-pipe',`--user-data-dir=${profile}`]),live(205,exe,'old',[exe,'--headless=new','--remote-debugging-pipe','--user-data-dir=C:/personal']),{state:'unknown',pid:205}]){
  states.set(205,value);await record({owner,pid:202,browserPid:205,browserIdentity:{pid:205,exe,started:'old'}});const bytes=await fs.readFile(dir+'/owner.json','utf8');await assert.rejects(own.recover(home,exe,options),e=>e.browserFailure.code==='OWNER_UNCERTAIN');assert.equal(await fs.readFile(dir+'/owner.json','utf8'),bytes);assert.deepEqual(killed,[204]);
 }
 await record({owner,pid:202,browserPid:203});await assert.rejects(own.recover(home,exe,{...options,scan:async()=>({complete:false,pids:[]})}),e=>e.browserFailure.code==='OWNER_UNCERTAIN');
 await fs.writeFile(profile+'/lockfile','unknown bytes');await assert.rejects(own.recover(home,exe,options),e=>e.browserFailure.code==='LOCK_UNCERTAIN');assert.equal(await fs.readFile(profile+'/lockfile','utf8'),'unknown bytes');await fs.unlink(profile+'/lockfile');
 for(const extra of [{workerIdentity:{exe:'bad'}},{futureWriter:true},{browserPid:0}]){await record({owner,pid:202,browserPid:203,...extra});await assert.rejects(own.recover(home,exe,options),e=>e.browserFailure.code==='OWNER_UNCERTAIN');}
 await record({owner,pid:202,browserPid:203});states.delete(205);await own.recover(home,exe,options);
 const worker=live(206,process.execPath,'worker',[process.execPath,serviceFile,'worker',home,owner,exe]);states.set(206,worker);await record({owner,pid:206,workerIdentity:own.receipt(worker)});assert.equal((await own.recover(home,exe,options)).live,true);assert.deepEqual(killed,[204]);await fs.unlink(dir+'/owner.json');
 if(process.platform!=='win32'){
  await fs.symlink(os.hostname()+'-207',profile+'/SingletonLock');assert.equal(await own.clearLocks(profile,{inspectProcess,scan}),true);await assert.rejects(fs.lstat(profile+'/SingletonLock'),/ENOENT/);
 }
 assert.equal(await fs.readFile(profile+'/saved-cookie-fixture','utf8'),'persistent');assert.equal(await fs.readFile(dir+'/bookmarks.json','utf8'),'fixture bookmark');
 assert.deepEqual(own.argv('"C:\\Program Files\\node.exe" "C:\\app home\\worker.cjs" worker "C:\\app home"'),['C:\\Program Files\\node.exe','C:\\app home\\worker.cjs','worker','C:\\app home']);
 console.log('PASS stale controls, PID reuse, privacy preservation, legacy profile adoption, orphan provenance, stale locks and foreign/unknown owner refusals; no real process terminated');
} finally {await fs.rm(home,{recursive:true,force:true});}
