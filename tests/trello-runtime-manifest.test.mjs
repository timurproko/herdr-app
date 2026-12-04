// Full-install ownership coexistence and off-PATH installation, with real ACLs.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';
import {protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-runtime-manifest-'));
try{
 protectFixtureDirectories(root);
 const {output}=build(),runtime=path.join(root,'runtime');fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),changed=structuredClone(p);changed.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(changed.files['lib/trello/help.cjs'],'base64').toString()+'\n// fake update').toString('base64');changed.revision=installer.revision(changed.files);
 const fullHome=path.join(root,'full-home'),fullBin=path.join(root,'full-bin');await installer.install(fullHome,p,{bin:fullBin,envPath:fullBin});const owned=JSON.parse(fs.readFileSync(path.join(fullHome,'.customizations/trello-runtime.json')));const fullManifest=path.join(fullHome,'.customizations/manifest.json');fs.writeFileSync(fullManifest,JSON.stringify({version:2,id:'custom',files:{...owned.files,'unrelated-owned-file':'f'.repeat(64)}}));if(process.platform==='win32')require('../src/plugins/trello/credentials.cjs').security(fullManifest,true);fs.unlinkSync(path.join(fullHome,'.customizations/trello-runtime.json'));await installer.install(fullHome,changed,{bin:fullBin,envPath:fullBin});assert.equal(JSON.parse(fs.readFileSync(fullManifest)).files['unrelated-owned-file'],'f'.repeat(64));
 fs.writeFileSync(path.join(fullBin,'.herdr-trello.lock'),'other installer');await assert.rejects(installer.install(fullHome,changed,{bin:fullBin,envPath:fullBin}),{code:'RUNTIME_BUSY'});fs.unlinkSync(path.join(fullBin,'.herdr-trello.lock'));
 assert.equal((await installer.install(path.join(root,'offpath'),p,{bin:path.join(root,'offpath-bin'),envPath:''})).runtime,'ready','Off-PATH installation is paired with agent launch preparation');
 console.log('PASS: Trello-only update preserves unrelated full-manifest ownership, existing installer lock refuses, and off-PATH installation remains usable');
}finally{fs.rmSync(root,{recursive:true,force:true});}
