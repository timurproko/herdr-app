// Real normal-token directory-chain refusals; no Core, SSH or provider.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {build} from '../tools/build.mjs';import {digest} from '../tools/files.mjs';
import {homeOutputScope,writeTrelloOutput} from '../tools/trello-launchers.mjs';
import {inspect,powershell,restoreDacl,protectFixtureDirectories,tokenFacts,assertAcl} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs');
if(process.platform!=='win32')console.log('SKIP: real Windows Trello output directory-chain regression');
else{
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-output-chain-')),home=path.join(root,'home'),bin=path.join(root,'bin'),runtime=path.join(root,'payload');
 try{
  protectFixtureDirectories(root);
  const {output}=build();fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
  const payload=installer.payload(runtime);await installer.install(home,payload,{bin});
  const files=()=>Object.fromEntries([home,bin].flatMap(base=>fs.readdirSync(base,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>{const file=path.join(e.parentPath,e.name);return [file,digest(fs.readFileSync(file))];})));
  const target=path.join(home,'.customizations/runtime/lib/trello/help.cjs'),bytes=fs.readFileSync(target),scope=homeOutputScope(home);
  const broad="$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'FullControl','Allow'))";
  const inherited="$a.SetAccessRuleProtection($false,$true)";
  const cases=[
   ['.customizations/runtime/lib',broad],
   ['.customizations/runtime/lib/trello',inherited],
   ['.customizations/trello-runtime-backups',inherited],
   ['.customizations',broad],
   ['..',broad],
  ];
  for(const [relative,mutation]of cases){
   const dir=path.join(home,relative),original=inspect(dir).sddl,baseline=files(),migrates=relative.startsWith('.customizations/runtime')||relative.endsWith('trello-runtime-backups');
   try{
    powershell("$a=[Security.AccessControl.DirectorySecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);"+mutation+";[IO.Directory]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",dir);
    const unsafe=inspect(dir).sddl;
    if(migrates){assert.equal((await installer.install(home,payload,{bin})).runtime,'ready');assertAcl(dir);}
    else{
     await assert.rejects(installer.install(home,payload,{bin}),{code:'RUNTIME_CONFLICT'},relative);
     await assert.rejects(installer.rollback(home),{code:'STORE_PERMISSIONS'},relative);
     assert.throws(()=>writeTrelloOutput(target,bytes,digest(bytes),()=>{},scope),{code:'STORE_PERMISSIONS'},relative);
     assert.equal(inspect(dir).sddl,unsafe,'Refusal must not repair shared ancestor ACLs');
     assert.deepEqual(files(),baseline,'Refusal must precede journal/runtime/launcher publication');
    }
   }finally{restoreDacl(dir,original);}
  }
  const baseline=files();assert.throws(()=>writeTrelloOutput(target,bytes,digest(bytes)),/Missing Trello output scope/);
  assert.deepEqual(files(),baseline,'An unscoped writer must fail closed');
  // Only explicitly shared parents may retain safe inheritance, without repair.
  const shared=path.join(home,'.customizations'),original=inspect(shared).sddl;
  try{
   powershell("$a=[Security.AccessControl.DirectorySecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.SetAccessRuleProtection($false,$true);[IO.Directory]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",shared);
   assert.equal(inspect(shared).protected,false);const before=inspect(shared).sddl;
   assert.equal((await installer.install(home,payload,{bin})).runtime,'ready');assert.equal(inspect(shared).sddl,before);
  }finally{restoreDacl(shared,original);}
  console.log('PASS: owned broad/inherited runtime and backup directories migrate; unsafe shared ancestors refuse install/rollback without changing ACLs, files or journals; explicitly shared safe inheritance remains untouched');
  console.log('Token context: '+JSON.stringify({...tokenFacts(),twoTokenProof:false}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
