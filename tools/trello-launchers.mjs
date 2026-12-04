// Exact-name user-bin ownership only; never a generic outside-home installer.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import credentials from '../src/plugins/trello/credentials.cjs';
import {digest, contained} from './files.mjs';
// Explicit trust boundaries: only the home/bookkeeping parents and shared bin
// may retain inheritance. Every owned directory beneath them is strict.
function sharedOutputScope(anchor,extra=[]){
  anchor=path.resolve(anchor);
  const user=path.resolve(os.homedir()),relative=path.relative(user,anchor);
  // Include shared ancestors to the user profile, or the explicit external
  // output parent's boundary. Never walk unrelated system/volume ancestors.
  const profileBoundary=!relative.startsWith('..')&&!path.isAbsolute(relative),root=profileBoundary?user:path.dirname(anchor),sharedParents=[...extra];
  for(let dir=anchor;;dir=path.dirname(dir)){sharedParents.push(dir);if(path.relative(root,dir)==='')break;}
  return {root,sharedParents,profileBoundary};
}
export const homeOutputScope=home=>sharedOutputScope(home,[path.resolve(home,'.customizations')]);
const binOutputScope=bin=>sharedOutputScope(bin);
function directoryChecks(dir,scope,checks){
  if(!scope?.root||!Array.isArray(scope.sharedParents))throw Error('Missing Trello output scope.');
  const root=path.resolve(scope.root),relative=path.relative(root,path.resolve(dir));
  if(relative.startsWith('..')||path.isAbsolute(relative))throw Error('Output is outside its Trello scope.');
  credentials.safePath(dir);
  for(let p=path.resolve(dir);;p=path.dirname(p)){
    // The OS-managed profile itself may be SYSTEM-owned. It is the trust
    // boundary, not customization output; all descendants still get checked.
    if(scope.profileBoundary&&path.relative(root,p)==='')break;
    if(fs.existsSync(p)){
      if(!fs.lstatSync(p).isDirectory())throw Error('Unsafe Trello output directory.');
      checks.set(p,{file:p,allowInherited:scope.sharedParents.some(shared=>path.relative(shared,p)==='')});
    }
    if(path.relative(root,p)==='')break;
  }
  // On first install, verify the existing parent before creating a missing root.
  // It is outside owned output and is never repaired or recursively secured.
  if(!fs.existsSync(root)){
    let parent=path.dirname(root);while(!fs.existsSync(parent))parent=path.dirname(parent);
    if(!fs.lstatSync(parent).isDirectory())throw Error('Unsafe Trello output parent.');
    checks.set(parent,{file:parent,allowInherited:true});
  }
}
export function trelloOutputChecks(files,scope,directories=[]){
  const checks=new Map();
  for(const dir of directories)directoryChecks(dir,scope,checks);
  for(const file of files){
    directoryChecks(path.dirname(file),scope,checks);credentials.safePath(file);
    if(fs.existsSync(file)){
      const stat=fs.lstatSync(file);if(!stat.isFile()||stat.nlink!==1)throw Error('Unsafe Trello output path.');
      checks.set(path.resolve(file),{file:path.resolve(file),allowInherited:false});
    }
  }
  return [...checks.values()];
}
export function verifyTrelloOutputs(files,scope,directories=[],executable=null){
  const checks=trelloOutputChecks(files,scope,directories);
  if(process.platform==='win32'&&checks.length)credentials.windowsSecurity(checks[0].file,false,false,{checks});
  else for(const check of checks){const s=fs.lstatSync(check.file);if(s.uid!==process.getuid()||(s.mode&(check.allowInherited||s.isFile()&&check.file===executable?0o022:0o077))!==0)throw Object.assign(Error('Unsafe Trello recovery permissions.'),{code:'STORE_PERMISSIONS'});}
}
export function checkTrelloOutputs(files,scope,directories=[]){
  const checks=trelloOutputChecks(files,scope,directories);
  if(process.platform==='win32'&&checks.length)credentials.windowsSecurity(checks[0].file,false,false,{checks,migrate:true});
}
export function checkTrelloOutput(file,directory=false,scope){checkTrelloOutputs(directory?[]:[file],scope,directory?[file]:[]);}
function createDirectories(dir){
  if(fs.existsSync(dir))return;
  createDirectories(path.dirname(dir));fs.mkdirSync(dir,{mode:0o700});
  if(process.platform==='win32')credentials.security(dir,true,true);
}
export function trelloDirectory(dir,scope){checkTrelloOutput(dir,true,scope);createDirectories(dir);}
export function writeTrelloOutput(file,bytes,expected=digest(null),beforeCommit=()=>{},scope){
  checkTrelloOutput(file,false,scope);createDirectories(path.dirname(file));
  if(digest(bytesAt(file))!==expected)throw Error('Concurrent Trello output edit.');
  const temp=file+'.trello-write-'+randomBytes(12).toString('hex');let fd;
  try{
    fd=fs.openSync(temp,'wx',0o600);
    if(process.platform==='win32')credentials.security(temp,true);
    fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
    beforeCommit();checkTrelloOutput(file,false,scope);
    if(digest(bytesAt(file))!==expected)throw Error('Concurrent Trello output edit.');
    fs.renameSync(temp,file);
    if(process.platform==='win32')credentials.security(file);
  }finally{if(fd!==undefined)fs.closeSync(fd);if(fs.existsSync(temp))fs.unlinkSync(temp);}
}
export function removeTrelloOutput(file,scope,expected){
  checkTrelloOutput(file,false,scope);
  // Permission checks can yield to another writer. Recheck the caller's owned
  // content snapshot after those checks, immediately before removing the path.
  if(expected!==undefined&&digest(bytesAt(file))!==expected)throw Error('Concurrent Trello output edit.');
  if(!fs.existsSync(file))return false;
  fs.unlinkSync(file);return true;
}
const legacyNames = ['herdr-trello', 'herdr-trello.cmd', 'herdr-trello.ps1'];
export const launcherNames = [...legacyNames, 'herdr-trello.exe'];
export const defaultTrelloBin = () => process.env.HERDR_TRELLO_BIN || path.join(os.homedir(), '.local/bin');
const recordPath = home => contained(home, '.customizations/trello-launchers.json');
const bytesAt = file => { try { return fs.readFileSync(file); } catch(e) { if(e.code==='ENOENT')return null;throw e; } };
function safe(file) {
  for(let p=path.resolve(file);;p=path.dirname(p)) {
    try { if(fs.lstatSync(p).isSymbolicLink())throw Object.assign(Error('Linked Trello launcher path refused.'),{reason:'path'}); } catch(e) { if(e.code!=='ENOENT')throw e; }
    if(path.dirname(p)===p)break;
  }
  return path.resolve(file);
}
function record(home) {
  const file=safe(recordPath(home)),raw=bytesAt(file); if(raw===null)return null;
  const r=JSON.parse(raw);
  if(!r||![1,2,3].includes(r.version)||r.home!==path.resolve(home)||typeof r.bin!=='string'||path.resolve(r.bin)!==r.bin||!r.files||
    Object.keys(r.files).sort().join()!==[...(r.version===3?launcherNames:legacyNames)].sort().join()||Object.entries(r.files).some(([name,h])=>!(r.version>=2&&name==='herdr-trello.ps1'&&h===null)&&!(r.version===3&&name==='herdr-trello.exe'&&h===null)&&!/^[a-f0-9]{64}$/.test(h))||r.version>=2&&r.files['herdr-trello.ps1']!==null||r.version===3&&!/^[a-f0-9]{64}$/.test(r.recipe??''))throw Object.assign(Error('Invalid Trello launcher ownership.'),{reason:'metadata'});
  return {...r,files:{'herdr-trello.exe':null,...r.files}};
}
// In-box .NET Framework builds this tiny owned console launcher at installation.
// It calls Node directly, never cmd.exe/PowerShell, and requires no script-policy
// exception, downloaded compiler, committed binary or native Herdr modification.
function nativeSource(js) {
  const encoded=Buffer.from(js).toString('base64'),node=Buffer.from(process.execPath).toString('base64');
  return String.raw`using System;
using System.Text;
using System.Diagnostics;
internal static class TrelloLauncher {
  static string Q(string value) {
    var b = new StringBuilder("\""); int slashes = 0;
    foreach (char c in value) {
      if (c == '\\') { slashes++; continue; }
      if (c == '"') b.Append('\\', slashes * 2 + 1).Append('"');
      else b.Append('\\', slashes).Append(c);
      slashes = 0;
    }
    return b.Append('\\', slashes * 2).Append('"').ToString();
  }
  static int Main(string[] args) {
    try {
      string script = Encoding.UTF8.GetString(Convert.FromBase64String("${encoded}"));
      string node = Encoding.UTF8.GetString(Convert.FromBase64String("${node}"));
      var command = new StringBuilder(Q("-e") + " " + Q(script) + " --");
      foreach (string arg in args) command.Append(' ').Append(Q(arg));
      var start = new ProcessStartInfo(node, command.ToString());
      start.UseShellExecute = false;
      using (var child = Process.Start(start)) { child.WaitForExit(); return child.ExitCode; }
    } catch { Console.Error.WriteLine("Trello launcher could not start Node. Check installation."); return 3; }
  }
}
`;
}
function compileNative(source) {
  const system=process.env.SystemRoot||'C:\\Windows';
  const compiler=['Framework64','Framework'].map(dir=>path.join(system,'Microsoft.NET',dir,'v4.0.30319/csc.exe')).find(file=>fs.existsSync(file));
  if(!compiler)throw Object.assign(Error('The Windows Trello launcher requires the in-box .NET Framework compiler.'),{reason:'compiler'});
  // Windows TEMP commonly contains a DOS 8.3 profile alias. Expand only this
  // existing scratch parent, after rejecting links in its original path chain.
  // Output ownership/path checks still run against the canonical new directory.
  const parent=safe(path.resolve(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir()));
  const root=fs.mkdtempSync(path.join(process.platform==='win32'?fs.realpathSync.native(parent):parent,'trello-native-'));
  try {
    const input=path.join(root,'launcher.cs'),output=path.join(root,'herdr-trello.exe');
    if(process.platform==='win32')credentials.security(root,true,true);
    writeTrelloOutput(input,Buffer.from(source),digest(null),()=>{},{root,sharedParents:[]});
    try { execFileSync(compiler,['/nologo','/target:exe','/optimize+','/out:'+output,input],{timeout:20000,windowsHide:true,stdio:'pipe',env:{...process.env,TEMP:root,TMP:root}}); }
    catch { throw Object.assign(Error('Could not build the Windows Trello launcher with the in-box .NET Framework compiler.'),{reason:'compiler'}); }
    credentials.security(output,true);
    return fs.readFileSync(output);
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
}
function content(home) {
  const entry=path.join(path.resolve(home),'.customizations/runtime/lib/trello/cli.cjs');
  const quote=s=>"'"+s.replaceAll("'","'\\''")+"'";
  const encoded=Buffer.from(JSON.stringify({entry,home:path.resolve(home)})).toString('base64');
  const js=`const c=JSON.parse(Buffer.from('${encoded}','base64'));require(c.entry).execute(['--home',c.home,...process.argv.slice(1)]).then(o=>{process.stdout.write(o.help||JSON.stringify(o.result)+'\\n');process.exitCode=o.exit;}).catch(()=>{process.stdout.write(JSON.stringify({version:1,ok:false})+'\\n');process.exitCode=3;});`;
  // ASCII launchers avoid the Windows console code page for installed Unicode paths.
  return {
    'herdr-trello':`#!/bin/sh\nexec node ${quote(entry)} --home ${quote(path.resolve(home))} "$@"\n`,
    'herdr-trello.cmd':`@echo off\r\nnode -e "${js}" -- %*\r\nexit /b %errorlevel%\r\n`,
    // Retire only the owned policy-sensitive script. Windows resolves the native
    // console shim ahead of CMD, preserving percent strings without cmd.exe.
    'herdr-trello.ps1':null,
    'herdr-trello.exe':null,
    nativeSource:nativeSource(js),
  };
}
export function planLaunchers(home,bin=defaultTrelloBin(),envPath=process.env.PATH||'') {
  bin=safe(bin);home=path.resolve(home);safe(home);
  preflightLaunchers(home,bin);
  const old=record(home);if(old&&old.bin!==bin)throw Object.assign(Error('Trello launcher bin changed; remove the owned launchers before relocating.'),{reason:'bin'});
  const texts=content(home),recipe=digest(texts.nativeSource),jobs=[];
  const current=Object.fromEntries(launcherNames.map(name=>{const before=bytesAt(safe(path.join(bin,name)));if(old?digest(before)!==old.files[name]:before!==null)throw Object.assign(Error(`Personal or other-home Trello launcher conflict: ${name}`),{reason:'launcher'});return [name,before];}));
  if(process.platform==='win32')texts['herdr-trello.exe']=old?.recipe===recipe&&current['herdr-trello.exe']?current['herdr-trello.exe']:compileNative(texts.nativeSource);
  for(const name of launcherNames) {
    const file=path.join(bin,name),before=current[name],after=texts[name]===null?null:Buffer.from(texts[name]);
    jobs.push({name,file,before:before?.toString('base64')??null,after:after?.toString('base64')??null});
  }
  const file=recordPath(home),before=bytesAt(file),next={version:3,home,bin,recipe,files:Object.fromEntries(jobs.map(j=>[j.name,j.after===null?null:digest(Buffer.from(j.after,'base64'))]))};
  jobs.push({file,before:before?.toString('base64')??null,after:Buffer.from(JSON.stringify(next)+'\n').toString('base64')});
  return {version:3,home,bin,jobs,changed:jobs.some(j=>j.before!==j.after)};
}
function validPlan(home,p) {
  if(![1,2,3].includes(p?.version)||p.home!==path.resolve(home)||typeof p.bin!=='string'||!Array.isArray(p.jobs)||p.jobs.length!==(p.version===3?5:4))throw Error('Invalid Trello launcher journal.');
  const targets=[...(p.version===3?launcherNames:legacyNames).map(n=>path.join(p.bin,n)),recordPath(home)];
  if(p.jobs.some((j,i)=>j.file!==targets[i]||j.before!==null&&typeof j.before!=='string'||j.after!==null&&typeof j.after!=='string'))throw Error('Invalid Trello launcher targets.');
  return p;
}
export function checkLaunchers(home,plan,restore=false) {
  validPlan(home,plan);
  for(const j of plan.jobs) {
    safe(j.file);const current=bytesAt(j.file)?.toString('base64')??null;
    if(restore?![j.after,j.before].includes(current):current!==j.before)throw Error('Trello launcher changed after deployment.');
  }
  prepareTrello(home,plan.bin);
}
// Hold the user-bin lock around the caller's whole synchronous transaction, not
// just launcher writes. Full deployment must acquire it before any payload IO.
export function prepareTrello(home,bin,files=[],directories=[],{migrate=true}={}) {
  // One metadata-only preflight across all targets, before any safe repair.
  const checks=[...trelloOutputChecks(launcherNames.map(name=>path.join(bin,name)),binOutputScope(bin),[bin]),
    ...trelloOutputChecks([recordPath(home),...files],homeOutputScope(home),directories),
    ...credentials.privateChecks(home)];
  if(process.platform==='win32'&&checks.length)credentials.windowsSecurity(checks[0].file,false,false,{checks:[...new Map(checks.map(c=>[c.file,c])).values()],migrate:true,allowLegacy:!migrate});
}
export function preflightLaunchers(home,bin) {prepareTrello(home,bin,[],[],{migrate:false});}
export function acquireLauncherLock(home,plan,restore=false,recoverIdentity=null) {
  validPlan(home,plan);
  const existing=path.join(plan.bin,'.herdr-trello.lock');
  if(recoverIdentity){if(JSON.stringify(launcherLockIdentity(home,plan))!==JSON.stringify(recoverIdentity))throw Error('Trello installer lock changed.');}
  else if(fs.existsSync(existing))throw Object.assign(Error('Trello installer is busy.'),{code:'EEXIST'});
  checkLaunchers(home,plan,restore);
  trelloDirectory(safe(plan.bin),binOutputScope(plan.bin));
  const lock=path.join(plan.bin,'.herdr-trello.lock');let fd,active=false,descriptorIdentity;
  try {
    fd=fs.openSync(safe(lock),recoverIdentity?'r+':'wx',0o600);active=true;
    const stat=fs.fstatSync(fd,{bigint:true});descriptorIdentity=[stat.dev,stat.ino,stat.birthtimeNs].map(String);
    if(recoverIdentity){if(JSON.stringify(descriptorIdentity)!==JSON.stringify(recoverIdentity))throw Error('Trello installer lock changed.');}
    else if(process.platform==='win32')credentials.security(lock,true);
    const identity=launcherLockIdentity(home,plan);if(JSON.stringify(identity)!==JSON.stringify(descriptorIdentity))throw Error('Trello installer lock changed.');
    checkLaunchers(home,plan,restore);
    const apply=(direction=restore)=>{
      if(!active)throw Error('Trello launcher lock is no longer held.');
      checkLaunchers(home,plan,direction);
      for(const j of plan.jobs) {
        safe(j.file);const actual=bytesAt(j.file),value=direction?j.before:j.after;
        const expected=direction?[j.after,j.before]:[j.before];
        if(!expected.includes(actual?.toString('base64')??null))throw Error('Concurrent Trello launcher edit.');
        if((actual?.toString('base64')??null)===value){if(value!==null&&j.name==='herdr-trello'&&process.platform!=='win32')fs.chmodSync(j.file,0o755);continue;}
        const scope=j.name?binOutputScope(plan.bin):homeOutputScope(home);
        if(value===null){if(actual!==null)removeTrelloOutput(j.file,scope,digest(actual));}else {writeTrelloOutput(j.file,Buffer.from(value,'base64'),digest(actual),()=>{},scope);if(j.name==='herdr-trello'&&process.platform!=='win32')fs.chmodSync(j.file,0o755);}
      }
    };
    return {apply,rollback:()=>apply(true),release({keep=false}={}){if(active){active=false;fs.closeSync(fd);if(!keep){if(JSON.stringify(launcherLockIdentity(home,plan))!==JSON.stringify(identity))throw Error('Trello installer lock changed.');fs.unlinkSync(lock);}}}};
  }catch(error){active=false;if(fd!==undefined){fs.closeSync(fd);if(!recoverIdentity){try{if(JSON.stringify(launcherLockIdentity(home,plan))===JSON.stringify(descriptorIdentity))fs.unlinkSync(lock);}catch{}}}throw error;}
}
export function verifyLauncherRecovery(home,plan) {
  validPlan(home,plan);
  verifyTrelloOutputs(plan.jobs.slice(0,-1).map(j=>j.file),binOutputScope(plan.bin),[],path.join(plan.bin,'herdr-trello'));
  verifyTrelloOutputs([plan.jobs.at(-1).file],homeOutputScope(home));
  const state={before:true,after:true};
  for(const j of plan.jobs){const current=bytesAt(safe(j.file))?.toString('base64')??null;if(![j.before,j.after].includes(current))throw Object.assign(Error('Trello recovery launcher changed.'),{reason:'launcher'});state.before&&=current===j.before;state.after&&=current===j.after;}
  return state;
}
export function launcherLockIdentity(home,plan) {
  validPlan(home,plan);const file=safe(path.join(plan.bin,'.herdr-trello.lock'));
  verifyTrelloOutputs([file],binOutputScope(plan.bin));
  if(!fs.existsSync(file))return null;
  const s=fs.lstatSync(file,{bigint:true});if(s.nlink!==1n||!s.isFile()||s.size!==0n)throw Error('Unknown Trello installer lock.');
  return [s.dev,s.ino,s.birthtimeNs].map(String);
}
// A recovery caller first holds an atomically claimed, protected transaction
// record. It reuses this exact abandoned lock, never deletes/replaces its proof.
export function withLauncherLock(home,plan,restore,fn,{identity=null,keepOnError=()=>false}={}) {
  const lock=acquireLauncherLock(home,plan,restore,identity);let failed=true;
  try{const result=fn(lock.apply);failed=false;return result;}finally{lock.release({keep:failed&&keepOnError()});}
}
export function applyLaunchers(home,plan,restore=false) {
  return withLauncherLock(home,plan,restore,apply=>apply());
}
export function installedBin(home) {
  const r=record(home);if(!r)throw Error('Trello launcher ownership is missing. Install Trello in Settings.');
  if(process.platform==='win32'&&!r.files['herdr-trello.exe'])throw Error('Update Trello to install its literal-argument Windows launcher.');
  for(const name of launcherNames)if(digest(bytesAt(safe(path.join(r.bin,name))))!==r.files[name])throw Error('Trello launcher ownership conflict.');
  return safe(r.bin);
}
export function removalLaunchers(home) {
  const r=record(home);if(!r)return null;
  const jobs=launcherNames.map(name=>{const file=safe(path.join(r.bin,name)),after=bytesAt(file);if(digest(after)!==r.files[name])throw Error('Modified Trello launcher; removal refused.');return {name,file,before:null,after:after?.toString('base64')??null};});
  jobs.push({file:recordPath(home),before:null,after:bytesAt(recordPath(home)).toString('base64')});
  return {version:3,home:path.resolve(home),bin:r.bin,jobs};
}
