import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';import {element,svg,Popover,find,words,nodes} from './support/choice-menu.mjs';
const {browser:b,cx}=await browserView({}, {}, {'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{new:element},InputState:{new:()=>({on(){},set_value(){},focus(){}})}}});
b.pane='p';b.capture={effectiveScale:1,refinementScale:1,monitor:{exact:false}};b.display={zoom:1,quality:'high'};
const t={foreground:'#fff',dim:'#888',hover:'#333',selected:'#444'},render=()=>b.displayMenu(t);
render().attrs.on_open_change[0](true,cx);let tree=render(),menu=find(tree,'browser-options-menu');
assert.equal(menu.attrs.w,undefined);assert.equal(menu.attrs.min_w[0],180);assert.equal(menu.attrs.max_w[0],360);assert.equal(menu.attrs.p[0],4);assert.equal(menu.attrs.gap[0],2);
const headings=menu.kids.filter(n=>['Zoom','Quality','Other'].includes(words(n).join('')));assert.equal(headings.length,3);for(const h of headings){assert.equal(h.attrs.h[0],30);assert.equal(h.attrs.px[0],8);assert.equal(h.attrs.pt[0],8);assert.equal(h.attrs.pb[0],4);}
assert.ok(menu.kids.indexOf(headings[2])<menu.kids.indexOf(find(tree,'browser-show-fps')));
for(const q of ['low','medium','high','max']){const row=find(tree,'browser-quality-'+q);assert.equal(row.attrs.h[0],28);assert.equal(row.attrs.px[0],8);assert.equal(row.kids.at(-1).attrs.size[0],14,'Every Quality reserves the same final check slot');}
const high=find(tree,'browser-quality-high');assert.ok(words(high.kids[0]).join(' ').includes('DPI unverified'));assert.ok(nodes(high.kids.at(-1)).some(n=>n.attrs?.asset?.[0]?.endsWith('check.svg')));assert.equal(high.kids.length,2,'No hint can follow the check');
const reserve=find(tree,'browser-quality-max').kids[0].kids[1].kids[0];assert.equal(words(reserve).join(''),'DPI unverified');assert.equal(reserve.attrs.opacity[0],0);
b.capture={effectiveScale:1.75,refinementScale:1,monitor:{exact:true}};tree=render();assert.equal(words(find(tree,'browser-quality-max').kids[0].kids[1].kids[0]).join(''),'DPI unverified','Reservation stays identical as the live cap changes');assert.ok(words(find(tree,'browser-quality-max')).join(' ').includes('1.75x cap'));
b.display.quality='max';tree=render();const selectedMax=find(tree,'browser-quality-max');assert.ok(words(selectedMax.kids[0]).join(' ').includes('1.75x cap'));assert.ok(nodes(selectedMax.kids.at(-1)).some(n=>n.attrs?.asset?.[0]?.endsWith('check.svg')));assert.equal(selectedMax.kids.length,2,'Selected Max hint remains before the same trailing check column');
assert.equal(find(tree,'browser-show-fps').kids.at(-1).attrs.size[0],14);assert.equal(find(tree,'browser-open-external').attrs.opacity[0],.4);
find(tree,'browser-options-menu').attrs.on_key_down[0]({key:'escape'},cx);assert.equal(b.options,null);
console.log('PASS Browser shared sections/rows, intrinsic bounded width reservation, Other actions and hint-before-reserved-check layout');
