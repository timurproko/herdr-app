// Real installer transitions, isolated from injected SSH transport timing.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';
import {protectFixtureDirectories,ownFixturePaths} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-runtime-install-'));
const remote=path.join(root,'remote'),runtime=path.join(root,'runtime'),bin=path.join(root,'bin');
try{
 const {output}=build();fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime);
 fs.mkdirSync(path.join(remote,'.customizations/trello'),{recursive:true});const privateFile=path.join(remote,'.customizations/trello/credentials.json');fs.writeFileSync(privateFile,'private sentinel never read by installer');fs.mkdirSync(bin);
 protectFixtureDirectories(root,root,remote,path.join(remote,'.customizations'),bin);
 ownFixturePaths(root,path.dirname(privateFile),privateFile);
 const unknownJournal=path.join(remote,'.customizations/trello-runtime-backup.json');fs.writeFileSync(unknownJournal,'personal journal, do not replace');
 const read=fs.readFileSync;try{fs.readFileSync=(file,...args)=>{assert.notEqual(String(file),privateFile);return read(file,...args);};await installer.install(remote,p,{bin,envPath:bin});}finally{fs.readFileSync=read;}
 assert.equal(fs.readFileSync(privateFile,'utf8'),'private sentinel never read by installer');assert.equal(fs.readFileSync(unknownJournal,'utf8'),'personal journal, do not replace');
 const expected=Object.fromEntries(Object.entries(p.files).map(([n,v])=>[n,installer.hash(Buffer.from(v,'base64'))]));assert.equal(installer.probe(path.join(remote,'.customizations/runtime'),expected).runtime,'ready');
 // A no-op still verifies ownership/ACLs, but must not republish unchanged
 // payload or launchers through dozens of redundant ACL subprocesses.
 const rename=fs.renameSync;let unchangedWrites=0;
 try{fs.renameSync=(from,to)=>{if(String(to).startsWith(path.join(remote,'.customizations/runtime')+path.sep)||String(to).startsWith(bin+path.sep)||String(to)===path.join(remote,'.customizations/trello-launchers.json'))unchangedWrites++;return rename(from,to);};await installer.install(remote,p,{bin,envPath:bin});}finally{fs.renameSync=rename;}
 assert.equal(unchangedWrites,0,'Verified unchanged payload and launchers are not rewritten');
 const changed=structuredClone(p);changed.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(changed.files['lib/trello/help.cjs'],'base64').toString()+'\n// fake update').toString('base64');changed.revision=installer.revision(changed.files);
 await installer.install(remote,changed,{bin,envPath:bin});await installer.rollback(remote);assert.equal(installer.probe(path.join(remote,'.customizations/runtime'),expected).runtime,'ready');
 fs.appendFileSync(path.join(remote,'.customizations/runtime/lib/trello/help.cjs'),'\n// personal');await assert.rejects(installer.install(remote,p,{bin,envPath:bin}),{code:'RUNTIME_CONFLICT'});fs.writeFileSync(path.join(remote,'.customizations/runtime/lib/trello/help.cjs'),Buffer.from(p.files['lib/trello/help.cjs'],'base64'));
 const failedHome=path.join(root,'failed');await assert.rejects(installer.install(failedHome,p,{bin:path.join(root,'failed-bin'),envPath:path.join(root,'failed-bin'),beforeCommit(){throw Error('fake failure');}}));assert.ok(!fs.existsSync(path.join(failedHome,'.customizations/runtime/lib/trello/cli.cjs')));
 console.log('PASS: real Trello-only install/update/rollback, private sentinel and unrelated journal preservation, personal-edit conflict and pre-commit failure');
}finally{fs.rmSync(root,{recursive:true,force:true});}
