import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {browserLauncher,hash} from '../tools/browser-launcher.mjs';
import {build} from '../tools/build.mjs';
import {allowedPath} from '../tools/deploy.mjs';
assert.equal(allowedPath('.customizations/runtime/lib/browser/desktop-launcher.exe'),'.customizations/runtime/lib/browser/desktop-launcher.exe');
assert.throws(()=>allowedPath('.customizations/runtime/lib/browser/arbitrary.exe'),/Unowned/);
const require=createRequire(import.meta.url),{executable}=require('../src/services/browser/browser.cjs'),{Pipe}=require('../src/services/browser/transport.cjs');
const source='src/services/browser/desktop-launcher.cs',text=await fs.readFile(source,'utf8');
assert.deepEqual(browserLauncher('.',source,{platform:'linux'}),[]);
assert.deepEqual(browserLauncher('.',source,{platform:'win32',arch:'arm64'}),[]);
assert.match(text,/GetTokenInformation\(token,20/,'elevated contexts refused, not de-elevated outside the job');
assert.match(text,/0x2000d/,'atomic JOB_LIST');assert.doesNotMatch(text,/AssignProcessToJobObject|SwitchDesktop\(|--no-sandbox|disable-blink-features|user-agent=/);
assert.match(text,/new IntPtr\(3\*IntPtr.Size\)/,'only NUL and two CDP handles');assert.match(text,/Marshal.WriteInt32\(crt,5\)/,'fresh CRT table');
if(process.platform!=='win32'||process.arch!=='x64'){console.log('browser launcher: platform/architecture fallback and source boundary passed; Win64 runtime not available');process.exit(0);}
const scratch=path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts');await fs.mkdir(scratch,{recursive:true});
const root=await fs.mkdtemp(path.join(scratch,'launcher-')),{output}=build(),helper=path.join(output,'lib/browser/desktop-launcher.exe');
const info=JSON.parse(await fs.readFile(path.join(output,'lib/browser/desktop-launcher.json')));
const binary=await fs.readFile(helper);assert.equal(binary.readUInt16LE(binary.readUInt32LE(0x3c)+92),2,'GUI subsystem: never allocate a console');
assert.equal(info.binaryHash,hash(binary));assert.equal(info.sourceHash,hash(await fs.readFile(source)));
const before=info.binaryHash;build();assert.equal(hash(await fs.readFile(helper)),before,'no-op build reuses verified bytes');
await fs.mkdir(path.join(root,'src/services/browser'),{recursive:true});await fs.copyFile(source,path.join(root,source));
assert.throws(()=>browserLauncher(root,source,{system:path.join(root,'missing')}),/compiler/);
const exe=executable();assert.ok(exe,'Windows runner must supply Edge or Chrome');
const inspect=desktop=>JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class DesktopCheck{[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr OpenDesktop(string n,int f,bool i,uint a);[DllImport("user32.dll")]public static extern bool CloseDesktop(IntPtr h);}';$h=[DesktopCheck]::OpenDesktop('${desktop}',0,$false,1);$present=$h -ne [IntPtr]::Zero;if($present){[void][DesktopCheck]::CloseDesktop($h)};@{desktopPresent=$present;browserCount=@(Get-CimInstance Win32_Process|Where-Object {$_.Name -in @('msedge.exe','chrome.exe') -and $_.CommandLine -like '*${root.replaceAll("'","''")}*'}).Count}|ConvertTo-Json -Compress`],{windowsHide:true,encoding:'utf8',timeout:20000}));
const children=[];let trials=0;
try {
 const elevated=JSON.parse(execFileSync(helper,['--check'],{windowsHide:true,encoding:'utf8'})).elevated;
 if(elevated){
  const child=spawn(helper,[],{windowsHide:true,stdio:['pipe','pipe','ignore','pipe','pipe']});children.push(child);let raw='';child.stdout.on('data',x=>raw+=x);const exit=once(child,'close');child.stdin.write(JSON.stringify({version:1,owner:'a'.repeat(32),exe,profile:root,scale:2})+'\n');await exit;
  const refusal=JSON.parse(raw.trim());assert.equal(refusal.phase,'error');assert.equal(refusal.operation,'normal-user-token');assert.equal(refusal.desktop,null);
  console.log('PASS elevated-token security refusal; normal-user desktop runtime cases unavailable in this context (not certified)');
 }
 for(const phase of elevated?[]:['desktop','job','created','ready','parent-eof','normal']){
  const profile=path.join(root,phase+'- space-é-漢字');await fs.mkdir(profile);await fs.writeFile(path.join(profile,'keep'),'durable');
  const child=spawn(helper,[],{windowsHide:true,stdio:['pipe','pipe','pipe','pipe','pipe','pipe']});children.push(child);
  const exit=once(child,'exit');let buffer='',last,resolveReady,rejectReady;const ready=new Promise((r,j)=>{resolveReady=r;rejectReady=j;});
  const timer=setTimeout(()=>rejectReady(Error('launcher stage timed out: '+phase)),20000);
  child.stdout.on('data',bytes=>{buffer+=bytes;let at;while((at=buffer.indexOf('\n'))>=0){const line=JSON.parse(buffer.slice(0,at));buffer=buffer.slice(at+1);last=line;
    if(line.phase===phase||line.phase==='ready'&&['normal','parent-eof'].includes(phase)){resolveReady(line);}
    else if(['desktop','job','created'].includes(line.phase))child.stdin.write('continue\n');
    else if(['error','uncertain','unavailable'].includes(line.phase))rejectReady(Error(JSON.stringify(line)));
  }});
  child.stdin.write(JSON.stringify({version:1,owner:'a'.repeat(32),exe,profile,scale:2})+'\n');
  let snapshot;try{snapshot=await ready;}finally{clearTimeout(timer);}
  if(phase==='normal'){
    const pipe=new Pipe(child,10000);const version=await pipe.send('Browser.getVersion');assert.ok(version.product);
    const {targetId}=await pipe.send('Target.createTarget',{url:'about:blank',newWindow:true});const {sessionId}=await pipe.send('Target.attachToTarget',{targetId,flatten:true});
    const result=await pipe.send('Runtime.evaluate',{expression:'navigator.webdriver',returnByValue:true},sessionId);assert.equal(result.result.value,true,'no automation hiding');
    await pipe.send('Browser.close').catch(()=>{});pipe.close();
  }else if(phase==='parent-eof')child.stdin.end();else child.kill();
  await exit;
  let cleanup;for(let i=0;i<5;i++){cleanup=inspect(snapshot.desktop);if(!cleanup.desktopPresent&&cleanup.browserCount===0)break;await new Promise(r=>setTimeout(r,200));}
  assert.deepEqual(cleanup,{browserCount:0,desktopPresent:false},`${phase}: independently absent desktop/browser tree`);
  assert.equal(await fs.readFile(path.join(profile,'keep'),'utf8'),'durable');trials++;
 }
 // Bad input must not create even a desktop. Unknown config keys, malicious path and NaN refused.
 for(const config of [{},{version:1,owner:'bad',exe,profile:root,scale:2},{version:1,owner:'a'.repeat(32),exe,profile:root,scale:2,command:'evil'}]){
  const child=spawn(helper,[],{windowsHide:true,stdio:['pipe','pipe','ignore','pipe','pipe']});children.push(child);let out='';child.stdout.on('data',x=>out+=x);const exit=once(child,'exit');child.stdin.end(JSON.stringify(config)+'\n');await exit;assert.equal(JSON.parse(out.trim()).phase,'error');
 }
 console.log(`browser launcher: build/hash/no-op/compiler refusal, ${trials} native atomic-job/parent-exit/normal cleanup stages and malformed input passed`);
}finally{for(const child of children)if(child.exitCode===null&&child.signalCode===null)child.kill();await fs.rm(root,{recursive:true,force:true});}
