// Real Unix installed-update interruption (not a Windows metadata simulation).
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';import {fork} from 'node:child_process';import {once} from 'node:events';import {build} from '../tools/build.mjs';
if(process.platform==='win32')console.log('SKIP: actual POSIX installed-update interruption requires Unix; injected POSIX predicate has separate coverage');
else{
 const require=createRequire(import.meta.url),installerPath=require.resolve('../src/services/private-actions/trello-install.cjs'),installer=require(installerPath),root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-posix-update-'));let child;
 try{
  const {output}=build(),runtime=path.join(root,'payload'),home=path.join(root,'home'),bin=path.join(root,'bin');fs.mkdirSync(runtime);for(const d of ['lib','scripts'])fs.cpSync(path.join(output,d),path.join(runtime,d),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
  const p=installer.payload(runtime);await installer.install(home,p,{bin});const shell=path.join(bin,'herdr-trello');assert.equal(fs.statSync(shell).mode&0o777,0o755);
  const update=structuredClone(p);update.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(update.files['lib/trello/help.cjs'],'base64').toString()+'\n// isolated update').toString('base64');update.revision=installer.revision(update.files);
  const payload=path.join(root,'update.json'),record=path.join(home,'.customizations/trello-runtime.json'),program=path.join(root,'writer.cjs');fs.writeFileSync(payload,JSON.stringify(update));
  fs.writeFileSync(program,`const fs=require('node:fs'),i=require(${JSON.stringify(installerPath)}),p=require(${JSON.stringify(payload)});let sent=false;i.install(${JSON.stringify(home)},p,{bin:${JSON.stringify(bin)},beforeCommit(){if(!sent&&fs.existsSync(${JSON.stringify(record)})&&JSON.parse(fs.readFileSync(${JSON.stringify(record)})).revision===p.revision){sent=true;process.send({phase:'checkpoint'});Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,120000);}}}).catch(e=>{process.send({error:e.code});process.exit(1);});`);
  child=fork(program,[],{stdio:['ignore','ignore','pipe','ipc']});child.stderr.resume();let timer;const checkpoint=await Promise.race([once(child,'message'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('POSIX update checkpoint missed')),100000);})]).finally(()=>clearTimeout(timer));assert.equal(checkpoint[0].phase,'checkpoint',JSON.stringify(checkpoint));
  const exited=once(child,'exit');child.kill('SIGKILL');await exited;assert.equal(fs.statSync(shell).mode&0o777,0o755);
  const result=await installer.install(home,update,{bin});assert.equal(result.runtime,'ready');assert.equal(result.recovered,true);assert.equal(fs.statSync(shell).mode&0o777,0o755);
  assert.equal(installer.probe(path.join(home,'.customizations/runtime'),update.revision).runtime,'ready');assert.equal(fs.existsSync(path.join(bin,'.herdr-trello.lock')),false);
  console.log('PASS: real installed POSIX 0755 launcher survives killed update, explicit recovery/retry and final installation');
 }finally{if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}fs.rmSync(root,{recursive:true,force:true});}
}
