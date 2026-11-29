import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import cp from 'node:child_process';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{aclEnvironment}=require('../../src/plugins/trello/credentials.cjs');
export const powershell=(script,file,extra={})=>cp.execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from("$ErrorActionPreference='Stop';"+script,'utf16le').toString('base64')],{env:{...aclEnvironment(process.env,file),...extra},encoding:'utf8',timeout:10000,windowsHide:true,stdio:['ignore','pipe','pipe']});
// Explicit test setup only: never repair production output or shared ancestors.
export function protectFixtureDirectories(root,...directories){
 if(process.platform!=='win32')return;
 for(const dir of directories.length?directories:[root]){
  const relative=path.relative(root,dir);
  assert.ok(!relative.startsWith('..')&&!path.isAbsolute(relative),'Only disposable fixture descendants may be prepared');
  assert.ok(fs.lstatSync(dir).isDirectory());
  const {security}=require('../../src/plugins/trello/credentials.cjs');
  try{security(dir,false,true);}catch(error){if(error.code!=='STORE_PERMISSIONS')throw error;security(dir,true,true);}
 }
}
// Include parents of desired targets even when all optional target files are
// absent. Enumerating existing Trello files misses admin-owned shared parents.
export function existingFixturePaths(boundary,targets){
 const files=new Set([boundary]);
 for(const target of targets){const relative=path.relative(boundary,target);assert.ok(!relative.startsWith('..')&&!path.isAbsolute(relative));for(let file=target;;file=path.dirname(file)){if(fs.existsSync(file))files.add(file);if(file===boundary)break;}}
 return [...files];
}
// Fixture construction only. Elevated Windows runners default new objects to
// Administrators ownership. Set the intended current-user owner without changing
// the legacy DACL being tested; never use this to repair a production path.
export function ownFixturePaths(root,...files){
 if(process.platform!=='win32')return;
 for(const file of files){const relative=path.relative(root,file),s=fs.lstatSync(file);assert.ok(!relative.startsWith('..')&&!path.isAbsolute(relative));assert.ok(!s.isSymbolicLink()&&(s.isDirectory()||s.isFile()&&s.nlink===1));}
 if(!files.length)return;
 powershell("$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User;foreach($p in ($env:TRELLO_TEST_PATHS|ConvertFrom-Json)){if((Get-Acl -LiteralPath $p).GetOwner([Security.Principal.SecurityIdentifier]).Value -eq $sid.Value){continue};$dir=(Get-Item -Force -LiteralPath $p).PSIsContainer;$a=if($dir){[Security.AccessControl.DirectorySecurity]::new()}else{[Security.AccessControl.FileSecurity]::new()};$a.SetOwner($sid);if($dir){[IO.Directory]::SetAccessControl($p,$a)}else{[IO.File]::SetAccessControl($p,$a)}}",'',{TRELLO_TEST_PATHS:JSON.stringify(files)});
 for(const facts of inspectMany(files))assert.equal(facts.owner,facts.sid,'Fixture initialization must establish the actual current-user SID, not an Administrators owner');
}
export const tokenFacts=()=>JSON.parse(powershell("$i=[Security.Principal.WindowsIdentity]::GetCurrent();@{sid=$i.User.Value;elevated=([Security.Principal.WindowsPrincipal]$i).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator);profile=[Environment]::GetFolderPath('UserProfile')}|ConvertTo-Json -Compress",''));
const aclFacts="$i=[Security.Principal.WindowsIdentity]::GetCurrent();$a=Get-Acl -LiteralPath $p;@{sid=$i.User.Value;elevated=([Security.Principal.WindowsPrincipal]$i).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator);owner=$a.GetOwner([Security.Principal.SecurityIdentifier]).Value;protected=$a.AreAccessRulesProtected;sddl=$a.Sddl;rules=@($a.Access|ForEach-Object{@{sid=$_.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value;type=$_.AccessControlType.ToString();rights=[int]$_.FileSystemRights;inheritOnly=([int]$_.PropagationFlags -band 2) -ne 0}})}";
export const inspect=file=>JSON.parse(powershell('$p=$env:TRELLO_PRIVATE_PATH;'+aclFacts+'|ConvertTo-Json -Depth 4 -Compress',file));
export function inspectMany(files){
 if(!files.length)return [];
 const data=JSON.parse(powershell('$facts=@(($env:TRELLO_TEST_PATHS|ConvertFrom-Json)|ForEach-Object{$p=$_;'+aclFacts+'});ConvertTo-Json -InputObject $facts -Depth 4 -Compress','',{TRELLO_TEST_PATHS:JSON.stringify(files)}));
 assert.equal(data.length,files.length);return data;
}
function assertFacts(facts){assert.equal(facts.owner,facts.sid);assert.notEqual(facts.owner,'S-1-5-32-544');assert.equal(facts.protected,true);assert.ok(facts.rules.every(r=>r.type==='Allow'&&[facts.sid,'S-1-5-18','S-1-5-32-544'].includes(r.sid)));assert.ok(facts.rules.some(r=>r.sid===facts.sid&&!r.inheritOnly&&(r.rights&2032127)===2032127));return facts;}
export function assertAcl(file){return assertFacts(inspect(file));}
export function assertAcls(files){for(const facts of inspectMany(files))assertFacts(facts);}
// Spy only: every real ACL operation and filesystem write still runs.
export function observeProtectedWrites(root){
 const open=fs.openSync,write=fs.writeFileSync,close=fs.closeSync,files=new Map();let writes=0;
 fs.openSync=function(file,...args){const fd=open.call(this,file,...args),name=String(file);if(name.startsWith(root+path.sep)&&(name.includes('.trello-write-')||path.basename(name).startsWith('.write-')))files.set(fd,name);return fd;};
 fs.writeFileSync=function(fd,...args){if(files.has(fd)){const file=files.get(fd);assert.equal(fs.statSync(file).size,0,'Protect replacements before their first content write');assertAcl(file);writes++;}return write.call(this,fd,...args);};
 fs.closeSync=function(fd){try{return close.call(this,fd);}finally{files.delete(fd);}};
 return {get writes(){return writes;},restore(){fs.openSync=open;fs.writeFileSync=write;fs.closeSync=close;}};
}
// Test-only DACL restoration must not request SACL/audit privileges.
export function restoreDacl(file,sddl){const kind=fs.lstatSync(file).isDirectory()?'Directory':'File';return powershell(`$a=[Security.AccessControl.${kind}Security]::new();$a.SetSecurityDescriptorSddlForm($env:TRELLO_TEST_SDDL,[Security.AccessControl.AccessControlSections]::Access);[IO.${kind}]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)`,file,{TRELLO_TEST_SDDL:sddl});}
