// Real ACLs, disposable public payload and fake private bytes; no App/Core/provider.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {deploy,trelloPayload,TRELLO_SKIPPED} from '../tools/deploy.mjs';
import {digest} from '../tools/files.mjs';
import {planLaunchers,applyLaunchers} from '../tools/trello-launchers.mjs';
import credentials from '../src/plugins/trello/credentials.cjs';
import {protectFixtureDirectories,powershell,inspect,restoreDacl,tokenFacts,assertAcl} from './support/trello-windows-acl.mjs';
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-update-skip-'));
const cli='.customizations/runtime/lib/trello/cli.cjs',mod='mods/custom-fixture/main.js';
function bundle(dir,version){
 fs.mkdirSync(path.join(dir,'layouts'),{recursive:true});fs.writeFileSync(path.join(dir,'layouts/Custom.json'),'{}');
 const files={};for(const [rel,text]of Object.entries({[cli]:`// Trello ${version}`, [mod]:`// app ${version}`,'layouts/Custom.json':'{}'})){files[rel]={text,hash:digest(Buffer.from(text))};}
 fs.writeFileSync(path.join(dir,'bundle.json'),JSON.stringify({version:2,id:'custom',files}));
}
const before=path.join(root,'v1'),after=path.join(root,'v2');bundle(before,1);bundle(after,2);
try{
 const cases=['launcher conflict','runtime conflict','busy lock','late refusal',...(process.platform==='win32'?['inherited','broad','deny','junction','hardlink','unsafe chain']:[])];
 for(const kind of cases){
  const home=path.join(root,kind,'home'),bin=path.join(root,kind,'bin');fs.mkdirSync(bin,{recursive:true});
  deploy(before,home,{repair:false});
  const privateDir=path.join(home,'.customizations/trello'),privateFile=path.join(privateDir,'credentials.json');fs.mkdirSync(privateDir);fs.writeFileSync(privateFile,'FAKE_SECRET_MUST_NOT_BE_READ');
  if(process.platform==='win32'){
   protectFixtureDirectories(root,path.join(root,kind),home,bin,path.join(home,'.customizations'));
   for(const base of [path.join(home,'.customizations/runtime'),privateDir]){
    for(const file of [base,...fs.readdirSync(base,{recursive:true}).map(rel=>path.join(base,rel))])credentials.security(file,true,fs.statSync(file).isDirectory());
   }
  }
  applyLaunchers(home,planLaunchers(home,bin));
  const target=kind==='unsafe chain'?path.join(home,'.customizations/runtime/lib'):privateFile;
  let originalSddl,refusedSddl,link;
  if(process.platform==='win32'){
   originalSddl=inspect(target).sddl;
   if(['inherited','broad','deny','unsafe chain'].includes(kind)){
    const mutation=kind==='inherited'?"$a.SetAccessRuleProtection($false,$true)":['deny','unsafe chain'].includes(kind)?"$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'WriteData','Deny'))":"$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Read','Allow'))";
    const type=fs.statSync(target).isDirectory()?'Directory':'File';
    powershell('$a=[Security.AccessControl.'+type+'Security]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);'+mutation+';[IO.'+type+']::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)',target);
   }
   if(kind==='junction'){
    fs.unlinkSync(privateFile);fs.rmdirSync(privateDir);const actual=path.join(root,kind,'refused-private');fs.mkdirSync(actual);fs.writeFileSync(path.join(actual,'credentials.json'),'FAKE_SECRET_MUST_NOT_BE_READ');fs.symlinkSync(actual,privateDir,'junction');
   }
   if(kind==='hardlink'){link=path.join(root,kind,'private-link');fs.linkSync(privateFile,link);}
   refusedSddl=inspect(target).sddl;
  }
  if(kind==='launcher conflict')fs.appendFileSync(path.join(bin,'herdr-trello'),'personal');
  if(kind==='runtime conflict')fs.appendFileSync(path.join(home,cli),'personal');
  if(kind==='busy lock')fs.writeFileSync(path.join(bin,'.herdr-trello.lock'),'another installer');
  const oldManifest=JSON.parse(fs.readFileSync(path.join(home,'.customizations/manifest.json'))),oldCli=fs.readFileSync(path.join(home,cli)),oldLauncher=fs.readFileSync(path.join(bin,'herdr-trello')),record=fs.readFileSync(path.join(home,'.customizations/trello-launchers.json'));
  const read=fs.readFileSync,rename=fs.renameSync;let result,attempts=0,modWrites=0;
  try{if(kind==='late refusal')fs.renameSync=(from,to)=>{if(String(to)===path.join(home,cli)){attempts++;throw Object.assign(Error('fixture late Trello refusal'),{code:'STORE_PERMISSIONS'});}if(String(to)===path.join(home,mod))modWrites++;return rename(from,to);};fs.readFileSync=(file,...args)=>{assert.notEqual(String(file),privateFile,'Deployment must not read even fake secrets');return read(file,...args);};result=deploy(after,home,{repair:false,trelloBin:bin});}finally{fs.readFileSync=read;fs.renameSync=rename;}
  if(kind==='late refusal'){assert.equal(attempts,1,'No optional write replay');assert.equal(modWrites,1,'No application install replay');}
  const migrated=['inherited','broad'].includes(kind);
  if(migrated){assert.equal(result.trelloCLI.installed,true,kind);assertAcl(privateDir);assertAcl(privateFile);assertAcl(path.join(home,cli));}
  else{assert.equal(result.trelloCLI.skipped,true,kind);assert.equal(result.trelloCLI.installed,false);assert.equal(result.trelloCLI.message,TRELLO_SKIPPED);}
  assert.equal(fs.readFileSync(path.join(home,mod),'utf8'),'// app 2',kind);
  if(migrated)assert.equal(fs.readFileSync(path.join(home,cli),'utf8'),'// Trello 2');else assert.deepEqual(fs.readFileSync(path.join(home,cli)),oldCli);assert.deepEqual(fs.readFileSync(path.join(bin,'herdr-trello')),oldLauncher);assert.deepEqual(fs.readFileSync(path.join(home,'.customizations/trello-launchers.json')),record);
  const manifest=JSON.parse(fs.readFileSync(path.join(home,'.customizations/manifest.json')));if(!migrated)for(const [rel,hash]of Object.entries(oldManifest.files).filter(([rel])=>trelloPayload(rel)))assert.equal(manifest.files[rel],hash);
  const journal=JSON.parse(fs.readFileSync(path.join(home,'.customizations/backups',result.backup,'rollback.json')));if(!migrated)assert.ok(!Object.keys(journal.files).some(trelloPayload));assert.ok(!journal.trelloLaunchers);
  assert.equal(fs.readFileSync(privateFile,'utf8'),'FAKE_SECRET_MUST_NOT_BE_READ');if(refusedSddl&&!migrated)assert.equal(inspect(target).sddl,refusedSddl,kind);
  if(kind==='busy lock')assert.equal(fs.readFileSync(path.join(bin,'.herdr-trello.lock'),'utf8'),'another installer');
  if(link)fs.unlinkSync(link);if(originalSddl&&kind!=='junction')restoreDacl(target,originalSddl);
  // Unrelated personal edits still fail rather than being hidden by Trello skip.
  fs.appendFileSync(path.join(home,mod),'personal');assert.throws(()=>deploy(before,home,{repair:false,trelloBin:bin}),/Personal file conflict/);
 }
 console.log('PASS: full update migrates user-owned legacy ACLs, survives unsafe Trello refusal, preserves refused bytes/ACLs/ownership and still refuses unrelated conflicts: '+cases.join(', '));
 if(process.platform==='win32')console.log('Token context: '+JSON.stringify({...tokenFacts(),foreignOwnerProof:false,reason:'Normal token cannot assign another account as owner; no privilege elevation requested.'}));
}finally{fs.rmSync(root,{recursive:true,force:true});}
