// Upgrading from a deployment that still owned the retired Trello plugin: the
// next ordinary deploy removes its obsolete runtime/mod output (including
// lib/trello/bash-env.txt) through the generic owned-file path, rollback accepts
// an older record carrying Trello launcher fields, and saved Trello plugin
// settings load without error. Nothing outside the disposable home is touched.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {build} from '../tools/build.mjs';
import {deploy} from '../tools/deploy.mjs';
import {rollback} from '../tools/rollback.mjs';
import {digest,json,put} from '../tools/files.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';

const artifacts=path.resolve(process.env.HERDR_TEST_ARTIFACTS||'.artifacts');fs.mkdirSync(artifacts,{recursive:true});
const temp=fs.mkdtempSync(path.join(artifacts,'removed-trello-upgrade-'));
try {
  const {output}=build(),home=path.join(temp,'home');
  const bundle=json(path.join(output,'bundle.json'));
  assert.ok(!Object.keys(bundle.files).some(rel=>/trello|private-actions/i.test(rel)),'the build packages no Trello or private-action output');
  deploy(output,home,{repair:false});put(path.join(home,'.migration-fixture'),'fixture');
  // Recreate what a Trello-era deployment owned, as recorded in its manifest.
  const legacy={
    '.customizations/runtime/lib/trello/bash-env.txt':'# owned Trello shell hook\n',
    '.customizations/runtime/lib/trello/cli.cjs':'// owned Trello CLI\n',
    '.customizations/runtime/lib/private-actions/bridge.cjs':'// owned private bridge\n',
    '.customizations/runtime/lib/private-actions/trello-transport.cjs':'// owned transport\n',
    '.customizations/runtime/scripts/trello-launchers.mjs':'// owned launcher helper\n',
    'mods/custom-settings/plugins/trello/plugin.js':'export default {id:"trello"};\n',
  };
  const manifestFile=path.join(home,'.customizations/manifest.json'),manifest=json(manifestFile);
  for(const [rel,text] of Object.entries(legacy)){put(path.join(home,rel),text);manifest.files[rel]=digest(Buffer.from(text));}
  put(manifestFile,JSON.stringify(manifest,null,2)+'\n');
  // An unowned personal file beside them is never removed.
  const personal=path.join(home,'.customizations/runtime/lib/trello/personal-notes.txt');put(personal,'mine\n');

  const result=deploy(output,home,{repair:false});
  assert.equal(result.removed,Object.keys(legacy).length,'every obsolete Trello-era owned file is removed');
  assert.equal(result.trelloCLI,undefined,'deploy reports no Trello CLI outcome');
  for(const rel of Object.keys(legacy))assert.ok(!fs.existsSync(path.join(home,rel)),`removed: ${rel}`);
  assert.ok(fs.existsSync(personal),'unowned personal files are preserved');
  const after=json(manifestFile);
  assert.ok(!Object.keys(after.files).some(rel=>/trello|private-actions/i.test(rel)),'the manifest no longer owns Trello output');
  assert.equal(deploy(output,home,{repair:false}).removed,0,'a second deploy is a no-op');

  // An older rollback record may carry a trelloLaunchers field; it is ignored.
  const record=path.join(home,'.customizations/backups',result.backup,'rollback.json');
  const journal=json(record);journal.trelloLaunchers={changed:true,bin:path.join(temp,'never-touched-bin'),launchers:[]};put(record,JSON.stringify(journal,null,2)+'\n');
  rollback(home,result.backup,{fixture:true});
  for(const [rel,text] of Object.entries(legacy))assert.equal(fs.readFileSync(path.join(home,rel),'utf8'),text,`rollback restores ${rel} like any payload`);
  assert.ok(!fs.existsSync(path.join(temp,'never-touched-bin')),'rollback writes no launchers');

  // Saved Trello plugin settings from an older install load and are ignored.
  const state={'custom.plugins':{trello:{enabled:true,settings:{boards:['fixture']}},crew:{enabled:true}},'custom.plugins.order':['trello','files','git']};
  const registry=await loadMod({host:{checking:()=>false,shared:k=>state[k],setShared:(k,v)=>{state[k]=v;},notify(){}},entry:'export * from "./plugins.js";'});
  assert.equal(registry.pluginById('trello'),null);
  assert.ok(registry.PLUGINS.length>0&&!registry.PLUGINS.some(p=>p.id==='trello'));
  const crew=registry.pluginById('crew');assert.equal(registry.pluginEnabled(crew),true);
  registry.setPluginEnabled(crew,false);assert.equal(registry.pluginEnabled(crew),false);
  assert.deepEqual(state['custom.plugins'].trello,{enabled:true,settings:{boards:['fixture']}},'unknown saved entries are left as they are');
  console.log('PASS: Trello-era owned output is removed by the next deploy, personal files stay, older rollback launcher fields are ignored and saved Trello settings load harmlessly');
} finally {fs.rmSync(temp,{recursive:true,force:true});}
