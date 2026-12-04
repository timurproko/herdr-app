'use strict';
// Fixed installer; only installed desktop payloads.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=bytes=>bytes===null?null:crypto.createHash('sha256').update(bytes).digest('hex');
const reject=(code,reason)=>{throw Object.assign(Error(code),{code,reason,outcome:'refused'});};
const INSTALL_EXECUTION=180000,INSTALL_CLEANUP=120000,INSTALL_TRANSPORT=310000,INSTALL_HANDOFF=330000;
const reasons=['runtime','metadata','launcher','bin','permissions','permission-check','path','compiler','recovery'];
function installReason(error){return reasons.includes(error?.reason)?error.reason:({__proto__:null,'STORE_PERMISSIONS':'permissions','STORE_PERMISSION_CHECK':'permission-check','STORE_UNSAFE_PATH':'path','STORE_IN_CHECKOUT':'path'})[error?.code];}
function installationError(error){
 const code=['RUNTIME_CONFLICT','RUNTIME_BUSY','RUNTIME_INVALID','RUNTIME_PATH','RUNTIME_TIMEOUT','STALE','MACHINE_CHANGED'].includes(error?.code)?error.code:'CONFIG_UNKNOWN';
 const reason=code==='RUNTIME_CONFLICT'?installReason(error):undefined;
 return {code,...(reason?{reason}:{}),outcome:error?.outcome==='refused'?'refused':'unknown'};
}
const names=['attachments','download','cli','client','control','credentials','discovery','errors','help','operations','owner','policy','setup'];
const paths=[...names.map(n=>`lib/trello/${n}.cjs`),'lib/trello/TRELLO.txt','lib/trello/bash-env.txt','scripts/trello-launchers.mjs','scripts/files.mjs','package.json'];
function safe(file){for(let p=path.resolve(file);;p=path.dirname(p)){try{if(fs.lstatSync(p).isSymbolicLink())reject('RUNTIME_CONFLICT');}catch(e){if(e.code!=='ENOENT')throw e;}if(path.dirname(p)===p)break;}return file;}
function bytes(file){safe(file);try{const s=fs.statSync(file);if(!s.isFile()||s.size>2097152)reject('RUNTIME_CONFLICT');return fs.readFileSync(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
function json(file){const b=bytes(file);return b===null?null:JSON.parse(b);}
function revision(files){return hash(Buffer.from(JSON.stringify(Object.entries(files).sort(([a],[b])=>a.localeCompare(b)).map(([name,value])=>[name,hash(Buffer.from(value,'base64'))]))));}
function payload(runtime){
 const files=Object.fromEntries(paths.map(rel=>{const value=bytes(path.join(runtime,rel));if(!value)reject('RUNTIME_MISSING');return [rel,value.toString('base64')];}));
 return {version:1,files,revision:revision(files)};
}
function validate(p){
 if(p?.version!==1||!p.files||Object.keys(p.files).sort().join()!==[...paths].sort().join()||Object.values(p.files).some(v=>typeof v!=='string'||v.length>1048576||Buffer.from(v,'base64').toString('base64')!==v)||p.revision!==revision(p.files))reject('RUNTIME_INVALID');
 if(Buffer.from(p.files['package.json'],'base64').toString().trim()!=='{"type":"module"}')reject('RUNTIME_INVALID');
 return p;
}
function pendingFiles(home){try{return fs.readdirSync(safe(path.join(home,'.customizations'))).filter(n=>n==='trello-runtime-pending.json'||n.startsWith('trello-runtime-pending-')&&n.endsWith('.json')).map(n=>path.join(home,'.customizations',n));}catch(e){if(e.code==='ENOENT')return [];throw e;}}
function probe(runtime,expected){
 try{
  if(pendingFiles(path.resolve(runtime,'../..')).length)return {runtime:'missing'};
  const hashes=Object.fromEntries(paths.map(rel=>[rel,hash(bytes(path.join(runtime,rel)))]));
  const matches=typeof expected==='string'?hash(Buffer.from(JSON.stringify(Object.entries(hashes).sort(([a],[b])=>a.localeCompare(b)))))===expected:paths.every(rel=>hashes[rel]===expected[rel]);
  return {runtime:matches?'ready':bytes(path.join(runtime,'lib/trello/cli.cjs'))?'outdated':'missing'};
 }
 catch{return {runtime:'blocked'};}
}
// SSH sends only this fixed probe in its CMD-limited public command. The exact
// authenticated installer source is hash-bound and follows READY over stdin.
function probeSource(){return `const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const hash=${hash.toString()},reject=${reject.toString()},paths=${JSON.stringify(paths)},INSTALL_EXECUTION=${INSTALL_EXECUTION},INSTALL_CLEANUP=${INSTALL_CLEANUP},INSTALL_TRANSPORT=${INSTALL_TRANSPORT};${safe.toString()}${bytes.toString()}${pendingFiles.toString()}${probe.toString()}module.exports={hash,probe,INSTALL_EXECUTION,INSTALL_CLEANUP,INSTALL_TRANSPORT};`;}
function transactionTargets(home){return [...paths.map(rel=>path.join(home,'.customizations/runtime',rel)),path.join(home,'.customizations/trello-runtime.json'),path.join(home,'.customizations/manifest.json')];}
function validateBackup(home,saved,bin){
 const targets=transactionTargets(home);
 if(saved?.version!==1||saved.home!==home||saved.launchers?.home!==home||saved.launchers?.bin!==bin||!Array.isArray(saved.files)||saved.files.length>targets.length||new Set(saved.files.map(j=>j?.file)).size!==saved.files.length||saved.files.some(j=>!j||!targets.includes(j.file)||j.before!==null&&(typeof j.before!=='string'||j.before.length>2796204||Buffer.from(j.before,'base64').toString('base64')!==j.before)||!/^[a-f0-9]{64}$/.test(j.after)))reject('RUNTIME_CONFLICT','metadata');
}
function restoreJobs(jobs,launchers,scope){
 for(const j of [...jobs].reverse()){
  const before=j.before===null?null:Buffer.from(j.before,'base64'),actual=hash(bytes(j.file));
  if(actual===hash(before))continue;if(actual!==j.after)reject('RUNTIME_CONFLICT','runtime');
  if(before===null)launchers.removeTrelloOutput(j.file,scope,j.after);else launchers.writeTrelloOutput(j.file,before,j.after,()=>{},scope);
 }
}
function recoverPending(home,bin,pending,launchers,scope){
 const candidates=pendingFiles(home);if(!candidates.length)return false;if(candidates.length!==1)reject('RUNTIME_CONFLICT','metadata');
 pending=candidates[0];const claimMatch=/^trello-runtime-pending-(\d+)-[a-f0-9]{24}\.json$/.exec(path.basename(pending));
 if(path.basename(pending)!=='trello-runtime-pending.json'&&!claimMatch)reject('RUNTIME_CONFLICT','metadata');
 try{launchers.verifyTrelloOutputs([pending],scope);}catch(e){reject('RUNTIME_CONFLICT',installReason(e)??'metadata');}
 const raw=bytes(pending);
 let tx;try{tx=JSON.parse(raw);}catch{reject('RUNTIME_CONFLICT','metadata');}
 if(tx?.version!==1||tx.home!==home||tx.bin!==bin||!Number.isSafeInteger(tx.pid)||tx.pid<1||!/^[a-f0-9]{24}\.json$/.test(tx.backup??'')||!/^[a-f0-9]{64}$/.test(tx.digest??'')||!Array.isArray(tx.lock)||tx.lock.length!==3||tx.lock.some(s=>typeof s!=='string'||!/^\d+$/.test(s)))reject('RUNTIME_CONFLICT','metadata');
 // EPERM and reused PIDs are not proof of death. Never unlock a live writer.
 for(const pid of new Set([tx.pid,...(claimMatch?[Number(claimMatch[1])]:[])])){
  if(!Number.isSafeInteger(pid)||pid<1)reject('RUNTIME_CONFLICT','metadata');
  try{process.kill(pid,0);reject('RUNTIME_BUSY');}catch(e){if(e.code==='RUNTIME_BUSY')throw e;if(e.code!=='ESRCH')reject('RUNTIME_CONFLICT','recovery');}
 }
 const journal=path.join(home,'.customizations/trello-runtime-backups',tx.backup);
 launchers.prepareTrello(home,bin,[pending,journal,...transactionTargets(home)],[],{migrate:false});
 try{launchers.verifyTrelloOutputs([journal],scope);}catch(e){reject('RUNTIME_CONFLICT',installReason(e)??'metadata');}
 const journalRaw=bytes(journal);if(hash(journalRaw)!==tx.digest)reject('RUNTIME_CONFLICT','metadata');
 let saved;try{saved=JSON.parse(journalRaw);}catch{reject('RUNTIME_CONFLICT','metadata');}validateBackup(home,saved,bin);
 // Validate every target before claiming or recovering any output.
 const state={before:true,after:true};
 for(const j of saved.files){const actual=hash(bytes(j.file)),before=hash(j.before===null?null:Buffer.from(j.before,'base64'));if(![j.after,before].includes(actual))reject('RUNTIME_CONFLICT','runtime');state.before&&=actual===before;state.after&&=actual===j.after;}
 let lock,launcherState;
 try{launcherState=launchers.verifyLauncherRecovery(home,saved.launchers);lock=launchers.launcherLockIdentity(home,saved.launchers);if(lock!==null&&JSON.stringify(lock)!==JSON.stringify(tx.lock))throw Error();}catch(e){reject('RUNTIME_CONFLICT',installReason(e)??'recovery');}
 const restored=state.before&&launcherState.before,committed=state.after&&launcherState.after;
 if(lock===null&&!restored&&!committed)reject('RUNTIME_CONFLICT','recovery');
 // Rename is the exclusive claim: its PID is visible atomically, even if killed
 // before the JSON writer field is updated. The bin-lock identity never changes.
 const claim=path.join(home,'.customizations',`trello-runtime-pending-${process.pid}-${crypto.randomBytes(12).toString('hex')}.json`);
 if(hash(bytes(pending))!==hash(raw)||fs.existsSync(claim))reject('RUNTIME_BUSY');
 try{fs.renameSync(pending,claim);}catch(e){if(e.code==='ENOENT')reject('RUNTIME_BUSY');throw e;}
 let claimedRaw=raw;
 try{
  if(lock!==null)launchers.withLauncherLock(home,saved.launchers,true,apply=>{
   const next=Buffer.from(JSON.stringify({...tx,pid:process.pid})+'\n');launchers.writeTrelloOutput(claim,next,hash(raw),()=>{},scope);claimedRaw=next;
   restoreJobs(saved.files,launchers,scope);apply(true);
  },{identity:tx.lock,keepOnError:()=>true});
  // Missing lock is accepted only for a completely committed/restored snapshot;
  // the previous writer released it after finishing, before record retirement.
  launchers.removeTrelloOutput(claim,scope,hash(claimedRaw));
  if(lock!==null||!committed)launchers.removeTrelloOutput(journal,scope,tx.digest);
 }catch(e){throw Object.assign(e,{outcome:'unknown'});}
 return true;
}
async function launcherModule(p){
 // Reuse owned installer without staging.
 const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
 const files=url(Buffer.from(p.files['scripts/files.mjs'],'base64').toString());
 // The authenticated payload carries the canonical CJS ACL implementation.
 const security=url(`import {createRequire} from 'node:module';const native=createRequire(process.execPath);const load=(source,require)=>{const m={exports:{}};new Function('require','module','exports',source)(require,m,m.exports);return m.exports;};const errors=load(${JSON.stringify(Buffer.from(p.files['lib/trello/errors.cjs'],'base64').toString())},native);export default load(${JSON.stringify(Buffer.from(p.files['lib/trello/credentials.cjs'],'base64').toString())},name=>name==='./errors.cjs'?errors:native(name));`);
 const source=Buffer.from(p.files['scripts/trello-launchers.mjs'],'base64').toString().replace("'./files.mjs'",JSON.stringify(files)).replace("'../lib/trello/credentials.cjs'",JSON.stringify(security));
 return import(url(source));
}
async function install(home,p,{bin=process.env.HERDR_TRELLO_BIN||path.join(require('node:os').homedir(),'.local/bin'),envPath=process.env.PATH||'',beforeCommit=()=>{}}={}){
 validate(p);home=path.resolve(home);bin=path.resolve(bin);safe(home);const launchers=await launcherModule(p);
 const scope=launchers.homeOutputScope(home);
 const runtime=path.join(home,'.customizations/runtime'),record=path.join(home,'.customizations/trello-runtime.json');
 const backupName=crypto.randomBytes(12).toString('hex')+'.json',journal=path.join(home,'.customizations/trello-runtime-backups',backupName);
 const fullFile=path.join(home,'.customizations/manifest.json');
 const pending=path.join(home,'.customizations/trello-runtime-pending.json');
 const targets=[...paths.map(rel=>path.join(runtime,rel)),record,fullFile,journal,pending];
 try{launchers.prepareTrello(home,bin,targets,[],{migrate:false});}catch(e){reject('RUNTIME_CONFLICT',installReason(e)??'path');}
 const recovered=recoverPending(home,bin,pending,launchers,scope);
 let oldRecord,fullRaw,full;
 try{oldRecord=json(record);fullRaw=bytes(fullFile);full=fullRaw?JSON.parse(fullRaw):null;}catch{reject('RUNTIME_CONFLICT','metadata');}
 if(oldRecord&&(oldRecord.version!==1||oldRecord.home!==home||!oldRecord.files)||full&&(full.version!==2||full.id!=='custom'||!full.files))reject('RUNTIME_CONFLICT','metadata');
 const oldHashes={...oldRecord?.files,...full?.files};
 const jobs=paths.map(rel=>{
  const file=path.join(runtime,rel),before=bytes(file),after=Buffer.from(p.files[rel],'base64'),key='.customizations/runtime/'+rel;
  if(before!==null&&hash(before)!==oldHashes[key])reject('RUNTIME_CONFLICT','runtime');
  return {key,file,before,after};
 });
 let plan;
 try{plan=launchers.planLaunchers(home,bin,envPath);}catch(e){reject('RUNTIME_CONFLICT',installReason(e));}
 const nextHashes=Object.fromEntries(jobs.map(j=>[j.key,hash(j.after)]));
 jobs.push({file:record,before:bytes(record),after:Buffer.from(JSON.stringify({version:1,home,revision:p.revision,files:nextHashes,backup:backupName})+'\n')});
 if(full)jobs.push({file:fullFile,before:fullRaw,after:Buffer.from(JSON.stringify({...full,files:{...full.files,...nextHashes}},null,2)+'\n')});
 const backup={version:1,home,files:jobs.map(j=>({file:j.file,before:j.before?.toString('base64')??null,after:hash(j.after)})),launchers:plan};
 const journalRaw=Buffer.from(JSON.stringify(backup)+'\n');let pendingRaw,cleanupComplete=false;
 try{
  launchers.prepareTrello(home,bin,targets);
  launchers.withLauncherLock(home,plan,false,apply=>{
   try{
    beforeCommit();launchers.writeTrelloOutput(journal,journalRaw,null,beforeCommit,scope);
    pendingRaw=Buffer.from(JSON.stringify({version:1,home,bin,pid:process.pid,backup:backupName,digest:hash(journalRaw),lock:launchers.launcherLockIdentity(home,plan)})+'\n');
    launchers.writeTrelloOutput(pending,pendingRaw,null,beforeCommit,scope);
    for(const j of jobs){beforeCommit();if(hash(bytes(j.file))!==hash(j.before))reject('RUNTIME_CONFLICT','runtime');if(hash(j.before)!==hash(j.after))launchers.writeTrelloOutput(j.file,j.after,hash(j.before),beforeCommit,scope);}
    beforeCommit();apply();beforeCommit();
   }catch(error){
    // Cleanup has a separate worker/transport grace; never call an expired
    // admission guard during owned rollback, or discard a recovery journal.
    try{restoreJobs(backup.files,launchers,scope);apply(true);cleanupComplete=true;}
    catch{throw Object.assign(error,{outcome:'unknown'});}
    throw Object.assign(error,{outcome:'refused'});
   }
  },{keepOnError:()=>!cleanupComplete&&fs.existsSync(pending)});
  launchers.removeTrelloOutput(pending,scope,hash(pendingRaw));
 }catch(e){
  if(cleanupComplete){if(pendingRaw&&bytes(pending)!==null)launchers.removeTrelloOutput(pending,scope,hash(pendingRaw));if(bytes(journal)!==null)launchers.removeTrelloOutput(journal,scope,hash(journalRaw));}
  if(e.code==='EEXIST')reject('RUNTIME_BUSY');throw Object.assign(Error('RUNTIME_CONFLICT'),{code:e.code==='STALE'||e.code?.startsWith('RUNTIME_')?e.code:'RUNTIME_CONFLICT',reason:installReason(e),outcome:e.outcome==='refused'?'refused':'unknown'});}
 return {runtime:'ready',installed:true,revision:p.revision,...(recovered?{recovered:true}:{})};
}
async function rollback(home) {
 home=path.resolve(home);if(pendingFiles(home).length)reject('RUNTIME_BUSY');const record=json(path.join(home,'.customizations/trello-runtime.json'));
 if(!record||!/^[a-f0-9]{24}\.json$/.test(record.backup??''))reject('RUNTIME_CONFLICT');
 const journal=path.join(home,'.customizations/trello-runtime-backups',record.backup),saved=json(journal);
 const targets=[...paths.map(rel=>path.join(home,'.customizations/runtime',rel)),path.join(home,'.customizations/trello-runtime.json'),path.join(home,'.customizations/manifest.json')];
 if(saved?.version!==1||saved.home!==home||!Array.isArray(saved.files)||saved.files.some(j=>!targets.includes(j.file)||j.before!==null&&typeof j.before!=='string'||! /^[a-f0-9]{64}$/.test(j.after)))reject('RUNTIME_CONFLICT');
 for(const j of saved.files)if(hash(bytes(j.file))!==j.after)reject('RUNTIME_CONFLICT');
 const p=payload(path.join(home,'.customizations/runtime')),launchers=await launcherModule(p),scope=launchers.homeOutputScope(home);
 launchers.withLauncherLock(home,saved.launchers,true,apply=>{
  for(const j of saved.files)if(hash(bytes(j.file))!==j.after)reject('RUNTIME_CONFLICT');
  launchers.checkTrelloOutputs([...saved.files.map(j=>j.file),journal],scope);apply();
  for(const j of [...saved.files].reverse()){if(hash(j.before===null?null:Buffer.from(j.before,'base64'))===j.after)continue;if(j.before===null)launchers.removeTrelloOutput(j.file,scope,j.after);else launchers.writeTrelloOutput(j.file,Buffer.from(j.before,'base64'),j.after,()=>{},scope);}
  launchers.removeTrelloOutput(journal,scope);
 });
 return {rolledBack:true};
}
module.exports={paths,hash,payload,validate,revision,probe,probeSource,install,rollback,installReason,installationError,INSTALL_EXECUTION,INSTALL_CLEANUP,INSTALL_TRANSPORT,INSTALL_HANDOFF};
