import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{publish}=require('../src/services/browser/service.cjs');const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-publish-')),file=path.join(root,'owner.json');
try{
 await fs.writeFile(file,JSON.stringify({owner:'old'}));let calls=0;const pauses=[];
 await publish(file,{owner:'new'},{pause:async ms=>pauses.push(ms),rename:async(...args)=>{assert.deepEqual(JSON.parse(await fs.readFile(file)),{owner:'old'},'readers retain a coherent old owner');if(++calls<4)throw Object.assign(Error('scanner'),{code:'EPERM'});return fs.rename(...args);}});
 assert.equal(calls,4);assert.deepEqual(pauses,[25,50,75]);assert.deepEqual(JSON.parse(await fs.readFile(file)),{owner:'new'});
 calls=0;await assert.rejects(publish(file,{owner:'failure'},{pause:async()=>{},rename:async()=>{calls++;throw Object.assign(Error('permission'),{code:'EACCES'});}}),/permission/);assert.equal(calls,8);assert.equal(await fs.readFile(file+'.tmp').catch(()=>null),null,'only the failed flight own temp is retired');assert.deepEqual(JSON.parse(await fs.readFile(file)),{owner:'new'});
 await fs.writeFile(file+'.tmp','unknown crash remnant');await assert.rejects(publish(file,{owner:'other'}),/EEXIST/);assert.equal(await fs.readFile(file+'.tmp','utf8'),'unknown crash remnant');
 console.log('PASS atomic owner publication, bounded Windows rename retries, coherent readers, unchanged owned-temp cleanup and unknown-remnant refusal');
}finally{await fs.rm(root,{recursive:true,force:true});}
