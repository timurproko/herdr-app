// Shared settings-kit pickerTabs: the plain picker look and the opt-in underline strip.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,find,words} from './support/plugin-forms.mjs';
const U={control:28,field:32,font:13,meta:12,radius:6};
const {pickerTabs,ReorderDrag}=await loadMod({host:{settings:()=>({zoom:1})},modules:{
  'settings-kit.js':'src/ui/settings-kit.js',
  'panel-kit.js':{hintTable:(_t,rows)=>element().children(rows.flat())},
  'gpui-kit':{div:element,svg:element},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),HoverCard:{new:id=>element().id(id)},Popup:{new:id=>element().id(id)}},
  'ui.js':{U,subtleActionFill:t=>t.focusFill,...Object.fromEntries(['button','control','spinner','itemHover','description','dropdown','menuRow','collapsible'].map(key=>[key,element])),menuSurface:(_t,e)=>e},
},entry:"export {pickerTabs} from './settings-kit.js';export {ReorderDrag} from './reorder.js';"});
const t={foreground:'#fff',muted:'#aaa',hover:'#333',border:'#444',accent:'#4af',ansi3:'#fc3',focusFill:'#222'};
const cx={stop_propagation(){}},picks=[];
const options=[['a','first@example.test'],['b','a.very.long.address.that.must.truncate@example.test',{note:'Sign-in required'}],['c','third@example.test']];

// Plain (Settings' picker categories): unchanged look, no strip, no hairline, no focus stops.
const plain=pickerTabs(t,'plain',options.map(([v,l])=>[v,l]),'a',v=>picks.push(v));
assert.equal(plain.attrs.border_b_1,undefined);assert.equal(plain.attrs.id,undefined);
assert.deepEqual(plain.kids.map(k=>k.attrs.id[0]),['plain-a','plain-b','plain-c']);
assert.ok(plain.kids[0].attrs.font_semibold);assert.equal(plain.kids[0].attrs.tab_index,undefined,'The plain style keeps its existing behavior');
assert.equal(plain.kids[0].attrs.text_size[0],U.meta);

// Underline: one strip over a hairline, the chosen tab underlined in the accent.
const strip=pickerTabs(t,'tabs',options,'a',(v,cx)=>picks.push(v),true,{underline:true,maxWidth:180});
assert.ok(strip.attrs.border_b_1);assert.equal(strip.attrs.border_color[0],t.border);assert.ok(strip.attrs.w_full);
const row=find(strip,'tabs-strip');assert.ok(row.attrs.overflow_x_scrollbar,'Many or long tabs scroll sideways, never wrap');assert.ok(row.attrs.min_w);
const [a,b,c]=['a','b','c'].map(v=>find(strip,`tabs-${v}`));
assert.equal(a.attrs.border_color[0],t.accent);assert.equal(b.attrs.border_color[0],'#00000000');assert.ok(a.attrs.border_b_2);
assert.equal(a.attrs.text_color[0],t.foreground);assert.equal(b.attrs.text_color[0],t.muted);assert.ok(a.attrs.font_medium);
for(const tab of [a,b,c]){
  assert.equal(tab.attrs.max_w[0],180,'Each tab stops at the maximum width');assert.ok(tab.attrs.flex_none);
  assert.equal(tab.attrs.tab_index[0],0,'Every tab is a keyboard stop');assert.equal(tab.attrs.role[0],'button','The button role turns Enter/Space into a click');
  assert.ok(tab.attrs.focus,'Keyboard focus is visible');
}
assert.ok(find(strip,'tabs-b-label').attrs.truncate,'Long labels truncate');assert.ok(find(strip,'tabs-b-label').attrs.whitespace_nowrap);
assert.equal(a.attrs.tooltip[0],'first@example.test','The full label is the tooltip');
assert.equal(b.attrs.tooltip[0],'a.very.long.address.that.must.truncate@example.test: Sign-in required','A note says why in the tooltip');
assert.match(b.attrs.accessibility_label[0],/Sign-in required/);assert.match(a.attrs.accessibility_label[0],/, shown$/);
assert.ok(find(strip,'tabs-b-note'),'A noted tab carries a small dot');assert.equal(find(strip,'tabs-a-note'),undefined);
assert.equal(find(strip,'tabs-b-note').attrs.bg[0],t.ansi3);
assert.deepEqual(words(strip),options.map(o=>o[1]));
{ // A press in the strip, its scrollbar included, never reaches a draggable parent.
  const [button,handler]=strip.attrs.on_mouse_down;let stopped=0;
  assert.equal(button,'left');handler({},{stop_propagation(){stopped++;}});assert.equal(stopped,1);
}
picks.length=0;b.attrs.on_click[0]({},cx);a.attrs.on_click[0]({},cx);assert.deepEqual(picks,['b'],'Choosing the shown tab again does nothing');
{ // A lone option: same slot and hairline, bright, but no underline and nothing to press.
  const lone=pickerTabs(t,'lone',[['a','only@example.test']],'a',v=>picks.push(v),true,{underline:true}),tab=find(lone,'lone-a');
  assert.ok(lone.attrs.border_b_1,'The hairline stays');assert.equal(tab.attrs.h[0],32,'Same height as several tabs');
  assert.equal(tab.attrs.border_color[0],'#00000000','No accent underline');assert.equal(tab.attrs.text_color[0],t.foreground);assert.ok(tab.attrs.font_medium);
  for(const key of ['on_click','tab_index','role','hover','focus','cursor_pointer'])assert.equal(tab.attrs[key],undefined,`A lone option has no ${key}`);
  assert.equal(tab.attrs.tooltip[0],'only@example.test','A long label still shows in full on its tooltip');
}
const off=pickerTabs(t,'off',options,'a',v=>picks.push(v),false,{underline:true});
assert.equal(find(off,'off-b').attrs.on_click,undefined,'A disabled tab cannot be chosen');assert.equal(find(off,'off-b').attrs.tab_index,undefined);assert.equal(find(off,'off-b').attrs.opacity[0],0.4);

