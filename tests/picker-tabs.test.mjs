// Shared settings-kit pickerTabs: the plain picker look and the opt-in underline strip.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {element,find,words} from './support/plugin-forms.mjs';
const nodes=n=>n&&typeof n==='object'?[n,...(n.kids??[]).flatMap(nodes)]:[];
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
  const render=(value='a')=>pickerTabs(t,'acc',opts,value,v=>chosen.push(v),true,{underline:true,reorder:{drag,onMove:(order,cx)=>moves.push(order),scroll,scale:1}});
  const at=(x,w=100)=>({pressed_button:'left',position:{x,y:10},local_position:{x:x%w,y:10},bounds:{x:0,y:0,width:w,height:32}});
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
  strip.attrs.on_mouse_move[0](at(20),cx);strip=render();
  assert.equal(nodes(strip).some(n=>/drag|preview|return/.test(n.attrs?.id?.[0]??'')),false,'No chip under the pointer: it would cover the next tab');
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
  strip.attrs.on_mouse_move[0]({pressed_button:'left',position:{x:198,y:10},local_position:{x:198,y:10},bounds:{x:0,y:0,width:200,height:32}},cx);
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
{ // Drag feedback of the draggable strip: tooltips, drop line in the gap, room at the ends, cursor.
  const cx={notify(){},stop_propagation(){},timer:{after(){}}};
  const at=(x,w=100)=>({pressed_button:'left',position:{x,y:10},local_position:{x:x%w,y:10},bounds:{x:0,y:0,width:w,height:32}});
  const four=[['a','first@example.test'],['b','second@example.test',{note:'Sign-in required'}],['c','third@example.test'],['d','fourth@example.test']];
  for(const platform of ['windows','macos',undefined]){
    const drag=new ReorderDrag({variant:'strip',platform}),render=()=>pickerTabs(t,'fb',four,'a',()=>{},true,{underline:true,maxWidth:180,reorder:{drag,onMove(){},scale:1}});
    let strip=render();const tab=v=>find(strip,`fb-${v}`),row=()=>find(strip,'fb-strip');
    // Idle: a plain draggable tab has no tooltip (it only repeated the label); a noted one keeps it.
    assert.equal(tab('a').attrs.tooltip,undefined,'No tooltip that repeats the label');assert.equal(tab('b').attrs.tooltip[0],'second@example.test: Sign-in required','A note keeps its tooltip');
    assert.match(tab('a').attrs.accessibility_label[0],/first@example\.test, shown/,'Accessibility labels stay');
    // A label measured at its cap is cut off: its tooltip says it in full; one that fits has none.
    const label=find(strip,'fb-c-label'),cut=label.attrs.on_size_change[0];let notified=0;
    cut({width:180,height:16},{notify(){notified++;}});strip=render();assert.equal(tab('c').attrs.tooltip[0],'third@example.test','A cut-off label shows in full');assert.equal(notified,1);
    find(strip,'fb-c-label').attrs.on_size_change[0]({width:120,height:16},{notify(){notified++;}});strip=render();assert.equal(tab('c').attrs.tooltip,undefined,'A label that fits again has no tooltip');
    // Room at the ends: the scroller sits in a room reaching 8px into the card's padding (the native
    // scrollbar wrapper clips to it) and pads its tabs back by 8px, so labels and hairline stay put.
    const room=()=>find(strip,'fb-room'),geometry=()=>({room:room().attrs.mx,px:row().attrs.px,gap:row().attrs.gap,w:row().attrs.w_full,flex:strip.attrs.flex_col,border:strip.attrs.border_b_1});
    const idle=geometry();
    assert.deepEqual(room().attrs.mx,[-8]);assert.ok(room().kids.includes(row()),'The scroller fills the room');assert.equal(row().attrs.mx,undefined);
    assert.deepEqual(row().attrs.px,[8]);assert.deepEqual(row().attrs.gap,[20]);assert.ok(row().attrs.w_full);assert.ok(strip.attrs.flex_col);assert.ok(strip.attrs.border_b_1,'The hairline stays on the strip, not the room');
    // Idle cursor: the pointing hand on every tab, no drag hand on the strip.
    for(const v of ['a','b','c','d'])assert.ok(tab(v).attrs.cursor_pointer,'Tabs are clickable: the pointing hand');
    for(const k of ['cursor_grab','cursor_grabbing','cursor_pointer']){assert.equal(strip.attrs[k],undefined);assert.equal(room().attrs[k],undefined,'No drag hand on the room at rest');}
    const line=()=>['a','b','c','d'].map(v=>find(tab(v),'fb-drop-line')).find(Boolean);
    const press=(v,x)=>{tab(v).attrs.on_mouse_down[1](at(x),cx);strip=render();};
    const over=(v,x)=>{tab(v).attrs.on_mouse_move[0](at(x),cx);strip=render();};
    // Before the first tab: just outside its label (inside the strip's room), never clipped.
    press('c',250);over('a',220);
    assert.deepEqual(line().attrs.left,[-5],'Before the first: 5px outside the label');assert.equal(line().attrs.right,undefined);
    assert.deepEqual(geometry(),idle,'No layout shift while dragging');
    // Held cursor: the hand stays over the room (gaps and ends) and every tab; Windows has only the
    // pointing hand. The surface that tracks hover is never restyled (that would cancel the drag).
    const held=platform==='windows'?'cursor_pointer':'cursor_grabbing';
    assert.ok(room().attrs[held],`The room keeps the ${held} hand while dragging`);
    for(const k of ['cursor_grab','cursor_grabbing','cursor_pointer'])assert.equal(strip.attrs[k],undefined,'The hover-tracking surface keeps its style');
    for(const v of ['a','b','c','d'])assert.ok(tab(v).attrs[held],`Tab ${v} keeps the ${held} hand while dragging`);
    if(platform!=='windows')assert.equal(room().attrs.cursor_pointer,undefined);
    drag.reset();strip=render();
    // Between two tabs: the middle of the 20px gap (the line is 2px), the same from either side.
    press('a',20);over('c',220);const fromLeft=line();
    assert.equal(find(tab('c'),'fb-drop-line'),fromLeft,'Slot 2 is drawn on c');assert.deepEqual(fromLeft.attrs.left,[-11],'Centred in the gap: -(20/2 + 1)');
    drag.reset();strip=render();press('d',350);over('b',180);const fromRight=line();
    assert.equal(find(tab('c'),'fb-drop-line'),fromRight,'The same gap from the right');assert.deepEqual(fromRight.attrs.left,fromLeft.attrs.left);
    assert.deepEqual(fromRight.attrs.top,fromLeft.attrs.top);assert.deepEqual(fromRight.attrs.w,[2]);
    drag.reset();strip=render();
    // After the last tab: 5px outside its label, on its right.
    press('a',20);over('d',380);
    assert.ok(find(tab('d'),'fb-drop-line'));assert.deepEqual(line().attrs.right,[-5],'After the last: 5px outside the label');assert.equal(line().attrs.left,undefined);
    drag.reset();
  }
  // Without a drag binding the strip keeps its full width and no room.
  const still=pickerTabs(t,'still',four,'a',()=>{},true,{underline:true});
  assert.ok(find(still,'still-strip').attrs.w_full);assert.equal(find(still,'still-room'),undefined);assert.equal(find(still,'still-strip').attrs.px,undefined);assert.equal(still.attrs.flex_col,undefined);
  assert.equal(find(still,'still-a').attrs.tooltip[0],'first@example.test','A strip without reorder keeps its tooltips');
}
console.log('PASS: shared pickerTabs keeps the plain look and adds the underline strip: accent underline, hairline, truncation with tooltip, sideways scroll, keyboard stops and notes, and an opt-in sideways tab reorder (threshold, click, drop line, cancel, edge scroll, list change mid-drag), with no chip, tooltips only for a note or a cut-off label, the drop line centred in the gap and outside the end labels without a layout shift, and the shared drag hand');
