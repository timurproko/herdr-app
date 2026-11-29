// Real rollback ACLs; setup performs real install/update without duplicating
// their per-empty-write audits from trello-output-acl.test.mjs.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';import {digest} from '../tools/files.mjs';
import {assertAcls,inspectMany,tokenFacts,observeProtectedWrites,protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs'),{Store}=require('../src/plugins/trello/credentials.cjs');
if(process.platform!=='win32')console.log('SKIP: real Windows Trello rollback output ACL regression');
else{
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-rollback-acl-')),home=path.join(root,'home'),bin=path.join(root,'bin'),runtime=path.join(root,'payload');let observation;
 try{
  const {output}=build();fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
  const p=installer.payload(runtime),store=new Store(home);store.write('credentials',{version:1,apiKey:'FAKE_OUTPUT_ACL_KEY',token:'FAKE_OUTPUT_ACL_TOKEN'});const privateBytes=fs.readFileSync(store.file('credentials'));
  const shared=[root,home,path.join(home,'.customizations')];protectFixtureDirectories(root,...shared);const sharedSddl=inspectMany(shared).map(facts=>facts.sddl);
  await installer.install(home,p,{bin});
  const files=()=>Object.fromEntries([home,bin].flatMap(base=>fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>{const file=path.join(e.parentPath,e.name);return [file,digest(fs.readFileSync(file))];}))),baseline=files();
  const changed=structuredClone(p);changed.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(changed.files['lib/trello/help.cjs'],'base64').toString()+'\n// disposable update\n').toString('base64');changed.revision=installer.revision(changed.files);
  await installer.install(home,changed,{bin});assert.notDeepEqual(files(),baseline);
  // Observe every real rollback replacement while empty, before content writes.
  observation=observeProtectedWrites(root);await installer.rollback(home);
  const ownedRoot=path.join(home,'.customizations/runtime'),backup=path.join(home,'.customizations/trello-runtime-backups');
  const outputFiles=[ownedRoot,backup,bin].flatMap(base=>[base,...fs.readdirSync(base,{recursive:true}).map(rel=>path.join(base,rel))]);outputFiles.push(...['trello-runtime.json','trello-launchers.json'].map(name=>path.join(home,'.customizations',name)));
  assertAcls(outputFiles);assert.deepEqual(fs.readFileSync(store.file('credentials')),privateBytes);assert.deepEqual(inspectMany(shared).map(facts=>facts.sddl),sharedSddl,'Shared ancestors must not be chmod/ACL repaired');
  assert.deepEqual(files(),baseline,'Rollback restores exact prior runtime/help, launcher, ownership and journal bytes');
  assert.ok(observation.writes>0,'Actual empty rollback replacements must be observed before content writes');
  console.log('PASS: real rollback restores prior runtime/help/launchers, records/backups and protected directories through protected empty replacements; private bytes and shared ACLs unchanged');
  console.log('Token context: '+JSON.stringify({...tokenFacts(),twoTokenProof:false}));
 }finally{observation?.restore();fs.rmSync(root,{recursive:true,force:true});}
}
