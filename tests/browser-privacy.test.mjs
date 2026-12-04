import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {EventEmitter} from 'node:events';
const require=createRequire(import.meta.url),{policy,manage,withControl,maintenance,profile,alive}=require('../src/services/browser/profile.cjs');
const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts'),'browser-privacy-'));
try{
 assert.deepEqual(await policy(root),{version:1,revision:0,keep:true});
 const saved=await profile(root,'a'.repeat(32),true);await fs.writeFile(path.join(saved,'marker'),'saved login');await fs.writeFile(path.join(root,'unrelated'),'keep');
 const lock=path.join(root,'data/browser/owner.json'),serviceState=path.join(root,'data/browser/service.json'),dead=2147483647,deadBrowser=2147483646,token='c'.repeat(32);
 assert.equal(alive(dead),false);assert.equal(alive(deadBrowser),false);
 for(const owner of [
  {pid:dead},{owner:token,pid:dead},{pid:dead,browserPid:deadBrowser},
  {owner:'invalid',pid:dead,browserPid:deadBrowser},{owner:[token],pid:dead,browserPid:deadBrowser},
  {owner:token,browserPid:deadBrowser},{owner:token,pid:0,browserPid:deadBrowser},
  {owner:token,pid:dead,browserPid:0},{owner:token,pid:dead,browserPid:null},
  {owner:token,pid:dead,browserPid:dead},{owner:token,pid:dead,browserPid:deadBrowser,futureWriter:123}
 ]){
  const bytes=JSON.stringify(owner);await fs.writeFile(lock,bytes);
  for(const action of ['clear','keep']){
   await assert.rejects(manage(root,{action,keep:false,revision:0}),/ownership is uncertain/);
   assert.equal(await fs.readFile(path.join(saved,'marker'),'utf8'),'saved login','Incomplete ownership must not delete profile bytes');
   assert.deepEqual(await policy(root),{version:1,revision:0,keep:true},'Incomplete ownership must not commit a policy revision');
   assert.equal(await fs.readFile(lock,'utf8'),bytes,'Uncertain ownership evidence is preserved');
  }
  await fs.rm(lock);
 }
 await fs.writeFile(lock,JSON.stringify({owner:token,pid:dead,browserPid:deadBrowser}));await fs.writeFile(serviceState,JSON.stringify({owner:'d'.repeat(32),pid:dead}));
 await assert.rejects(manage(root,{action:'clear',revision:0}),/ownership is uncertain/);assert.equal(await fs.readFile(path.join(saved,'marker'),'utf8'),'saved login');assert.equal((await policy(root)).revision,0);await fs.rm(lock);await fs.rm(serviceState);
 let value=await manage(root,{action:'keep',keep:false,revision:0});assert.equal(value.keep,false);assert.equal(await fs.readFile(path.join(saved,'marker'),'utf8'),'saved login');
 await assert.rejects(manage(root,{action:'clear',revision:0}),/changed/);assert.equal(await fs.readFile(path.join(saved,'marker'),'utf8'),'saved login');
 await withControl(root,'privacy',async()=>{assert.equal(await maintenance(root),true);await assert.rejects(withControl(root,'start',async()=>{}),error=>error.browserFailure?.code==='PRIVACY_BUSY');
  const {BrowserService}=require('../src/services/browser/service.cjs'),cdp=new EventEmitter();cdp.send=()=>{throw Error('Must not dispatch');};const service=new BrowserService(root,cdp,{maintenance:()=>maintenance(root)});
  await assert.rejects(service.acquire({},{pane:'blocked'}),/changing/);assert.equal(service.tabs.size,0);
 });assert.equal(await maintenance(root),false);
 const session=await profile(root,'b'.repeat(32),false);await fs.writeFile(path.join(session,'test'),'disposable');
 await assert.rejects(manage(root,{action:'clear',revision:1}),/ownership is uncertain/,'A live session marker is never deleted');
 await fs.writeFile(path.join(session,'custom-owner.json'),JSON.stringify({owner:'b'.repeat(32),pid:2147483647}));
 const nestedTarget=path.join(root,'nested-target');await fs.mkdir(nestedTarget);await fs.writeFile(path.join(nestedTarget,'keep'),'not browser data');await fs.symlink(nestedTarget,path.join(saved,'linked'),process.platform==='win32'?'junction':'dir');
 value=await manage(root,{action:'clear',revision:1});assert.equal(await fs.readFile(path.join(nestedTarget,'keep'),'utf8'),'not browser data','Recursive removal never follows a nested directory link');assert.equal(value.keep,false);assert.equal(value.revision,2);await assert.rejects(fs.stat(saved),/ENOENT/);await assert.rejects(fs.stat(session),/ENOENT/);assert.equal(await fs.readFile(path.join(root,'unrelated'),'utf8'),'keep');
 // Unknown/corrupt policy is not silently reset.
 const state=path.join(root,'data/browser/profile-settings.json');await fs.writeFile(state,JSON.stringify({version:99,revision:2,keep:true}));await assert.rejects(policy(root),/Unknown/);await fs.writeFile(state,'null');await assert.rejects(policy(root),/Unsafe/);await fs.writeFile(state,JSON.stringify({...value,futureField:true}));await assert.rejects(policy(root),/Unknown/);await fs.writeFile(state,JSON.stringify(value));
 // Neither linked profile data nor a live/legacy owner can be cleared.
 const outside=path.join(root,'outside');await fs.mkdir(outside);await fs.writeFile(path.join(outside,'personal'),'untouched');await fs.symlink(outside,saved,process.platform==='win32'?'junction':'dir');
 await assert.rejects(manage(root,{action:'clear',revision:2}),/Unsafe/);assert.equal(await fs.readFile(path.join(outside,'personal'),'utf8'),'untouched');await fs.unlink(saved);
 await fs.writeFile(lock,JSON.stringify({owner:token,pid:process.pid,browserPid:deadBrowser}));await assert.rejects(manage(root,{action:'clear',revision:2}),/Close all Browser tabs/);assert.equal(JSON.parse(await fs.readFile(lock,'utf8')).owner,token);await fs.rm(lock);
 assert.equal((await policy(root)).revision,2);
 await profile(root,token,true);await fs.writeFile(path.join(saved,'marker'),'proven dead owner');await fs.writeFile(lock,JSON.stringify({owner:token,pid:dead,browserPid:deadBrowser}));await fs.writeFile(serviceState,JSON.stringify({owner:token,pid:dead}));
 value=await manage(root,{action:'clear',revision:2});assert.equal(value.revision,3);assert.equal(value.keep,false);await assert.rejects(fs.stat(saved),/ENOENT/);await assert.rejects(fs.stat(lock),/ENOENT/);await assert.rejects(fs.stat(serviceState),/ENOENT/);
 console.log('PASS default/local policy, dormant data, disposable ownership, revisions, serialization, unsafe-path and live-owner refusals');
}finally{await fs.rm(root,{recursive:true,force:true});}
