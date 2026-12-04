// Read-only observer regression: compilation/sampling only, no window/input/browser creation.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {execFileSync} from 'node:child_process';
const text=await fs.readFile('tests/support/browser-desktop-observer.ps1','utf8');assert.doesNotMatch(text,/SetWindowLong|SetWindowPos|SwitchDesktop|SetThreadDesktop|SetWindowsHook|keybd_event/);assert.match(text,/worker=new Thread\(Run\)/);assert.match(text,/Slow WMI\/UIA work never blocks/);
if(process.platform==='win32'){
 const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'observer-'));
 try{
  const code=text.split("Add-Type @'\n")[1].split("\n'@")[0],source=path.join(root,'observer.cs'),script=path.join(root,'check.ps1');await fs.writeFile(source,code);
  await fs.writeFile(script,`$ErrorActionPreference='Stop';Add-Type -Path '${source.replaceAll("'","''")}';[BrowserDesktopObserver]::Start();Start-Sleep -Milliseconds 100;$events=[BrowserDesktopObserver]::Stop();@{samples=[BrowserDesktopObserver]::Samples;error=[BrowserDesktopObserver]::Error;dropped=[BrowserDesktopObserver]::Dropped}|ConvertTo-Json -Compress`);
  const result=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',script],{windowsHide:true,encoding:'utf8',timeout:20000}));assert.equal(result.error,null);assert.equal(result.dropped,0);assert.ok(result.samples>1);
 }finally{await fs.rm(root,{recursive:true,force:true});}
}
console.log('PASS observer is read-only, samples on independent native thread, compiles and stops without window/input creation');
