import assert from 'node:assert/strict';
import {formsHarness,find,words} from './support/plugin-forms.mjs';
let node='v24.0.0',browser='/Edge',launch={status:'ready'};
const calls=[];
const h=await formsHarness({appHome:()=>'/private',exec:async(command,args,options)=>{
 calls.push({command,args,options});
 return args[0]==='--version'?{code:node?0:1,stdout:node??''}:{code:0,stdout:JSON.stringify({browser,launch,profile:{version:1,revision:0,keep:true}})};
}});
const plugin=h.registry.pluginById('browser');h.registry.setPluginEnabled(plugin,true);h.ui.initPlugins(h.view,h.cx,'browser');
const refresh=async()=>{h.ui.reloadPlugins(h.view,h.cx,'browser');await h.flush();};
await refresh();h.click('st-plugin-browser-requirements-toggle');
let tree=h.render();assert.ok(find(tree,'st-plugin-req-browser-node'));assert.ok(find(tree,'st-plugin-req-browser-browser'));assert.ok(words(tree).includes('All ready'));
assert.equal(words(tree).filter(x=>x===plugin.requirementsNote).length,1);assert.ok(find(tree,'st-plugin-browser-requirements-note'));
assert.match(words(find(tree,'st-plugin-req-browser-node')).join(' '),/node on PATH; the Browser companion is a Node program/);
assert.match(words(find(tree,'st-plugin-req-browser-browser')).join(' '),/separate profile and never installs a browser/);
for(const state of [undefined,{status:'unknown'},{status:'unavailable'}]){launch=state;await refresh();assert.ok(!words(h.render()).includes('All ready'),'A found executable without successful launch evidence never grants All ready');}
launch={status:'ready'};node='v18.0.0';await refresh();assert.ok(!words(h.render()).includes('All ready'),'Both requirements participate in summary');
node='v24.0.0';browser=null;await refresh();assert.ok(!words(h.render()).includes('All ready'));assert.match(words(find(h.render(),'st-plugin-req-browser-browser')).join(' '),/Install Microsoft Edge or Google Chrome/);
browser='/Edge';h.view.settingsMachine='remote';h.ui.followSettingsMachine(h.view);await refresh();for(const call of calls)assert.equal(call.options.on,null,'Both checks explicitly use this computer, never selected remote');
assert.ok(!calls.some(c=>c.args.includes('start')),'The renderer never invents or duplicates a launch probe');
console.log('PASS separate shared Node/browser rows, local note, independent statuses, launch-evidence gating and both-row All ready summary');
