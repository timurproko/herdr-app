// Real Windows ACLs on disposable private storage; no Core, SSH or provider.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';
import {powershell,inspect,assertAcl,restoreDacl} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),{Store,security,windowsSecurity}=require('../src/plugins/trello/credentials.cjs');
if(process.platform!=='win32')console.log('SKIP: real Windows private ACL regression');
else{
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-private-acl-'));
 const checked=[];
 const home=path.join(root,'home'),store=new Store(home,{security(file,create,directory,options){security(file,create,directory,options);if(create){if(!directory)assert.equal(fs.statSync(file).size,0,'Locks and replacement files are protected before any content');assertAcl(file);checked.push(path.basename(file));}}});
 const fake={version:1,apiKey:'FAKE_PRIVATE_ACL_KEY',token:'FAKE_PRIVATE_ACL_TOKEN'},binding={id:'fake-core',session:'named',principal:'a'.repeat(64),home:'b'.repeat(64)};
 try{
  const values={credentials:fake,policy:{version:1,boards:['a'.repeat(24)],allowWrites:false},cooldown:{version:1,retryAt:0},display:{version:1,credentialTag:'a'.repeat(64),account:null,boards:[]},control:{version:1,controller:'c'.repeat(64),binding,enabled:true,access:'read-only',intent:'d'.repeat(64)},controller:{version:1,id:'c'.repeat(64),access:'read-only',intent:'d'.repeat(64),hosts:[],pending:[]}};
  for(const [name,value]of Object.entries(values)){store.write(name,value);assert.deepEqual(store.read(name),value);assertAcl(store.file(name));}
  assertAcl(store.dir);assert.ok(checked.includes('trello'));assert.ok(checked.includes('config.lock'));assert.equal(checked.filter(name=>name.startsWith('.write-')).length,Object.keys(values).length);
  const replacement={...fake,token:'FAKE_PRIVATE_ACL_ROTATED'};store.write('credentials',replacement,fake);assert.deepEqual(store.read('credentials'),replacement);assertAcl(store.file('credentials'));
  const file=store.file('credentials'),original=inspect(file).sddl;
  const restore=()=>restoreDacl(file,original);
  const mutations=[
   "$a.SetAccessRuleProtection($false,$true)",
   "$a.SetAccessRuleProtection($true,$false);foreach($r in @($a.Access)){[void]$a.RemoveAccessRuleSpecific($r)};$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.WindowsIdentity]::GetCurrent().User,'Read','Allow'))",
   "$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Read','Allow'))",
   "$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'WriteData','Deny'))",
  ];
  for(const mutation of mutations){try{powershell("$a=[Security.AccessControl.FileSecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);"+mutation+";[IO.File]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",file);const before=inspect(file).sddl;assert.throws(()=>store.read('credentials'),{code:'STORE_PERMISSIONS'});assert.equal(inspect(file).sddl,before,'Refusal must not repair an existing ACL');}finally{restore();}}
  // FullControl that applies only to descendants is not effective access to this directory.
  const inheritOnly=path.join(root,'inherit-only');fs.mkdirSync(inheritOnly);security(inheritOnly,true,true);const directorySddl=inspect(inheritOnly).sddl;
  powershell("$a=[Security.AccessControl.DirectorySecurity]::new();$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;$a.SetOwner($sid);$a.SetAccessRuleProtection($true,$false);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,'Read','Allow'));$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','ContainerInherit,ObjectInherit','InheritOnly','Allow'));[IO.Directory]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",inheritOnly);
  try{const before=inspect(inheritOnly).sddl;assert.throws(()=>windowsSecurity(inheritOnly,false,true),{code:'STORE_PERMISSIONS'});assert.equal(inspect(inheritOnly).sddl,before);}finally{restoreDacl(inheritOnly,directorySddl);}
  const linked=path.join(root,'hardlink');fs.linkSync(file,linked);try{assert.throws(()=>store.read('credentials'),{code:'STORE_UNSAFE_PATH'});}finally{fs.unlinkSync(linked);}
  const linkedHome=path.join(root,'linked-home');fs.mkdirSync(path.join(linkedHome,'.customizations'),{recursive:true});fs.symlinkSync(store.dir,path.join(linkedHome,'.customizations/trello'),'junction');assert.throws(()=>new Store(linkedHome).read('credentials'),{code:'STORE_UNSAFE_PATH'});
  for(const status of [21,22])assert.throws(()=>windowsSecurity(file,false,false,{execute(){throw Object.assign(Error(fake.token),{status});}}),{code:status===21?'STORE_PERMISSIONS':'STORE_PERMISSION_CHECK'});
  for(const name of Object.keys(values))store.remove(name,store.read(name));
  console.log('PASS: real user-owned protected ACLs on all six private records, directory, empty locks/replacements and rotation; inherited, insufficient, broad, deny, inherit-only, linked and failed-tooling cases refuse without repair');
  console.log('Token context: '+JSON.stringify({sid:inspect(store.dir).sid,elevated:inspect(store.dir).elevated,twoTokenProof:false}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
