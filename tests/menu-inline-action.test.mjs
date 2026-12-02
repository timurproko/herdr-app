import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,svg,Popover} from './support/choice-menu.mjs';
const {rolePillButton,itemHover}=await loadMod({modules:{'gpui-kit':{div:element,svg},'gpui-base':{Popover,Input:{}},'ui.js':'src/ui/ui.js'},entry:'export * from "./ui.js";'});
for(const t of [{surface:'#202024',selected:'#282830',foreground:'#eeeeee',input:'#55555b',border:'#303036'},{surface:'#ffffff',selected:'#dedee8',foreground:'#15151a',input:'#88888b',border:'#cccccc'}]){
 let clicks=0,stops=0;const cx={stop_propagation(){stops++;}};
 const b=rolePillButton(t,{id:'inline',label:'Start Crew',revealed:false,onClick(){clicks++;}});
 for(const height of ['h','min_h','max_h'])assert.equal(b.attrs[height][0],20,'Inline height leaves 4px above/below in a 28px row');
 assert.equal(b.attrs.px[0],6);assert.equal(b.attrs.text_size[0],11);
 assert.equal(b.attrs.opacity[0],0);assert.equal(b.attrs.tab_index[0],0,'Hover-only action remains a reachable native Tab target');
 const hover=b.attrs.hover[0](element()),focus=b.attrs.focus[0](element());
 assert.equal(hover.attrs.opacity[0],1);assert.deepEqual(focus.attrs,hover.attrs,'Keyboard focus reveals the same treatment as hover');
 assert.equal(hover.attrs.bg[0],itemHover(t,true));assert.notEqual(hover.attrs.bg[0],t.selected,'Independent target contrasts with its hovered parent');assert.notEqual(hover.attrs.bg[0],t.surface);
 b.mouse.left({},cx);b.attrs.on_click[0]({},cx);assert.equal(clicks,1);assert.equal(stops,2,'Neither press nor click reaches ordinary row launch');
 // Keyboard: focused Enter and Space each start the role exactly once and never reach the row/menu.
 const key=k=>b.attrs.on_key_down[0]({key:k,modifiers:{}},cx);
 key('enter');assert.equal(clicks,2);assert.equal(stops,3,'Focused Enter starts the role, not the row');
 key('space');assert.equal(clicks,3);assert.equal(stops,4,'Focused Space starts the role, not the row');
 key('a');key('escape');key('1');assert.equal(clicks,3);assert.equal(stops,4,'Other keys (Escape, number launch) still reach the menu');
 const off=rolePillButton(t,{id:'off',label:'Start Crew',enabled:false,onClick(){clicks++;}});assert.equal(off.attrs.tab_index[0],-1);assert.equal(off.attrs.hover,undefined);off.attrs.on_click[0]({},cx);off.attrs.on_key_down[0]({key:'enter',modifiers:{}},cx);assert.equal(clicks,3);
}
console.log('PASS inline role action distinct light/dark hover/focus, native Tab reveal, Enter/Space activation, disabled state and press/click/key isolation');
