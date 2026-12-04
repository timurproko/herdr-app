// Process identity, never process-name termination. No personal-browser attachment.
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const run=promisify(execFile);
const canonical=value=>typeof value==='string'?(process.platform==='win32'?path.resolve(value).toLowerCase():path.resolve(value)):'';
function argv(text){
 // Windows CommandLineToArgvW quoting rules; no shell expansion.
 const result=[];let word='',quoted=false,active=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='\\'){
   let n=1;while(text[i+1]==='\\'){n++;i++;}
   if(text[i+1]==='"'){word+='\\'.repeat(Math.floor(n/2));if(n%2){word+='"';i++;}else {quoted=!quoted;i++;}}
   else word+='\\'.repeat(n);active=true;
  }else if(c==='"'){quoted=!quoted;active=true;}
  else if(/\s/.test(c)&&!quoted){if(active){result.push(word);word='';active=false;}}
  else {word+=c;active=true;}
 }
 if(active)result.push(word);return result;
}
function alive(pid){if(!Number.isSafeInteger(pid)||pid<1)return true;try{process.kill(pid,0);return true;}catch(error){return error.code!=='ESRCH';}}
async function inspect(pid){
 if(!Number.isSafeInteger(pid)||pid<1)return {state:'unknown'};
 if(!alive(pid))return {state:'gone',pid};
 try {
  if(process.platform==='win32'){
   const script=`$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if($p){[pscustomobject]@{pid=$p.ProcessId;exe=$p.ExecutablePath;started=$p.CreationDate.ToUniversalTime().Ticks.ToString();command=$p.CommandLine;parent=$p.ParentProcessId}|ConvertTo-Json -Compress}`;
   const {stdout}=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,timeout:4000,maxBuffer:65536});
   if(!stdout.trim())return alive(pid)?{state:'unknown',pid}:{state:'gone',pid};
   const value=JSON.parse(stdout);if(!value.exe||!value.started||!value.command)return {state:'unknown',pid};
   return {...value,state:'live',argv:argv(value.command)};
  }
  if(process.platform==='linux'){
   const [exe,stat,command]=await Promise.all([fs.readlink(`/proc/${pid}/exe`),fs.readFile(`/proc/${pid}/stat`,'utf8'),fs.readFile(`/proc/${pid}/cmdline`,'utf8')]);
   const fields=stat.slice(stat.lastIndexOf(')')+2).split(' ');
   return {state:'live',pid,exe,started:fields[19],parent:Number(fields[1]),argv:command.split('\0').filter(Boolean)};
  }
  if(process.platform==='darwin'){
   const query=field=>run('/bin/ps',['-ww','-p',String(pid),'-o',field+'='],{timeout:3000,maxBuffer:65536}).then(result=>result.stdout.trim());
   const [exe,started,command]=await Promise.all([query('comm'),query('lstart'),query('args')]);
   if(!path.isAbsolute(exe)||!started||!command)return {state:'unknown',pid};
   return {state:'live',pid,exe,started,command};
  }
  // Missing trustworthy executable/start evidence never authorizes termination.
  return {state:'unknown',pid};
 }catch{return alive(pid)?{state:'unknown',pid}:{state:'gone',pid};}
}
function receipt(value){return value?.state==='live'?{pid:value.pid,exe:value.exe,started:value.started}:null;}
function validReceipt(record,pid){return Boolean(record&&record.pid===pid&&typeof record.exe==='string'&&path.isAbsolute(record.exe)&&typeof record.started==='string'&&record.started.length>0&&record.started.length<=96);}
function matches(record,value){return Boolean(record&&value?.state==='live'&&record.pid===value.pid&&record.started===value.started&&canonical(record.exe)===canonical(value.exe));}
function hasProfile(value,profile){
 if(value?.state!=='live')return false;
 if(value.argv)return value.argv.some(arg=>arg.startsWith('--user-data-dir=')&&canonical(arg.slice(16))===canonical(profile));
 const arg='--user-data-dir='+profile;return typeof value.command==='string'&&(value.command.endsWith(' '+arg)||value.command.includes(' '+arg+' '));
}
function browser(value,profile,exe){
 // ps flattens argument boundaries on macOS: useful for conservative discovery,
 // never sufficient authority to terminate a surviving orphan.
 return Boolean(value?.argv&&hasProfile(value,profile)&&canonical(value.exe)===canonical(exe)&&value.argv.includes('--remote-debugging-pipe')&&value.argv.includes('--headless=new'));
}
function worker(value,home,owner,serviceFile){
 if(value?.state!=='live'||canonical(value.exe)!==canonical(process.execPath))return false;
 return value.argv?canonical(value.argv[1])===canonical(serviceFile)&&value.argv[2]==='worker'&&canonical(value.argv[3])===canonical(home)&&value.argv[4]===owner:
   typeof value.command==='string'&&value.command.startsWith(`${process.execPath} ${serviceFile} worker ${home} ${owner} `);
}
async function profileProcesses(profile){
 try {
  if(process.platform==='win32'){
   const {stdout}=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"@(Get-CimInstance Win32_Process -Filter \"Name='msedge.exe' OR Name='chrome.exe'\" | Select-Object ProcessId,CommandLine)|ConvertTo-Json -Compress"],{windowsHide:true,timeout:4000,maxBuffer:4*1024*1024});
   const rows=JSON.parse(stdout||'[]'),list=Array.isArray(rows)?rows:[rows];
   return {complete:list.every(row=>typeof row.CommandLine==='string'&&row.CommandLine.length>0),pids:list.filter(row=>hasProfile({state:'live',argv:argv(row.CommandLine??'')},profile)).map(row=>row.ProcessId)};
  }
  if(process.platform==='darwin'){
   const {stdout}=await run('/bin/ps',['-axww','-o','pid=,args='],{timeout:4000,maxBuffer:4*1024*1024});
   const pids=[];for(const line of stdout.split('\n')){const match=line.match(/^\s*(\d+)\s+(.*)$/);if(match&&hasProfile({state:'live',command:match[2]},profile))pids.push(Number(match[1]));}
   return {complete:true,pids};
  }
  if(process.platform==='linux'){
   const pids=[];let complete=true;
   for(const name of await fs.readdir('/proc'))if(/^\d+$/.test(name)){
    const value=await inspect(Number(name));if(hasProfile(value,profile))pids.push(Number(name));
    // Uninspectable same-user processes cannot be ruled out as profile owners.
    if(value.state==='unknown'){const stat=await fs.stat(`/proc/${name}`).catch(()=>null);if(stat?.uid===process.getuid())complete=false;}
   }
   return {complete,pids};
  }
 }catch{}
 return {complete:false,pids:[]};
}
async function clearLocks(profile,{inspectProcess=inspect,scan=profileProcesses,knownStopped=false}={}){
 const names=['SingletonLock','SingletonCookie','SingletonSocket','lockfile'];
 if(!(await fs.readdir(profile)).some(name=>names.includes(name)))return true;
 const inventory=await scan(profile);
 if(!inventory.complete||inventory.pids.length)return false;
 let proven=knownStopped;
 for(const name of names){
  const file=path.join(profile,name);let stat;try{stat=await fs.lstat(file);}catch(error){if(error.code==='ENOENT')continue;throw error;}
  let stale=proven;
  if(name==='SingletonLock'&&stat.isSymbolicLink()){
   const target=await fs.readlink(file),prefix=os.hostname()+'-';
   stale=target.startsWith(prefix)&&/^\d+$/.test(target.slice(prefix.length))&&(await inspectProcess(Number(target.slice(prefix.length)))).state==='gone';
   if(stale)proven=true;
  }
  if(!stale||!stat.isSymbolicLink()&&(!stat.isFile()||stat.size!==0))return false;
  const current=await fs.lstat(file);if(current.ino!==stat.ino||current.mtimeMs!==stat.mtimeMs||current.size!==stat.size)return false;
  await fs.unlink(file); // Unlink only; never traverse Chromium singleton symlinks.
 }
 return true;
}
async function recover(home,exe,{inspectProcess=inspect,scan=profileProcesses,terminate=pid=>process.kill(pid),pause=ms=>new Promise(r=>setTimeout(r,ms)),serviceFile=path.join(__dirname,'service.cjs')}={}){
 const {record,policy}=require('./profile.cjs'),{directory}=require('./frames.cjs'),{exception}=await import('./failure.mjs');
 const dir=await directory(home,'data/browser');
 const lock=path.join(dir,'owner.json'),state=path.join(dir,'service.json'),old=await record(lock),info=await record(state);
 if(old&&(typeof old.owner!=='string'||!/^[a-f0-9]{32}$/.test(old.owner)||!Number.isSafeInteger(old.pid)||old.pid<1||
  old.browserPid!==undefined&&(!Number.isSafeInteger(old.browserPid)||old.browserPid<1||old.browserPid===old.pid)||
  old.keep!==undefined&&typeof old.keep!=='boolean'||old.workerIdentity&&!validReceipt(old.workerIdentity,old.pid)||old.browserIdentity&&!validReceipt(old.browserIdentity,old.browserPid)||
  Object.keys(old).some(key=>!['owner','pid','browserPid','keep','workerIdentity','browserIdentity'].includes(key))||info&&(info.owner!==old.owner||info.pid!==old.pid)))throw exception('OWNER_UNCERTAIN','ownership');
 const keep=old?.keep??(await policy(home)).keep;
 if(!old&&!keep){if(info)throw exception('OWNER_UNCERTAIN','ownership');return {live:false};}
 const profile=await directory(home,keep?'data/browser/profile':`data/browser/sessions/${old.owner}`);
 if(!old){if(info)throw exception('OWNER_UNCERTAIN','ownership');if(!await clearLocks(profile,{inspectProcess,scan}))throw exception('LOCK_UNCERTAIN','profile');return {live:false};}
 const parent=await inspectProcess(old.pid);
 const realWorker=worker(parent,home,old.owner,serviceFile)&&(!old.workerIdentity||matches(old.workerIdentity,parent));
 if(realWorker)return {live:true,owner:old,info};
 if(parent.state==='unknown'||parent.state==='live'&&(!old.workerIdentity||matches(old.workerIdentity,parent)))throw exception('OWNER_UNCERTAIN','ownership');
 let knownStopped=false;
 if(old.browserPid){
  const child=await inspectProcess(old.browserPid);
  if(child.state==='unknown')throw exception('OWNER_UNCERTAIN','ownership');
  if(child.state==='live'){
   if(!old.browserIdentity||!matches(old.browserIdentity,child)||!browser(child,profile,exe))throw exception('OWNER_UNCERTAIN','ownership');
   if(JSON.stringify(await record(lock))!==JSON.stringify(old))throw exception('OWNER_UNCERTAIN','ownership');
   const fresh=await inspectProcess(old.browserPid);if(!matches(old.browserIdentity,fresh)||!browser(fresh,profile,exe))throw exception('OWNER_UNCERTAIN','ownership');
   await terminate(old.browserPid);
   for(let n=0;n<80;n++){if((await inspectProcess(old.browserPid)).state==='gone'){knownStopped=true;break;}await pause(50);}
   if(!knownStopped)throw exception('PROFILE_BUSY','ownership');
  }else knownStopped=true;
 }
 const inventory=await scan(profile);
 if(!inventory.complete)throw exception('OWNER_UNCERTAIN','profile');
 if(inventory.pids.length)throw exception('PROFILE_BUSY','profile');
 if(!await clearLocks(profile,{inspectProcess,scan,knownStopped}))throw exception('LOCK_UNCERTAIN','profile');
 if(JSON.stringify(await record(lock))!==JSON.stringify(old))throw exception('OWNER_UNCERTAIN','ownership');
 await fs.rm(state,{force:true});await fs.unlink(lock);return {live:false};
}
module.exports={canonical,argv,alive,inspect,receipt,validReceipt,matches,hasProfile,browser,worker,profileProcesses,clearLocks,recover};
