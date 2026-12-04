// Isolated replay of legacy integration assertions: no broad integration runner.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realUi} from './support/panel-kit.mjs';
function element(asset) {
 const node={kind:asset?'svg':'div',style:asset?{asset:[asset]}:{},kids:[],events:{}};let p;
 return p=new Proxy(node,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?child=>{n.kids.push(child);return p;}:k==='children'?children=>{n.kids.push(...children);return p;}:k==='hover'?fn=>{n.hoverStyle=element();fn(n.hoverStyle);return p;}:String(k).startsWith('on_')?(...args)=>{n.events[k]=args.at(-1);return p;}:(...args)=>{n.style[k]=args;return p;}});
}
const ui=realUi(element),t={foreground:'#eeeeee',dim:'#888888',muted:'#aaaaaa',selected:'#404040',input:'#666666',hover:'#2e2e2e'},find=(node,id)=>node?.style?.id?.[0]===id?node:node?.kids?.map(child=>find(child,id)).find(Boolean);
let calls=0;const cx={stop_propagation(){}},tool=(id,large=false,enabled=true)=>ui.iconButton(t,{id,large,enabled,icon:'mods/custom-pane/close.svg',label:id,onClick(){calls++;}});
const files=tool('files-close'),pane=tool('ph-x-p0'),plus=tool('tab-new',true),close=tool('close-tb0');
for(const node of [files,pane,plus,close]) {
 const id=node.style.id[0],paint=find(node,id+'-hover');
 assert.equal(node.kids.at(-1).style.asset[0],'mods/custom-pane/close.svg');assert.equal(node.kids.at(-1).style.size[0],14);
 assert.equal(paint.hoverStyle.style.bg[0],`${t.foreground}0a`);assert.equal(paint.style.size[0],24);assert.equal(paint.style.rounded[0],4);
 assert.equal(node.hoverStyle.style.bg,undefined,'Legacy assertions must inspect paint, not the transparent action target');
}
assert.equal(plus.style.size[0],28);assert.equal(close.style.size[0],24);assert.deepEqual(find(plus,'tab-new-hover').hoverStyle.style.bg,find(close,'close-tb0-hover').hoverStyle.style.bg);
const hidden=tool('files-close',false,false);assert.equal(hidden.style.cursor_pointer,undefined);hidden.events.on_click({},cx);assert.equal(calls,0);files.events.on_click({},cx);assert.equal(calls,1);
const refresh=ui.refreshButton(t,{id:'usage-refresh',icon:'refresh',onClick(){},busy:false});assert.equal(find(refresh,'usage-refresh-hover').hoverStyle.style.bg[0],t.hover);
const pin=ui.iconActionChrome(t,element().id('pin').size(28),{id:'pin',pressed:true});const paint=find(pin,'pin-hover');
assert.equal(paint.style.bg[0],t.selected);assert.equal(paint.style.border_color[0],t.input);assert.notEqual(paint.hoverStyle.style.bg[0],paint.style.bg[0]);
const legacy=fs.readFileSync(new URL('./regression/test.mjs',import.meta.url),'utf8');
assert.doesNotMatch(legacy,/byId\('(files-close|usage-refresh|ph-x-p0)'\)\.hoverStyle\.style\.bg/);
assert.doesNotMatch(legacy,/byId\('(files-close|ph-x-p0)'\)\.kids\[0\]\.style\.asset/);
assert.doesNotMatch(legacy,/(?:plus|close|pressedPin)\.hoverStyle\.style\.bg/);
console.log('PASS isolated legacy Files/Usage/tab/pane glyph, fill, border, size, hidden-target and pressed-state assertions inspect shared paint without running the integration suite');
