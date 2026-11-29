import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const memory = new Map(), writes=[],tasks=[];let checking=false,layout='Custom',failed=false;
let raw=JSON.stringify({global:{'ctrl-shift-e':'layout.toggle:panel','ctrl-shift-n':'space.new',f9:'personal.action'},'layout:Other':{f8:'personal.action'}});
const host={appHome:()=>'/fixture',checking:()=>checking,keys:()=>[],shared:()=>layout,window:()=>({platform:'windows'}),
 readTextFile:async()=>raw,writeTextFile:async(_path,value,expected)=>{assert.equal(expected,raw);if(failed){failed=false;throw Error('CAS');}raw=value;writes.push(value);}};
const ctx=vm.createContext({}),modules=new Map();
async function load(name){if(modules.has(name))return modules.get(name);const exports=name==='./host.js'?host:null;
 const mod=exports?new vm.SyntheticModule(Object.keys(exports),function(){for(const[k,v]of Object.entries(exports))this.setExport(k,v);},{context:ctx})
 :new vm.SourceTextModule(fs.readFileSync(name==='./palette-binding.js'?'src/features/palette/binding.js':'src/shared/workspace-keys.js','utf8'),{context:ctx});
 modules.set(name,mod);await mod.link(load);return mod;}
const mod=await load('keys');await mod.evaluate();const {planWorkspaceKeys:plan,startWorkspaceKeys:start}=mod.namespace;
const original=raw,after=JSON.parse(plan(raw));assert.equal(after['layout:Custom']['ctrl-shift-e'],'custom-tabs.toggle-panel');
assert.equal(after['layout:Custom']['ctrl-shift-n'],'custom-tabs.new-space');
assert.equal(after.global['ctrl-shift-e'],'layout.toggle:panel');assert.equal(after.global.f9,'personal.action');assert.equal(after['layout:Other'].f8,'personal.action');
assert.equal(plan(JSON.stringify(after)),JSON.stringify(after),'Idempotent');
for(const personal of ['ctrl-shift-e','Shift-Control-E'.replace('Control','ctrl')]){
 const value=JSON.parse(original);value['layout:Custom']={[personal]:'personal.command','ctrl-shift-n':'personal.new'};
 const input=JSON.stringify(value);assert.equal(plan(input),input,'Personal equivalent Custom binding wins');
}
for(const action of ['constructor','toString','__proto__','personal.command']){
 const input=JSON.stringify({global:{f8:action}});assert.equal(plan(input),input,'Unknown actions cannot become routes');
}
const object={global:{f8:{command:'layout.toggle',args:{id:'panel'}}}};
assert.equal(JSON.parse(plan(JSON.stringify(object)))['layout:Custom'].f8,'custom-tabs.toggle-panel');
const removed=JSON.parse(plan(JSON.stringify(after),[],'windows',true));assert.equal(removed['layout:Custom']['ctrl-shift-e'],'layout.toggle:panel');assert.equal(removed['layout:Custom']['ctrl-shift-n'],'space.new');assert.equal(removed.global['ctrl-shift-e'],'layout.toggle:panel');
assert.throws(()=>plan('{'),/JSON/);assert.throws(()=>plan('{"global":[]}'),/Malformed/);
const cx={sleep:async()=>{},spawn:fn=>tasks.push(fn(cx))};
checking=true;start({},cx);assert.equal(tasks.length,0);checking=false;layout='main';start({},cx);await Promise.all(tasks.splice(0));assert.equal(writes.length,0);
layout='Custom';failed=true;start({},cx);await Promise.all(tasks.splice(0));assert.equal(writes.length,1,'CAS conflict retries once with fresh input');assert.equal(JSON.parse(raw)['layout:Custom']['ctrl-shift-e'],'custom-tabs.toggle-panel');
start({},cx);await Promise.all(tasks.splice(0));assert.equal(writes.length,1);
console.log('PASS: native workspace shortcut inheritance, Custom scope, personal conflicts, removal, checking, CAS and idempotence');
