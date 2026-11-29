// Explicit real-Core proof. Public probe only unless the disposable lifecycle is requested.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import {build} from '../../tools/build.mjs';
const require=createRequire(import.meta.url),core=require('../../src/services/private-actions/trello-core.cjs'),installer=require('../../src/services/private-actions/trello-install.cjs');
const args=process.argv.slice(2),out=args[args.indexOf('--output')+1];
if(!args.includes('--run')||!args.includes('--output')||!path.isAbsolute(out)||fs.existsSync(path.join(out,'.git')))throw Error('Use --run --output ABSOLUTE_OUTSIDE_CHECKOUT_DIRECTORY');
for(let p=path.resolve(out);;p=path.dirname(p)){if(fs.existsSync(path.join(p,'.git')))throw Error('Proof output must be outside checkouts');if(path.dirname(p)===p)break;}
fs.mkdirSync(out,{recursive:true});
const hc=process.platform==='win32'?'hc.exe':'hc',status=JSON.parse(spawnSync(hc,['server','status'],{encoding:'utf8'}).stdout),inventory=JSON.parse(spawnSync(hc,['machine','ls','--json'],{encoding:'utf8'}).stdout);
const {output:runtime}=build(),config={version:1,machine:{id:status.core.id,session:process.env.HC_SESSION||'default'},expected:installer.payload(runtime).revision};
assert.equal(core.capability(),true);
const children=new Set();let probe;
try{
 probe=await core.invoke({name:null},config,{version:1,kind:'probe',remaining:55000},c=>children.add(c),{runtime});
 assert.equal(probe.ok,true,JSON.stringify(probe));assert.equal(probe.data.destination.id,status.core.id);assert.match(probe.data.proof,/^[a-f0-9]{64}$/);
 fs.writeFileSync(path.join(out,'core-proof.json'),JSON.stringify({kind:'real-local-Core-public-probe',version:status.version,core:status.core,session:config.machine.session,proof:probe,remoteMachines:inventory.machines?.map(m=>({name:m.name,state:m.state})),productionSetupChanged:false,providerRequests:0},null,2));
 console.log('PASS: real normal-user Core public stdin/bootstrap/identity probe; remote machines:',inventory.machines?.length??0);
}finally{for(const c of children)c.kill();}
