// Independent installed-help/command-resolution coverage; no longer shares the
// deployment/rollback entry's 180-second budget. Assertions match the old block.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import cp from 'node:child_process';
import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';
import {protectFixtureDirectories,ownFixturePaths,inspect} from './trello-windows-acl.mjs';
export function installedHelp(){
 const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-help-')),home=path.join(root,'home with spaces-é'),bin=path.join(root,'bin-é');
 const saved={PATH:process.env.PATH,HERDR_APP_BIN:process.env.HERDR_APP_BIN};
 try{
  const privateDir=path.join(home,'.customizations/trello');fs.mkdirSync(privateDir,{recursive:true});fs.mkdirSync(bin);
  protectFixtureDirectories(root,root,home,path.join(home,'.customizations'),bin);
  const privateFiles=['credentials','policy'].map(name=>path.join(privateDir,name+'.json'));for(const file of privateFiles)fs.writeFileSync(file,'fake-private-bytes-do-not-read');ownFixturePaths(root,privateDir,...privateFiles);
  process.env.PATH=bin+path.delimiter+saved.PATH;process.env.HERDR_APP_BIN=path.join(root,'unavailable-native-app');
  assert.equal(deploy(build().output,home,{repair:false,trelloBin:bin}).trelloCLI.installed,true);
  const env={...process.env,HERDR_APP_HOME:path.join(root,'wrong-home')};
  const run=(program,args)=>{const r=cp.spawnSync(program,args,{env,cwd:root,encoding:'utf8',timeout:30000,windowsVerbatimArguments:program==='cmd.exe'});assert.equal(r.status,0,`${program}: ${r.stderr}\n${r.stdout}`);return r.stdout;};
  const entry=path.join(home,'.customizations/runtime/lib/trello/cli.cjs');
  assert.match(run(process.execPath,[entry,'--help']),/herdr-trello/);
  const help=run(process.execPath,[entry,'help','commands']);
  for(const term of ['attachments get','--preview-width','--allow-other-types','20 MiB','data.path'])assert.ok(help.includes(term),term);
  assert.equal(run(process.execPath,['-e',`const r=require(${JSON.stringify(entry.replace(/cli\.cjs$/,'download.cjs'))});console.log(r.MAX_BYTES)`]).trim(),String(20*1024*1024));
  const statusResult=cp.spawnSync(process.execPath,[entry,'--home',home,'status'],{env,cwd:root,encoding:'utf8',timeout:30000});
  assert.equal(statusResult.status,3);assert.match(JSON.parse(statusResult.stdout).error.code,/^STORE_/,'Corrupt preserved setup must not masquerade as missing');
  for(const topic of ['setup','commands','errors','security','docs'])assert.ok(run(process.execPath,[entry,'--home',home,'help',topic]).length>200);
  const doc=path.join(home,'.customizations/runtime/lib/trello/TRELLO.txt'),docBytes=fs.readFileSync(doc);
  assert.equal(docBytes.toString(),fs.readFileSync(path.join(project,'docs/TRELLO.md'),'utf8'));
  assert.equal(run(process.execPath,[entry,'help','docs']),docBytes.toString());
  // Rename both ways preserves SID ownership and ACLs on an admin runner too.
  const docAcl=process.platform==='win32'?inspect(doc):null;
  const savedDoc=doc+'.fixture-backup';fs.renameSync(doc,savedDoc);
  try{assert.match(run(process.execPath,[entry,'help','docs']),/UNKNOWN_WRITE/);}finally{fs.renameSync(savedDoc,doc);}
  if(docAcl){const restored=inspect(doc);assert.equal(restored.owner,restored.sid);assert.equal(restored.sddl,docAcl.sddl,'Documentation fallback must preserve SID ownership and the existing DACL');}
  if(process.platform==='win32'){
   assert.match(run('cmd.exe',['/d','/s','/c',`""${path.join(bin,'herdr-trello.cmd')}" --help"`]),/herdr-trello/);
   assert.match(run('cmd.exe',['/d','/s','/c',`""${path.join(bin,'herdr-trello.cmd')}" help errors"`]),/STORE_PERMISSION_CHECK/);
   assert.ok(!fs.existsSync(path.join(bin,'herdr-trello.ps1')));
   assert.match(run('cmd.exe',['/d','/s','/c','herdr-trello --help']),/herdr-trello/);
   assert.match(run('powershell.exe',['-NoProfile','-NonInteractive','-Command','herdr-trello help security']),/untrusted data/);
   const pwsh=cp.spawnSync('pwsh',['-NoProfile','-Command','$PSVersionTable.PSVersion.Major'],{encoding:'utf8',windowsHide:true});
   if(!pwsh.error&&pwsh.status===0)assert.match(run('pwsh',['-NoProfile','-NonInteractive','-Command','herdr-trello help setup']),/PowerShell|Read-only/);
  }
  const bash=process.platform==='win32'?path.join(process.env.ProgramFiles||'C:/Program Files','Git/bin/bash.exe'):'/bin/bash';
  assert.match(run(bash,['-c','herdr-trello --help']),/herdr-trello/);
  assert.match(run(bash,['-c','herdr-trello help commands']),/cards get/);
  assert.match(run(bash,['-c','herdr-trello help docs']),/Trello for shell agents/);
  console.log('PASS: every installed help topic, docs fallback, corruption refusal and Bash/CMD/PowerShell command-resolution assertion');
 }finally{for(const [key,value]of Object.entries(saved))if(value===undefined)delete process.env[key];else process.env[key]=value;fs.rmSync(root,{recursive:true,force:true});}
}
