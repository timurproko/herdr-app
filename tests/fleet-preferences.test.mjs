import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import os from 'node:os';
import { syncPreferences } from '../tools/runtime/preferences.mjs';
const state = {}, context = vm.createContext({}), cache = new Map();
const element = () => {const target={children:[]};let proxy;proxy=new Proxy(target,{get(o,k){if(k==='child')return x=>{o.children.push(x);return proxy;};return k in o?o[k]:(...args)=>{o[k+'Value']=args;return proxy;};}});return proxy;};
async function load(name) {
  if(cache.has(name)) return cache.get(name);
  const values = name === './host.js' ? {shared:k=>state[k],setShared:(k,v)=>state[k]=v} : name === './plugins.js' ? {pluginEvent(){},pluginSettingsRows:()=>[]} : name === 'gpui-base' ? {v_flex:element,h_flex:element} : name === 'gpui-kit' ? {div:element} : name === './settings-kit.js' ? {badge:element} : null;
  const file = name === './spaces-ui.js' ? 'features/settings/spaces-ui.js' : name === './fleet-display.js' ? 'shared/fleet-display.js' : 'shared/space-preferences.js';
  const mod = values ? new vm.SyntheticModule(Object.keys(values),function(){for(const [k,v]of Object.entries(values))this.setExport(k,v);},{context}) : new vm.SourceTextModule(fs.readFileSync('src/'+file,'utf8'),{context});
  cache.set(name,mod);await mod.link(load);return mod;
}
const m=await load('./spaces-ui.js');await m.evaluate();const prefs=cache.get('./space-preferences.js').namespace;
assert.equal(prefs.spacePreferences().connectFleetToCoordinator,false);
let click;const owner={heading:()=>element(),row:(_t,label,about,toggle)=>({label,about,toggle}),toggle:(_t,id,value,fn)=>{if(id==='st-spaces-fleet')click=fn;return element().value(value);}};
let tree=m.namespace.spacesPage(owner,{});assert.equal(tree.children[3].label,'Connect fleet space to coordinator');assert.deepEqual(tree.children[3].toggle.accessibility_labelValue,['Connect fleet space to coordinator']);
click(null,{notify(){}});assert.equal(prefs.spacePreferences().connectFleetToCoordinator,true);
tree=m.namespace.spacesPage(owner,{});assert.deepEqual(tree.children[3].toggle.valueValue,[true]);state['custom.fleet.display']={version:1,entries:{local:{parent:'fixture'}}};click(null,{notify(){}});assert.equal(prefs.spacePreferences().connectFleetToCoordinator,false);assert.deepEqual(state['custom.fleet.display'],{version:1,entries:{local:{parent:'fixture'}}},'Explicit disable preserves host-local pair memory');
const home=fs.mkdtempSync(path.join(os.tmpdir(),'fleet-prefs-'));
const put=(rel,v)=>{fs.mkdirSync(path.dirname(path.join(home,rel)),{recursive:true});fs.writeFileSync(path.join(home,rel),JSON.stringify(v));};
const get=rel=>JSON.parse(fs.readFileSync(path.join(home,rel),'utf8'));
const options={hostname:'fixture',isDesktopOpen:()=>false};
try {
 for(const flag of [undefined,true,false]) for(const showStartPage of [false,true]) {
  prefs.updateSpacePreferences({showStartPage,confirmLastTab:true,connectFleetToCoordinator:flag===true});
  const value={version:1,confirmLastTab:true,closeOnLastTab:!showStartPage,...(flag===undefined?{}:{connectFleetToCoordinator:flag})};
  assert.equal(state['custom.spaces.preferences'].closeOnLastTab,!showStartPage);
  assert.equal(state['custom.spaces.preferences'].showStartPage,undefined);
  put('shared.json',{'custom.spaces.preferences':value,'custom.fleet.links':{private:'not exported'},'custom.fleet.diagnostics':{version:1,entries:{local:{lastFailure:{reason:'transport-error',at:123,generation:7}}}},'custom.fleet.display':{version:1,entries:{local:{home:'private home',owner:'private terminal'}}},unrelated:123});syncPreferences('export',home,options);
  assert.deepEqual(get('preferences/fixture.json').shared,{'custom.spaces.preferences':value});
  put('shared.json',{unrelated:123});syncPreferences('import',home,options);assert.deepEqual(get('shared.json'),{unrelated:123,'custom.spaces.preferences':value});
  state['custom.spaces.preferences']=get('shared.json')['custom.spaces.preferences'];
  assert.equal(prefs.spacePreferences().showStartPage,showStartPage,'Portable legacy wire value restores the same positive policy');
  assert.equal(prefs.spacePreferences().confirmLastTab,true);
 }
 put('shared.json',{'custom.spaces.preferences':{version:1,confirmLastTab:false,closeOnLastTab:true,connectFleetToCoordinator:'yes'}});assert.throws(()=>syncPreferences('export',home,options),/Invalid spaces/);
} finally {fs.rmSync(home,{recursive:true,force:true});}
console.log('PASS fleet preference, Settings live toggle, legacy snapshot and safe round trips');
