// Real shared trigger/Popover composition; no native app or feature actions.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,svg,Popover,theme as t} from './support/choice-menu.mjs';
const {menuPopover,panelTitle}=await loadMod({modules:{'gpui-kit':{div:element,svg},'gpui-base':{Popover,Input:{}},'ui.js':'src/ui/ui.js'},entry:'export * from "./ui.js";'});
let rendering=false,allocations=0,controller;
const cx={notify(){assert.equal(rendering,false);},stop_propagation(){},focus_handle(){assert.equal(rendering,false);allocations++;return {focus(){}};}};
const owner={};
function view(key='one') {rendering=true;try{return menuPopover(t,{id:'proof',owner,key,trigger:panelTitle(t,{id:'title',label:'Git',icon:'git.svg',nativeMenu:true},()=>{}),
 create:()=>controller={init(_p,cx){this.handle=cx.focus_handle();this.handle.focus();},render(){return element().id('body');}}});}finally{rendering=false;}}
let v=view();assert.equal(allocations,0);assert.equal(v.attrs.open[0],false);assert.equal(v.attrs.trigger[0].attrs.on_click,undefined,'Native Popover is the only click owner');
v.attrs.on_open_change[0](true,cx);v=view();assert.equal(v.attrs.open[0],true);assert.equal(allocations,1);assert.equal(v.attrs.anchor[0],'top_left');assert.equal(v.attrs.content[0].attrs.pt[0],2,'Menu starts below the trigger after the shared MENU.gap, not at the pointer');assert.equal(v.attrs.trigger[0].attrs.bg[0],t.hover);
const old=controller;v.attrs.on_open_change[0](false,cx);assert.equal(view().attrs.open[0],false,'Same native trigger close remains closed through repaint');assert.equal(view().attrs.trigger[0].attrs.bg,undefined,'Closed focus cannot retain open fill');
v=view();v.attrs.on_open_change[0](true,cx);old.onDismiss(cx);assert.equal(view().attrs.open[0],true,'Obsolete controller cannot close a new opening');
controller.onDismiss(cx);assert.equal(view().attrs.open[0],false);
v=view();v.attrs.on_open_change[0](true,cx);assert.equal(view('new-scope').attrs.open[0],false,'Scope replacement retires the captured menu');
console.log('PASS shared anchored trigger toggle, outside/Escape owner, shared 2px gap, open-only fill, event-only handles and stale controller guards');
