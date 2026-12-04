// Real protected writes: soft install expiry rolls back, then explicit retry succeeds.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';import {protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-timeout-'));
try{
 protectFixtureDirectories(root);const {output}=build(),runtime=path.join(root,'payload');fs.mkdirSync(runtime);for(const d of ['lib','scripts'])fs.cpSync(path.join(output,d),path.join(runtime,d),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),home=path.join(root,'home'),bin=path.join(root,'bin'),first=path.join(home,'.customizations/runtime',installer.paths[0]);
 let expired=false;
 await assert.rejects(installer.install(home,p,{bin,beforeCommit(){if(fs.existsSync(first)){expired=true;throw Object.assign(Error('deadline'),{code:'RUNTIME_TIMEOUT'});}}}),e=>e.code==='RUNTIME_TIMEOUT'&&e.outcome==='refused');
 assert.equal(expired,true,'Expire after a real output was published, not before installation');
 assert.equal(fs.existsSync(first),false);assert.equal(fs.existsSync(path.join(home,'.customizations/trello-runtime-pending.json')),false);
 assert.equal(fs.existsSync(path.join(bin,'.herdr-trello.lock')),false);
 assert.deepEqual(fs.readdirSync(path.join(home,'.customizations/trello-runtime-backups')),[],'Complete cleanup retires only its own journal');
 const start=performance.now();assert.equal((await installer.install(home,p,{bin})).runtime,'ready');
 assert.equal(installer.probe(path.join(home,'.customizations/runtime'),p.revision).runtime,'ready');
 console.log('PASS: real mid-write timeout restores owned before-images, releases its lock/journal, and explicit fresh retry succeeds; retry ms='+Math.round(performance.now()-start));
}finally{fs.rmSync(root,{recursive:true,force:true});}
