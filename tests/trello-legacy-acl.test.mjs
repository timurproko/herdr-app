// Metadata-only automatic migration, real normal-token ACLs and fake records.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import credentials from '../src/plugins/trello/credentials.cjs';
import {assertAcls,inspectMany,powershell,restoreDacl,protectFixtureDirectories,ownFixturePaths,tokenFacts} from './support/trello-windows-acl.mjs';
if(process.platform!=='win32')console.log('SKIP: real Windows legacy private-store migration');
else{
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-legacy-acl-')),home=path.join(root,'home'),dir=path.join(home,'.customizations/trello');
 const binding={id:'fake-core',session:'named',principal:'a'.repeat(64),home:'b'.repeat(64)};
 const values={credentials:{version:1,apiKey:'FAKE_LEGACY_ACL_KEY',token:'FAKE_LEGACY_ACL_TOKEN'},policy:{version:1,boards:[],allowWrites:false},cooldown:{version:1,retryAt:0},display:{version:1,credentialTag:'a'.repeat(64),account:null,boards:[]},control:{version:1,controller:'c'.repeat(64),binding,enabled:true,access:'read-only',intent:'d'.repeat(64)},controller:{version:1,id:'c'.repeat(64),access:'read-only',intent:'d'.repeat(64),hosts:[],pending:[]}};
 try{
  fs.mkdirSync(path.dirname(dir),{recursive:true});protectFixtureDirectories(root,root,home,path.dirname(dir));fs.mkdirSync(dir);
  const files=Object.keys(values).map(name=>path.join(dir,name+'.json'));for(const [name,value]of Object.entries(values))fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(value));
  ownFixturePaths(root,dir,...files);
  const shared=[root,home,path.dirname(dir)],sharedBefore=inspectMany(shared).map(v=>v.sddl),bytes=files.map(file=>fs.readFileSync(file));
  assert.ok(inspectMany([dir,...files]).some(v=>!v.protected));
  const store=new credentials.Store(home);for(const [name,value]of Object.entries(values))assert.deepEqual(store.read(name),value);
  assertAcls([dir,...files]);assert.deepEqual(files.map(file=>fs.readFileSync(file)),bytes);assert.deepEqual(inspectMany(shared).map(v=>v.sddl),sharedBefore);
  // An eligible broad sibling must not be tightened before a denied sibling is
  // discovered. Neither ACL nor fake credential bytes may be accessed/changed.
  const targets=[dir,...files],strict=inspectMany(targets).map(v=>v.sddl);
  const set=(file,deny=false)=>{const kind=fs.statSync(file).isDirectory()?'Directory':'File';powershell('$a=[Security.AccessControl.'+kind+'Security]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new("S-1-1-0"),"'+(deny?'WriteData':'Read')+'","'+(deny?'Deny':'Allow')+'"));[IO.'+kind+']::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)',file);};
  set(dir);set(files[0]);set(files[1],true);const refused=inspectMany(targets).map(v=>v.sddl),read=fs.readFileSync;
  try{fs.readFileSync=(file,...args)=>{assert.ok(!files.includes(String(file)),'Refused migration must not read private contents');return read(file,...args);};assert.throws(()=>store.read('credentials'),{code:'STORE_PERMISSIONS'});}finally{fs.readFileSync=read;}
  assert.deepEqual(inspectMany(targets).map(v=>v.sddl),refused);assert.deepEqual(files.map(file=>fs.readFileSync(file)),bytes);
  for(let i=0;i<targets.length;i++)restoreDacl(targets[i],strict[i]);
  set(dir);for(const file of files)set(file);credentials.preparePrivateStore(home);assertAcls(targets);assert.deepEqual(files.map(file=>fs.readFileSync(file)),bytes);assert.deepEqual(inspectMany(shared).map(v=>v.sddl),sharedBefore);
  console.log('PASS: real inherited and broad ACLs on private directory/all six records migrate before reads; mixed denied sibling leaves every ACL/content untouched; shared chain is never repaired');
  console.log('Token context: '+JSON.stringify({...tokenFacts(),foreignOwnerProof:false}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
