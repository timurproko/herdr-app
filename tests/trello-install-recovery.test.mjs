// Real isolated installer regression: DOS short TEMP and genuine ownership conflicts.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import cp from 'node:child_process';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';
import {protectFixtureDirectories,ownFixturePaths} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-recovery-'));
const previous=process.env.TRELLO_TEST_ROOT;
try{
 protectFixtureDirectories(root);
 const {output}=build(),runtime=path.join(root,'payload');fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),home=path.join(root,'first'),bin=path.join(root,'bin');
 if(process.platform==='win32'){
  // Use only our disposable root, not the person's real TEMP contents.
  const short=cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','(New-Object -ComObject Scripting.FileSystemObject).GetFolder($env:TRELLO_SHORT_DIR).ShortPath'],{env:{...process.env,TRELLO_SHORT_DIR:root},encoding:'utf8'}).trim();
  process.env.TRELLO_TEST_ROOT=short;
  if(short.toLowerCase()!==fs.realpathSync.native(root).toLowerCase())console.log('Reproducing DOS 8.3 compiler scratch path');
  else console.log('Volume has no DOS 8.3 alias; canonical compiler scratch path exercised');
 }
 assert.equal((await installer.install(home,p,{bin})).runtime,'ready','Fresh install compiles the owned shim even with short-name TEMP');
 process.env.TRELLO_TEST_ROOT=root;
 const snapshot=()=>Object.fromEntries(fs.readdirSync(bin).map(name=>[name,installer.hash(fs.readFileSync(path.join(bin,name)))]));
 const before=snapshot(),other=path.join(root,'other');
 // The other home's own record is absent: the bin is owned by first, never adopted.
 await assert.rejects(installer.install(other,p,{bin}),e=>e.code==='RUNTIME_CONFLICT'&&e.reason==='launcher'&&e.outcome==='refused');
 assert.deepEqual(snapshot(),before);assert.equal(fs.existsSync(path.join(other,'.customizations/trello-runtime-backups')),false);
 const otherBin=path.join(root,'relocated');
 await assert.rejects(installer.install(home,p,{bin:otherBin}),e=>e.code==='RUNTIME_CONFLICT'&&e.reason==='bin');
 assert.equal(fs.existsSync(otherBin),false);
 if(process.platform==='win32'){
  const link=path.join(root,'linked-temp');fs.symlinkSync(root,link,'junction');process.env.TRELLO_TEST_ROOT=link;
  try{await assert.rejects(installer.install(path.join(root,'linked-home'),p,{bin:path.join(root,'linked-bin')}),e=>e.code==='RUNTIME_CONFLICT'&&e.reason==='path');}
  finally{process.env.TRELLO_TEST_ROOT=root;fs.unlinkSync(link);}
  assert.equal(fs.existsSync(path.join(root,'linked-home/.customizations/runtime')),false,'Do not expand junctions as though they were short-name aliases');
 }
 const file=path.join(home,'.customizations/runtime/lib/trello/help.cjs'),owned=fs.readFileSync(file),journals=path.join(home,'.customizations/trello-runtime-backups'),journalNames=fs.readdirSync(journals);
 fs.appendFileSync(file,'\n// PERSONAL_SECRET_SENTINEL C:\\private\\path');
 await assert.rejects(installer.install(home,p,{bin}),e=>{
  assert.deepEqual(installer.installationError(e),{code:'RUNTIME_CONFLICT',reason:'runtime',outcome:'refused'});return true;
 });
 assert.deepEqual(fs.readdirSync(journals),journalNames);assert.deepEqual(snapshot(),before);fs.writeFileSync(file,owned);
 const record=path.join(home,'.customizations/trello-runtime.json');fs.unlinkSync(record);
 await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='runtime','Missing ownership never permits byte adoption');
 assert.deepEqual(snapshot(),before);
 fs.writeFileSync(record,'not JSON PRIVATE_SECRET_SENTINEL');
 // Re-creation under an elevated Windows token otherwise changes the owner
 // to Administrators and masks the malformed-metadata case with permissions.
 ownFixturePaths(root,record);
 await assert.rejects(installer.install(home,p,{bin}),e=>e.reason==='metadata');
 for(const code of ['PRIVATE_SECRET_SENTINEL','__proto__','constructor'])assert.equal(installer.installReason({code,reason:'PRIVATE_SECRET_SENTINEL'}),undefined);
 assert.equal(installer.installReason({code:'STORE_PERMISSIONS'}),'permissions');
 assert.equal(installer.installReason({code:'STORE_PERMISSION_CHECK'}),'permission-check');
 assert.equal(installer.installReason({code:'STORE_UNSAFE_PATH'}),'path');
 assert.deepEqual(installer.installationError(Error('PRIVATE_SECRET_SENTINEL')),{code:'CONFIG_UNKNOWN',outcome:'unknown'});
 console.log('PASS: short TEMP installation, other-home launcher/bin/runtime/metadata refusals, no adoption or journal writes, allowlisted diagnostics');
}finally{
 if(previous===undefined)delete process.env.TRELLO_TEST_ROOT;else process.env.TRELLO_TEST_ROOT=previous;
 fs.rmSync(root,{recursive:true,force:true});
}
