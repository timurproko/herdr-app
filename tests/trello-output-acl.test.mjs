// Current-token storage proof only; no elevated lifecycle or SSH/Core access.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';import {assertAcl,assertAcls,inspect,inspectMany,powershell,restoreDacl,tokenFacts,observeProtectedWrites,protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs'),{Store}=require('../src/plugins/trello/credentials.cjs');
if(process.platform!=='win32')console.log('SKIP: real Windows Trello output ACL regression');
else{
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-output-acl-')),home=path.join(root,'home'),bin=path.join(root,'bin'),runtime=path.join(root,'payload'),observation=observeProtectedWrites(root);
 try{
  const {output}=build();fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
  const p=installer.payload(runtime),store=new Store(home);store.write('credentials',{version:1,apiKey:'FAKE_OUTPUT_ACL_KEY',token:'FAKE_OUTPUT_ACL_TOKEN'});const privateBytes=fs.readFileSync(store.file('credentials'));
  const shared=[root,home,path.join(home,'.customizations')];protectFixtureDirectories(root,...shared);
  const sharedSddl=inspectMany(shared).map(facts=>facts.sddl);
  let lockChecked=false;await installer.install(home,p,{bin,beforeCommit(){if(!lockChecked){assertAcl(path.join(bin,'.herdr-trello.lock'));lockChecked=true;}}});assert.equal(lockChecked,true);
  const ownedRoot=path.join(home,'.customizations/runtime'),backup=path.join(home,'.customizations/trello-runtime-backups');
  function audit(){const files=[ownedRoot,backup,bin].flatMap(base=>[base,...fs.readdirSync(base,{recursive:true}).map(rel=>path.join(base,rel))]);files.push(...['trello-runtime.json','trello-launchers.json'].map(name=>path.join(home,'.customizations',name)));assertAcls(files);assert.deepEqual(fs.readFileSync(store.file('credentials')),privateBytes);assert.deepEqual(inspectMany(shared).map(facts=>facts.sddl),sharedSddl,'Shared ancestors must not be chmod/ACL repaired');}
  audit();
  const changed=structuredClone(p);changed.files['lib/trello/help.cjs']=Buffer.from(Buffer.from(changed.files['lib/trello/help.cjs'],'base64').toString()+'\n// disposable update\n').toString('base64');changed.revision=installer.revision(changed.files);
  // The packaged execution-host installer must migrate that host's own legacy
  // private store too, without reading/copying credentials from a desktop.
  for(const file of [store.dir,store.file('credentials')]){const type=fs.statSync(file).isDirectory()?'Directory':'File';powershell('$a=[Security.AccessControl.'+type+'Security]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.SetAccessRuleProtection($false,$true);[IO.'+type+']::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)',file);}
  await installer.install(home,changed,{bin});audit();assertAcls([store.dir,store.file('credentials')]);
  // Real rollback ACL auditing has its own entry and protected-write observer.
  const target=path.join(ownedRoot,'lib/trello/help.cjs'),sddl=inspect(target).sddl,before=fs.readFileSync(target),journals=fs.readdirSync(backup);
  try{powershell("$a=[Security.AccessControl.FileSecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Read','Allow'));[IO.File]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",target);assert.equal((await installer.install(home,p,{bin})).runtime,'ready');assertAcl(target);assert.deepEqual(fs.readFileSync(target),Buffer.from(p.files['lib/trello/help.cjs'],'base64'));assert.equal(fs.readdirSync(backup).length,journals.length+1);}finally{restoreDacl(target,sddl);}
  const currentJournals=fs.readdirSync(backup);
  const link=path.join(root,'hardlink');fs.linkSync(target,link);try{await assert.rejects(installer.install(home,p,{bin}),{code:'RUNTIME_CONFLICT'});assert.deepEqual(fs.readdirSync(backup),currentJournals);}finally{fs.unlinkSync(link);}
  assert.ok(observation.writes>0,'Actual empty transaction files must be observed before content writes');
  console.log('PASS: real protected runtime/help/launchers, records/backups and created directories survive install/update; private bytes and shared ACLs unchanged; broad legacy output migrates and hard-linked output refuses before publication');
  console.log('Token context: '+JSON.stringify({...tokenFacts(),twoTokenProof:false}));
 }finally{observation.restore();fs.rmSync(root,{recursive:true,force:true});}
}
