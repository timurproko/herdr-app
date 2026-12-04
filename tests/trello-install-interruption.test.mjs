// Kill only our disposable writer; recover only its protected journal/lock identity.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';import {fork} from 'node:child_process';import {once} from 'node:events';
import {build} from '../tools/build.mjs';import {protectFixtureDirectories,ownFixturePaths,inspect,powershell,restoreDacl} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-interrupt-'));
let child;
try{
 protectFixtureDirectories(root);const {output}=build(),runtime=path.join(root,'payload');fs.mkdirSync(runtime);for(const d of ['lib','scripts'])fs.cpSync(path.join(output,d),path.join(runtime,d),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),home=path.join(root,'home'),bin=path.join(root,'bin'),first=path.join(home,'.customizations/trello-runtime.json');
 const privateFile=path.join(home,'.customizations/trello/credentials.json');fs.mkdirSync(path.dirname(privateFile),{recursive:true});fs.writeFileSync(privateFile,'PRIVATE_SENTINEL_NEVER_RECOVER');protectFixtureDirectories(root,home,path.join(home,'.customizations'));ownFixturePaths(root,path.dirname(privateFile),privateFile);
 const payloadFile=path.join(root,'payload.json'),program=path.join(root,'writer.cjs');fs.writeFileSync(payloadFile,JSON.stringify(p));
 fs.writeFileSync(program,`const fs=require('node:fs'),i=require(${JSON.stringify(require.resolve('../src/services/private-actions/trello-install.cjs'))});let sent=false;i.install(${JSON.stringify(home)},require(${JSON.stringify(payloadFile)}),{bin:${JSON.stringify(bin)},beforeCommit(){if(!sent&&fs.existsSync(${JSON.stringify(first)})){sent=true;process.send({phase:'written'});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,120000);}}}).then(()=>process.exit(0)).catch(e=>{process.send({error:e.code});process.exit(1);});`);
 child=fork(program,[],{stdio:['ignore','ignore','pipe','ipc']});let timer;
 const checkpoint=await Promise.race([once(child,'message'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Disposable writer never reached its checkpoint')),100000);})]).finally(()=>clearTimeout(timer));assert.equal(checkpoint[0].phase,'written',JSON.stringify(checkpoint));
 const pending=path.join(home,'.customizations/trello-runtime-pending.json'),lock=path.join(bin,'.herdr-trello.lock'),pendingRaw=fs.readFileSync(pending),tx=JSON.parse(pendingRaw),journal=path.join(home,'.customizations/trello-runtime-backups',tx.backup),journalRaw=fs.readFileSync(journal),firstRaw=fs.readFileSync(first);
 assert.equal(tx.pid,child.pid);assert.equal(installer.probe(path.join(home,'.customizations/runtime'),p.revision).runtime,'missing','Interrupted output retains Install, never a false Ready');
 await assert.rejects(installer.install(home,p,{bin}),e=>e.code==='RUNTIME_BUSY','A live writer is never unlocked');assert.deepEqual(fs.readFileSync(pending),pendingRaw);
 const exited=once(child,'exit');child.kill('SIGKILL');await exited;
 if(process.platform==='win32'){
  const original=inspect(pending).sddl;
  try{powershell("$a=[Security.AccessControl.FileSecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Write','Allow'));[IO.File]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",pending);const unsafe=inspect(pending).sddl;await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='permissions');assert.equal(inspect(pending).sddl,unsafe,'Unsafe recovery authority is not tightened/adopted');}
  finally{restoreDacl(pending,original);}
 }
 fs.appendFileSync(first,'\nPERSONAL_EDIT_SENTINEL');
 await assert.rejects(installer.install(home,p,{bin}),e=>e.code==='RUNTIME_CONFLICT'&&e.reason==='runtime');assert.ok(fs.readFileSync(first,'utf8').includes('PERSONAL_EDIT_SENTINEL'));assert.ok(fs.existsSync(lock));fs.writeFileSync(first,firstRaw);
 fs.appendFileSync(journal,' ');await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='metadata');fs.writeFileSync(journal,journalRaw);
 const forged=JSON.parse(journalRaw);forged.files[0].file=privateFile;const forgedRaw=Buffer.from(JSON.stringify(forged));fs.writeFileSync(journal,forgedRaw);fs.writeFileSync(pending,JSON.stringify({...tx,digest:installer.hash(forgedRaw)}));
 await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='metadata','Even a matching journal digest cannot authorize private targets');assert.equal(fs.readFileSync(privateFile,'utf8'),'PRIVATE_SENTINEL_NEVER_RECOVER');fs.writeFileSync(journal,journalRaw);fs.writeFileSync(pending,pendingRaw);
 const personalLauncher=path.join(bin,'herdr-trello');fs.writeFileSync(personalLauncher,'PERSONAL_LAUNCHER_EDIT',{mode:0o600});if(process.platform==='win32')require('../src/plugins/trello/credentials.cjs').security(personalLauncher,true);
 await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='launcher');assert.equal(fs.readFileSync(personalLauncher,'utf8'),'PERSONAL_LAUNCHER_EDIT');assert.ok(fs.existsSync(lock),'A later launcher edit refuses before deleting the original lock');fs.unlinkSync(personalLauncher);
 const originalLock=path.join(bin,'original-lock');fs.renameSync(lock,originalLock);fs.writeFileSync(lock,'',{mode:0o600});if(process.platform==='win32')require('../src/plugins/trello/credentials.cjs').security(lock,true);
 await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='recovery','Another empty lock has a different identity and cannot be deleted');assert.ok(fs.existsSync(lock));assert.ok(fs.existsSync(originalLock));fs.unlinkSync(lock);fs.renameSync(originalLock,lock);
 const result=await installer.install(home,p,{bin});assert.equal(result.runtime,'ready');assert.equal(result.recovered,true);
 assert.equal(fs.readFileSync(privateFile,'utf8'),'PRIVATE_SENTINEL_NEVER_RECOVER');
 assert.equal(fs.existsSync(pending),false);assert.equal(fs.existsSync(lock),false);assert.equal(fs.existsSync(journal),false);
 assert.equal(installer.probe(path.join(home,'.customizations/runtime'),p.revision).runtime,'ready');
 console.log('PASS: live writer/later edit/modified journal/foreign lock refuse; a killed owned writer recovers under hash/ACL/lock guards and explicit Install succeeds');
}finally{
 if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}
 fs.rmSync(root,{recursive:true,force:true});
}
