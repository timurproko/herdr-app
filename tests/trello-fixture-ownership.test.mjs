// Reproduce the empty optional subtree that was missed on the admin runner.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {existingFixturePaths,ownFixturePaths,protectFixtureDirectories,inspectMany,powershell,tokenFacts} from './support/trello-windows-acl.mjs';
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-fixture-owner-'));
try{
 protectFixtureDirectories(root);
 const runtime=path.join(root,'runtime');fs.mkdirSync(path.join(runtime,'lib/private-actions'),{recursive:true});fs.mkdirSync(path.join(runtime,'scripts'));
 const targets=['lib/trello/cli.cjs','lib/private-actions/trello-core.cjs','scripts/trello-launchers.mjs'].map(rel=>path.join(runtime,rel));
 assert.ok(targets.every(file=>!fs.existsSync(file)));
 const files=existingFixturePaths(runtime,targets),expected=[runtime,path.join(runtime,'lib'),path.join(runtime,'lib/private-actions'),path.join(runtime,'scripts')];
 assert.deepEqual([...files].sort(),expected.sort(),'Absent Trello files must not hide existing runtime parents');
 assert.throws(()=>existingFixturePaths(runtime,[path.join(root,'outside.cjs')]));
 if(process.platform==='win32'){
  const token=tokenFacts(),access=inspectMany(files).map(({protected:protectedAcl,rules})=>({protected:protectedAcl,rules}));
  if(token.elevated){
   powershell("$sid=[Security.Principal.SecurityIdentifier]::new('S-1-5-32-544');foreach($p in ($env:TRELLO_TEST_PATHS|ConvertFrom-Json)){$a=[Security.AccessControl.DirectorySecurity]::new();$a.SetOwner($sid);[IO.Directory]::SetAccessControl($p,$a)}",'',{TRELLO_TEST_PATHS:JSON.stringify(files)});
   for(const facts of inspectMany(files)){assert.equal(facts.owner,'S-1-5-32-544');assert.notEqual(facts.owner,facts.sid);}
  }
  ownFixturePaths(root,...files);
  const owned=inspectMany(files);for(const facts of owned)assert.equal(facts.owner,facts.sid);
  assert.deepEqual(owned.map(({protected:protectedAcl,rules})=>({protected:protectedAcl,rules})),access,'Owner construction must preserve the legacy DACL');
  console.log('Token context: '+JSON.stringify({...token,adminOwnerRoundTrip:token.elevated}));
 }
 console.log('PASS: optional files absent, all required fixture parents found and current-user ownership established without DACL repair');
}finally{fs.rmSync(root,{recursive:true,force:true});}