{ // Opt-in sideways reorder with the shared strip drag (reorder.js), apart from any card drag.
  const timers=[];const cx={notify(){},stop_propagation(){},timer:{after:(ms,fn)=>timers.push(fn)}};
  const drag=new ReorderDrag({variant:'strip'}),moves=[],chosen=[],revealed=[];
  const scroll={offset:()=>({x:40,y:0}),viewport_size:()=>({width:200,height:32}),content_size:()=>({width:600,height:32}),scroll_to_item:i=>revealed.push(i)};
  let opts=options;
  const render=(value='a')=>pickerTabs(t,'acc',opts,value,v=>chosen.push(v),true,{underline:true,reorder:{drag,onMove:(order,cx)=>moves.push(order),scroll,scale:1,preview:v=>({label:`chip ${v}`})}});
  const at=(x,w=100)=>({position:{x,y:10},local_position:{x:x%w,y:10},bounds:{x:0,y:0,width:w,height:32}});
  let strip=render();
  assert.equal(strip.attrs.on_mouse_down[0],'left','The strip still keeps presses to itself, so the card never drags from a tab');
  const tab=v=>find(strip,`acc-${v}`);
  // A press without movement is a click: it selects and saves no order.
  tab('b').attrs.on_mouse_down[1](at(150),cx);strip=render();
  strip.attrs.on_mouse_up[1]({},cx);tab('b').attrs.on_click[0]({},cx);
  assert.deepEqual(chosen,['b']);assert.deepEqual(moves,[]);
  // Press c, move over a's left half: drop line before a, then release saves [c,a,b].
  strip=render();tab('c').attrs.on_mouse_down[1](at(250),cx);strip=render();
  tab('a').attrs.on_mouse_move[0](at(20),cx);strip=render();
  assert.ok(drag.active,'The drag starts past the threshold');assert.equal(tab('a').attrs.tooltip,undefined,'No tooltips while dragging');
  assert.ok(find(tab('a'),'acc-drop-line'),'The drop line marks the slot, in the card drag\'s accent');assert.equal(find(tab('a'),'acc-drop-line').attrs.bg[0],t.accent);
  assert.equal(find(tab('b'),'acc-drop-line'),undefined);
  assert.equal(tab('c').attrs.opacity[0],0.45,'The dragged tab dims');
  strip.attrs.on_mouse_move[0](at(20),cx);strip=render();assert.ok(find(strip,'acc-drag-preview'),'A chip follows the pointer');
  strip.attrs.on_mouse_up[1]({},cx);
  assert.deepEqual(moves,[['c','a','b']]);
  chosen.length=0;tab('c').attrs.on_click[0]({},cx);assert.deepEqual(chosen,[],'The release that ends a drag never selects');
  // Leaving the strip cancels without saving; so does a press elsewhere.
  moves.length=0;strip=render();tab('a').attrs.on_mouse_down[1](at(20),cx);strip=render();tab('c').attrs.on_mouse_move[0](at(290),cx);
  strip=render();strip.attrs.on_hover[0](false,cx);assert.equal(drag.current,null);strip=render();strip.attrs.on_mouse_up[1]({},cx);assert.deepEqual(moves,[]);
  tab('a').attrs.on_mouse_down[1](at(20),cx);strip=render();tab('c').attrs.on_mouse_move[0](at(290),cx);strip=render();
  strip.attrs.on_mouse_down_out[0]({},cx);assert.equal(drag.current,null,'A press elsewhere cancels');
  // Near the right edge of an overflowing strip, each tick reveals one more tab and moves the slot.
  strip=render();tab('a').attrs.on_mouse_down[1](at(20),cx);strip=render();tab('b').attrs.on_mouse_move[0](at(130),cx);strip=render();
  assert.equal(drag.target,1);timers.length=0;
  strip.attrs.on_mouse_move[0]({position:{x:198,y:10},local_position:{x:198,y:10},bounds:{x:0,y:0,width:200,height:32}},cx);
  assert.deepEqual(revealed,[1]);assert.equal(drag.target,2);timers.shift()(cx);assert.deepEqual(revealed,[1,2]);assert.equal(drag.target,3);
  timers.shift()?.(cx);assert.equal(drag.target,3,'It stops at the end');drag.reset();timers.length=0;
  // A refresh replaces the accounts mid-drag: the slot keeps its tab, or the drop is cancelled.
  moves.length=0;strip=render();tab('c').attrs.on_mouse_down[1](at(250),cx);strip=render();tab('b').attrs.on_mouse_move[0](at(120),cx);
  opts=[['n','new@example.test'],...options];strip=render();strip.attrs.on_mouse_up[1]({},cx);
  assert.deepEqual(moves,[['n','a','c','b']],'Dropped before the same tab (b) after a new account appeared');
  moves.length=0;opts=options;strip=render();tab('c').attrs.on_mouse_down[1](at(250),cx);strip=render();tab('b').attrs.on_mouse_move[0](at(120),cx);
  opts=options.filter(([v])=>v!=='b');strip=render();strip.attrs.on_mouse_up[1]({},cx);assert.deepEqual(moves,[],'The slot\'s tab vanished: nothing is saved');
  // One drag shared by two strips: the other strip ignores this one's gesture.
  opts=options;strip=render();tab('a').attrs.on_mouse_down[1](at(20),cx);
  const other=pickerTabs(t,'other',[['x','x@example.test'],['y','y@example.test']],'x',()=>{},true,{underline:true,reorder:{drag,onMove:o=>moves.push(o)}});
  assert.equal(find(other,'other-x').attrs.opacity[0],1);other.attrs.on_mouse_up[1]({},cx);assert.ok(drag.current,'Another strip\'s release does not end this gesture');drag.reset();
  // One account, or no binding: unchanged.
  const lone=pickerTabs(t,'lone2',[['a','only@example.test']],'a',()=>{},true,{underline:true,reorder:{drag,onMove(){}}});
  assert.equal(find(lone,'lone2-a').attrs.on_mouse_down,undefined,'Nothing to drag with one account');assert.equal(lone.attrs.on_mouse_up,undefined);
}
console.log('PASS: shared pickerTabs keeps the plain look and adds the underline strip: accent underline, hairline, truncation with tooltip, sideways scroll, keyboard stops and notes, and an opt-in sideways tab reorder (threshold, click, drop line, chip, cancel, edge scroll, list change mid-drag)');
