// GUI-local privacy operations only. Never imports or copies a personal profile.
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const {directory}=require('./frames.cjs');
const {WebSocket}=require('../private-actions/vendor/ws');
const ownership=require('./ownership.cjs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function alive(pid){if(!Number.isSafeInteger(pid)||pid<1)return true;try{process.kill(pid,0);return true;}catch(error){return error.code!=='ESRCH';}}
async function record(file){try{const stat=await fs.lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>8192)throw Error('Unsafe browser record');const value=JSON.parse(await fs.readFile(file,'utf8'));if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Unsafe browser record');return value;}catch(error){if(error.code==='ENOENT')return null;throw error;}}
async function policy(home){const dir=await directory(home,'data/browser'),value=await record(path.join(dir,'profile-settings.json'));if(value===null)return {version:1,revision:0,keep:true};if(value.version!==1||typeof value.keep!=='boolean'||!Number.isSafeInteger(value.revision)||value.revision<0||Object.keys(value).some(key=>!['version','revision','keep'].includes(key)))throw Error('Unknown browser profile settings');return {version:1,revision:value.revision,keep:value.keep};}
async function withControl(home,action,run,{inspectProcess=ownership.inspect,pause=sleep,waitMs=35000}={}){
 const dir=await directory(home,'data/browser'),file=path.join(dir,'control.json'),token=randomBytes(16).toString('hex');
 const {exception}=await import('./failure.mjs');let handle;
 const deadline=Date.now()+waitMs;
 // A process query can take seconds on Windows. Do it before exclusive creation
 // so peers never observe an empty record while this read-only work is pending.
 const identity=ownership.receipt(await inspectProcess(process.pid));let initializingUntil;
 for(;;){
  try{handle=await fs.open(file,'wx',0o600);break;}
  catch(error){
   if(error.code!=='EEXIST'||action!=='start')throw error;
   let old;
   try{old=await record(file);}
   catch(error){
    if(!(error instanceof SyntaxError))throw error;
    // Exclusive create and write are separate filesystem operations. Join a
    // bounded initialization window, but never delete an incomplete/unknown file.
    initializingUntil??=Math.min(deadline,Date.now()+1000);
    if(Date.now()>=initializingUntil)throw exception('OWNER_UNCERTAIN','control');
    await pause(25);continue;
   }
   initializingUntil=undefined;
   if(!old){if(Date.now()>=deadline)throw exception('CONTROL_BUSY','control');continue;}
   if(old.action!=='start')throw exception('PRIVACY_BUSY','control');
   if(!Number.isSafeInteger(old.pid)||old.pid<1||typeof old.token!=='string'||!/^[a-f0-9]{32}$/.test(old.token)||old.identity&&!ownership.validReceipt(old.identity,old.pid))throw exception('OWNER_UNCERTAIN','control');
   const current=await inspectProcess(old.pid);
   // PID reuse is not ownership. No process is killed to recover this record.
   const stale=current.state==='gone'||old.identity&&current.state==='live'&&!ownership.matches(old.identity,current);
   if(stale){const unchanged=await record(file);if(JSON.stringify(unchanged)!==JSON.stringify(old))continue;await fs.unlink(file);continue;}
   if(current.state==='unknown')throw exception('OWNER_UNCERTAIN','control');
   if(Date.now()>=deadline)throw exception('CONTROL_BUSY','control');
   await pause(100);
  }
 }
 try{await handle.writeFile(JSON.stringify({pid:process.pid,token,action,...(identity?{identity}:{})}));await handle.close();return await run();}
 finally{await handle.close().catch(()=>{});if((await record(file))?.token===token)await fs.rm(file);}
}
async function maintenance(home){const value=await record(path.join(await directory(home,'data/browser'),'control.json'));return value!==null&&value.action!=='start';}
async function profile(home,owner,keep){
 if(keep)return directory(home,'data/browser/profile');
 if(!/^[a-f0-9]{32}$/.test(owner))throw Error('Invalid browser profile owner');
 const dir=await directory(home,`data/browser/sessions/${owner}`);
 await fs.writeFile(path.join(dir,'custom-owner.json'),JSON.stringify({owner,pid:process.pid}),{flag:'wx',mode:0o600});return dir;
}
async function removeProfile(home,relative){const dir=await directory(home,relative);await fs.rm(dir,{recursive:true});}
async function cleanSessions(home){
 const root=await directory(home,'data/browser/sessions');
 for(const name of await fs.readdir(root)){
  if(!/^[a-f0-9]{32}$/.test(name))throw Error('Unknown browser session data');
  const dir=await directory(home,`data/browser/sessions/${name}`),owner=await record(path.join(dir,'custom-owner.json'));
  if(owner?.owner!==name||alive(owner.pid))throw Error('Browser session ownership is uncertain');
  await removeProfile(home,`data/browser/sessions/${name}`);
 }
}
async function stopRequest(info){
 const socket=new WebSocket(`ws://127.0.0.1:${info.port}`);let timer;
 try{await Promise.race([new Promise((resolve,reject)=>{
  socket.once('error',reject);socket.once('close',()=>reject(Error('Browser stop outcome is uncertain')));
  socket.once('open',()=>socket.send(JSON.stringify({auth:info.capability})));
  let auth=false;socket.on('message',bytes=>{try{const reply=JSON.parse(bytes);if(!auth){if(!reply.authenticated)throw Error('Browser authentication refused');auth=true;socket.send(JSON.stringify({id:1,op:'shutdown',args:{}}));}else if(reply.id===1){if(reply.error)throw Error('Browser stop refused');resolve();}}catch(error){reject(error);}});
 }),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser stop outcome is uncertain')),4000);})]);}
 finally{clearTimeout(timer);socket.terminate();}
}
async function stopOwned(home){
 const dir=await directory(home,'data/browser'),lock=path.join(dir,'owner.json'),state=path.join(dir,'service.json');
 const owner=await record(lock),info=await record(state);
 if(!owner){if(info)throw Error('Browser ownership is uncertain');return;}
 // Startup writes the worker PID before it can record Chromium's PID. A dead
 // worker alone cannot prove that no browser was spawned in that interval.
 const validPid=pid=>Number.isSafeInteger(pid)&&pid>0;
 if(typeof owner.owner!=='string'||!/^[a-f0-9]{32}$/.test(owner.owner)||!validPid(owner.pid)||!validPid(owner.browserPid)||owner.pid===owner.browserPid||
    Object.keys(owner).some(key=>!['owner','pid','browserPid','keep','workerIdentity','browserIdentity'].includes(key))||
    owner.workerIdentity&&!ownership.validReceipt(owner.workerIdentity,owner.pid)||owner.browserIdentity&&!ownership.validReceipt(owner.browserIdentity,owner.browserPid)||
    Object.hasOwn(owner,'keep')&&typeof owner.keep!=='boolean')throw Error('Browser ownership is uncertain');
 if(info&&(info.owner!==owner.owner||info.pid!==owner.pid))throw Error('Browser ownership is uncertain');
 if(alive(owner.pid)||alive(owner.browserPid)){
  if(!info||info.owner!==owner.owner||info.pid!==owner.pid||info.profileVersion!==1||!Number.isInteger(info.port)||info.port<1||info.port>65535||!/^[a-f0-9]{64}$/.test(info.capability))throw Error('Close all Browser tabs and wait up to 45 seconds before changing browsing data');
  await stopRequest(info);
  for(let n=0;n<400;n++){if(!(await record(lock))&&!alive(owner.pid)&&!alive(owner.browserPid)){return;}await sleep(50);}
  throw Error('Browser shutdown is uncertain. Check again before retrying');
 }
 // Both recorded processes are proven dead; no process is killed here.
 const unchanged=await record(lock);
 if(!unchanged||unchanged.owner!==owner.owner||unchanged.pid!==owner.pid||unchanged.browserPid!==owner.browserPid)throw Error('Browser owner changed');
 await fs.rm(state,{force:true});await fs.rm(lock);
}
async function manage(home,{action,keep,revision}){
 if(!['keep','clear'].includes(action)||!Number.isSafeInteger(revision)||revision<0||action==='keep'&&typeof keep!=='boolean')throw Error('Invalid browser privacy action');
 return withControl(home,'privacy',async()=>{
  const current=await policy(home);if(current.revision!==revision)throw Error('Browsing settings changed. Check again before retrying');
  if(action==='keep'&&keep===current.keep)return current;
  await stopOwned(home);await cleanSessions(home);
  if(action==='clear')await removeProfile(home,'data/browser/profile');
  const next={version:1,revision:current.revision+1,keep:action==='keep'?keep:current.keep};
  const dir=await directory(home,'data/browser'),file=path.join(dir,'profile-settings.json'),temp=`${file}.${randomBytes(8).toString('hex')}.tmp`;
  await fs.writeFile(temp,JSON.stringify(next),{flag:'wx',mode:0o600});
  try{await fs.rename(temp,file);}catch(error){await fs.rm(temp,{force:true});throw error;}return next;
 });
}
module.exports={policy,withControl,maintenance,profile,removeProfile,cleanSessions,manage,alive,record};
