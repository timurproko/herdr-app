import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi} from './support/panel-kit.mjs';
function element(){const attrs={},node={attrs};let proxy;proxy=new Proxy(node,{get:(o,k)=>k in o?o[k]:k==='when'?(yes,fn)=>yes?fn(proxy):proxy:(...v)=>{attrs[k]=v;return proxy;}});return proxy;}
let available=false,tab=null,calls=0;const c=vm.createContext({});
const api={'gpui-kit':{svg:element},'gpui-base':{Toggle:{new:element}},'./ui.js':realUi(element),
 './panel-state.js':{panelAvailable:()=>available,panelTab:()=>tab,panelSnapshot:()=>({open:true}),changePanel:(_choice,captured)=>{if(available&&captured===tab)calls++;}}};
const mod=new vm.SourceTextModule(fs.readFileSync('src/ui/panel-toggle.js','utf8'),{context:c});await mod.link(name=>new vm.SyntheticModule(Object.keys(api[name]),function(){for(const[k,v]of Object.entries(api[name]))this.setExport(k,v);},{context:c}));await mod.evaluate();
const render=()=>mod.namespace.panelToggle({muted:'muted',dim:'dim'});const cx={stop_propagation(){}};
const disabled=render();assert.equal(disabled.attrs.disabled[0],true);assert.equal(disabled.attrs.pressed[0],false);assert.equal(disabled.attrs.opacity[0],0.45);assert.equal(disabled.attrs.cursor_pointer,undefined);assert.equal(disabled.attrs.hover,undefined);
disabled.attrs.on_change[0](true,cx);assert.equal(calls,0);
available=true;tab={id:'a'};const active=render();assert.equal(active.attrs.disabled[0],false);active.attrs.on_change[0](false,cx);assert.equal(calls,1);
available=false;active.attrs.on_change[0](true,cx);assert.equal(calls,1,'Stale rendered toggle remains guarded by shared policy');
assert.match(fs.readFileSync('src/features/tabs/main.js','utf8'),/when\(enabled.length > 0/,'Both disabled plugins still hide the control');
console.log('PASS: dim inert no-space toggle, guarded stale activation, reenable and plugin-off wrapper');
