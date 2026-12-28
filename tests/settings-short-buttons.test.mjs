// Alerts Play and Privacy Show/Hide render at one named width on the production Settings view.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {realUi} from './support/panel-kit.mjs';
function element(asset){const n={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='then'?undefined:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const h=()=>element().flex(),v=()=>element().flex().flex_col();
const flatten=n=>n&&typeof n==='object'&&n.kids?[n,...n.kids.flatMap(flatten)]:[],find=(n,id)=>flatten(n).find(n=>n.attrs.id?.[0]===id);
const label=n=>flatten(n).flatMap(n=>n.kids.filter(k=>typeof k==='string')).join('');
const ui=realUi(element,fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8'));
assert.equal(ui.U.shortAction,64,'Short row buttons keep the width Show had before');
const main=fs.readFileSync(new URL('../src/features/settings/main.js',import.meta.url),'utf8').replace(/^import .*\r?\n/gm,'').replace('export default class Settings','class Settings');
const played=[];
const context={...ui,View:class{},div:element,svg:element,h_flex:h,v_flex:v,sectionRow:(_t,el)=>el,settingsSectionRow:(_t,el)=>el,
  settingsSections:()=>[],window:()=>({platform:'windows'}),pluginIsEnabled:()=>true,uiButton:ui.button,telemetry:()=>null,playSound:k=>played.push(k)};
const Settings=vm.runInNewContext(main+'\nSettings',context),owner=new Settings();
owner.person={sounds:{enabled:true}};
const t=new Proxy({},{get:()=>'#123456'});
const width=(tree,id,text)=>{const b=find(tree,id);assert.ok(b,`${id} renders`);assert.equal(label(b),text);return b.attrs.w?.[0];};
const wrapper=owner.toggle(t,'busy',true,()=>assert.fail('Busy switch activated'),{enabled:false});
const busy=find(wrapper,'busy');
assert.equal(wrapper.attrs.opacity,undefined);assert.equal(busy.attrs.opacity[0],0.4);
assert.equal(busy.attrs.disabled[0],true);assert.ok(busy.attrs.cursor_default);assert.equal(busy.attrs.tab_stop[0],false);
assert.equal(busy.attrs.on_click,undefined);assert.equal(busy.attrs.on_key_down,undefined);
const alerts=owner.alerts(t);
for(const id of ['st-play-blocked','st-play-done'])assert.equal(width(alerts,id,'Play'),ui.U.shortAction,`${id} is as wide as Show`);
assert.deepEqual(played,[],'Rendering plays nothing');
owner.showData=false;assert.equal(width(owner.privacy(t),'st-telemetry-show','Show'),ui.U.shortAction,'Show keeps its width');
owner.showData=true;assert.equal(width(owner.privacy(t),'st-telemetry-show','Hide'),ui.U.shortAction,'Hide keeps the same width');
console.log('PASS: Play, Play, Show and Hide are U.shortAction (64) wide');
