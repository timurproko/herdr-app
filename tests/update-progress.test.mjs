import assert from 'node:assert/strict';
import {updateProgress} from '../src/shared/update-progress.js';
import {customizationRowState} from '../src/shared/customization-update-model.js';
import {pluginUpdateRowState} from '../src/shared/plugins-update-model.js';
for(const component of ['herdr-custom','herdr-plugins']) {
  assert.equal(updateProgress(component),`Updating ${component}`);
  for(const name of ['pc2','Build workstation','Renamed peer'])assert.equal(updateProgress(component,name),`Updating ${component} on ${name}`);
  for(const name of [undefined,null,'',' padded','line\nbreak','x'.repeat(201),{},['pc2']])assert.equal(updateProgress(component,name),`Updating ${component}`);
}
const rows=[{id:'local',machine:null},{id:'remote',machine:'Renamed peer',target:'user@192.0.2.1'}];
for(const [activeRow,machine]of [['local',null],['remote','Renamed peer'],['missing',null]]) {
  const plugins=pluginUpdateRowState({rows,batch:{running:true,activeRow}});
  const custom=customizationRowState({job:{state:'running',activeMachine:machine,deadline:Date.now()+10000}});
  assert.equal(plugins.description,updateProgress('herdr-plugins',machine)+'.');
  assert.equal(custom.description,updateProgress('herdr-custom',machine)+'.');
  for(const row of [plugins,custom]){assert.equal(row.label,'Updating…');assert.equal(row.enabled,false);}
}
console.log('PASS shared component progress, captured machine display names, punctuation, malformed/unknown targets and unchanged busy actions');
