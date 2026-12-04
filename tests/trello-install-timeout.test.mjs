// Real protected writes: soft install expiry rolls back, then explicit retry succeeds.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {fork} from 'node:child_process';import {once} from 'node:events';
import {build} from '../tools/build.mjs';import {protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-timeout-'));let child;
try{
 protectFixtureDirectories(root);const {output}=build(),runtime=path.join(root,'payload');fs.mkdirSync(runtime);for(const d of ['lib','scripts'])fs.cpSync(path.join(output,d),path.join(runtime,d),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),home=path.join(root,'home'),bin=path.join(root,'bin'),first=path.join(home,'.customizations/runtime',installer.paths[0]);
 let expired=false;
 await assert.rejects(installer.install(home,p,{bin,beforeCommit(){if(fs.existsSync(first)){expired=true;throw Object.assign(Error('deadline'),{code:'RUNTIME_TIMEOUT'});}}}),e=>e.code==='RUNTIME_TIMEOUT'&&e.outcome==='refused');
 assert.equal(expired,true,'Expire after a real output was published, not before installation');
 assert.equal(fs.existsSync(first),false);assert.equal(fs.existsSync(path.join(home,'.customizations/trello-runtime-pending.json')),false);
 assert.equal(fs.existsSync(path.join(bin,'.herdr-trello.lock')),false);
 assert.deepEqual(fs.readdirSync(path.join(home,'.customizations/trello-runtime-backups')),[],'Complete cleanup retires only its own journal');
 const start=performance.now();assert.equal((await installer.install(home,p,{bin})).runtime,'ready');const retryMs=Math.round(performance.now()-start);
 assert.equal(installer.probe(path.join(home,'.customizations/runtime'),p.revision).runtime,'ready');
 const update=structuredClone(p);update.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(update.files['lib/trello/help.cjs'],'base64').toString()+'\n// fault-injected update').toString('base64');update.revision=installer.revision(update.files);
 const payload=path.join(root,'update.json'),program=path.join(root,'writer.cjs'),record=path.join(home,'.customizations/trello-runtime.json');fs.writeFileSync(payload,JSON.stringify(update));
 fs.writeFileSync(program,`const fs=require('node:fs'),i=require(${JSON.stringify(require.resolve('../src/services/private-actions/trello-install.cjs'))}),p=require(${JSON.stringify(payload)}),record=${JSON.stringify(record)},rename=fs.renameSync;let armed=false;fs.renameSync=function(from,to,...args){if(armed&&to===record)throw Object.assign(Error('fixture rollback IO'),{code:'EIO'});return rename.call(this,from,to,...args);};i.install(${JSON.stringify(home)},p,{bin:${JSON.stringify(bin)},beforeCommit(){if(fs.existsSync(record)&&JSON.parse(fs.readFileSync(record)).revision===p.revision){armed=true;throw Object.assign(Error('deadline'),{code:'RUNTIME_TIMEOUT'});}}}).then(()=>process.exit(1)).catch(e=>{process.send({code:e.code,outcome:e.outcome},()=>process.exit(0));});`);
 child=fork(program,[],{stdio:['ignore','ignore','pipe','ipc']});child.stderr.resume();let timer;const exited=once(child,'exit');const failure=await Promise.race([once(child,'message'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Rollback-failure checkpoint missed')),110000);})]).finally(()=>clearTimeout(timer));await exited;
 assert.deepEqual(failure[0],{code:'RUNTIME_TIMEOUT',outcome:'unknown'});assert.equal(fs.existsSync(path.join(bin,'.herdr-trello.lock')),true,'Failed cleanup must retain its exact owned lock');assert.equal(installer.probe(path.join(home,'.customizations/runtime'),update.revision).runtime,'missing');
 const retried=await installer.install(home,update,{bin});assert.equal(retried.runtime,'ready');assert.equal(retried.recovered,true);assert.equal(fs.existsSync(path.join(bin,'.herdr-trello.lock')),false);
 console.log('PASS: failed rollback retains owned recovery proof; later explicit Install recovers and completes the update');
 console.log('PASS: real mid-write timeout restores owned before-images, releases its lock/journal, and explicit fresh retry succeeds; retry ms='+retryMs);
}finally{if(child&&child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGKILL');await exited;}fs.rmSync(root,{recursive:true,force:true});}
