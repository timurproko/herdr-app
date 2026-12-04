// Source-built owned Win64 launcher. No compiler download or first-use compilation.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
export function browserLauncher(root,source,{platform=process.platform,arch=process.arch,run=execFileSync,system=process.env.SystemRoot||'C:/Windows',scratch=process.env.BROWSER_BUILD_OUTPUT||path.join(root,'.artifacts')}={}) {
  if(platform!=='win32'||arch!=='x64')return [];
  const output='lib/browser/desktop-launcher.exe',metadata='lib/browser/desktop-launcher.json';
  const flags=['/nologo','/target:winexe','/platform:x64','/optimize+','/reference:System.Web.Extensions.dll'];
  const bytes=fs.readFileSync(path.join(root,source)),sourceHash=hash(bytes),recipeHash=hash(Buffer.from(flags.join('\0')));
  // Reuse only source-keyed, hash-verified generated output; no-op builds stay idempotent.
  try {const info=JSON.parse(fs.readFileSync(path.join(root,'dist',metadata))),binary=fs.readFileSync(path.join(root,'dist',output));
    if(info.version===1&&info.recipeHash===recipeHash&&info.sourceHash===sourceHash&&info.binaryHash===hash(binary))return [{dest:output,source,bytes:binary},{dest:metadata,source,bytes:Buffer.from(JSON.stringify(info)+'\n')}];
  }catch{}
  const compiler=path.join(system,'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
  if(!fs.existsSync(compiler))throw Error('Windows Browser build requires the in-box .NET Framework compiler.');
  fs.mkdirSync(scratch,{recursive:true});const temp=fs.mkdtempSync(path.join(scratch,'browser-compile-'));
  try {
    const input=path.join(temp,'desktop-launcher.cs'),exe=path.join(temp,'desktop-launcher.exe');fs.writeFileSync(input,bytes,{flag:'wx'});
    try{run(compiler,[...flags,'/out:'+exe,input],{timeout:30000,windowsHide:true,stdio:'pipe',env:{...process.env,TEMP:temp,TMP:temp}});}
    catch(e){throw Error('Could not compile the Windows Browser launcher: '+String(e.stdout||'compiler failed').slice(0,2000));}
    const binary=fs.readFileSync(exe),info={version:1,recipeHash,sourceHash,binaryHash:hash(binary)};
    return [{dest:output,source,bytes:binary},{dest:metadata,source,bytes:Buffer.from(JSON.stringify(info)+'\n')}];
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
