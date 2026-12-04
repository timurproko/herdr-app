import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';import {element,svg,Popover,find,words,nodes} from './support/choice-menu.mjs';
const {browser:b,cx}=await browserView({}, {}, {'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{new:element},InputState:{new:()=>({on(){},set_value(){},focus(){}})}}});
b.pane='p';b.capture={effectiveScale:1,refinementScale:1,monitor:{exact:false}};b.display={zoom:1,quality:'high'};
const t={foreground:'#fff',dim:'#888',hover:'#333',selected:'#444'},render=()=>b.displayMenu(t);
render().attrs.on_open_change[0](true,cx);let tree=render(),menu=find(tree,'browser-options-menu');
assert.equal(menu.attrs.w,undefined);assert.equal(menu.attrs.min_w[0],180);assert.equal(menu.attrs.max_w[0],360);assert.equal(menu.attrs.p[0],4);assert.equal(menu.attrs.gap[0],2);
const headings=menu.kids.filter(n=>['Zoom','Quality','Other'].includes(words(n).join('')));assert.equal(headings.length,3);for(const h of headings){assert.equal(h.attrs.h[0],30);assert.equal(h.attrs.px[0],8);assert.equal(h.attrs.pt[0],8);assert.equal(h.attrs.pb[0],4);}
assert.equal(menu.kids[0],find(tree,'browser-bookmark'),'Primary bookmark action is first');
const separator=find(tree,'browser-bookmark-separator');assert.equal(menu.kids[1],separator);assert.equal(separator.attrs.h[0],17);assert.equal(separator.attrs.px[0],8,'Exact Spaces compact divider');assert.equal(separator.kids[0].attrs.h[0],1);
assert.ok(nodes(menu.kids[0]).some(n=>n.attrs?.asset?.[0]==='mods/custom-workspace-chrome/star.svg'));
assert.equal(menu.kids[2],headings[0]);assert.ok(menu.kids.indexOf(headings[2])<menu.kids.indexOf(find(tree,'browser-show-fps')));
assert.deepEqual(menu.kids.slice(menu.kids.indexOf(headings[2])+1).map(n=>n.attrs.id[0]),['browser-show-fps','browser-open-external']);
assert.equal(b.options.at,undefined);menu.attrs.on_key_down[0]({key:'home'},cx);assert.equal(b.options.at,0);menu.attrs.on_key_down[0]({key:'down'},cx);assert.equal(b.options.at,1,'Keyboard advances in visible row order');menu.attrs.on_key_down[0]({key:'end'},cx);assert.equal(b.options.at,6);
for(const q of ['low','medium','high','max']){const row=find(tree,'browser-quality-'+q);assert.equal(row.attrs.h[0],28);assert.equal(row.attrs.px[0],8);assert.equal(row.kids.at(-1).attrs.size[0],14,'Every Quality reserves the same final check slot');}
const high=find(tree,'browser-quality-high');assert.deepEqual(words(high),['High']);assert.ok(nodes(high.kids.at(-1)).some(n=>n.attrs?.asset?.[0]?.endsWith('check.svg')));assert.equal(high.kids.length,2,'Label and trailing check only');
for(const q of ['low','medium','high','max'])assert.deepEqual(words(find(tree,'browser-quality-'+q)),[q[0].toUpperCase()+q.slice(1)],'No visible or hidden DPI/cap hint');
b.capture={effectiveScale:1.75,refinementScale:1,monitor:{exact:true}};tree=render();assert.deepEqual(words(find(tree,'browser-quality-max')),['Max'],'A live cap changes no row text');
b.display.quality='max';tree=render();const selectedMax=find(tree,'browser-quality-max');assert.deepEqual(words(selectedMax),['Max']);assert.ok(nodes(selectedMax.kids.at(-1)).some(n=>n.attrs?.asset?.[0]?.endsWith('check.svg')));assert.equal(selectedMax.kids.length,2);
b.state='starting';tree=render();for(const q of ['low','medium','high','max'])assert.equal(find(tree,'browser-quality-'+q).attrs.opacity[0],.4,'Unavailable controls disable rather than append a hint');b.state='ready';tree=render();assert.equal(b.capture.effectiveScale,1.75,'Underlying capture/capability facts remain unchanged');
assert.equal(find(tree,'browser-show-fps').kids.at(-1).attrs.size[0],14);assert.equal(find(tree,'browser-open-external').attrs.opacity[0],.4);
find(tree,'browser-options-menu').attrs.on_key_down[0]({key:'escape'},cx);assert.equal(b.options,null);
b.options=null;b.url='about:blank';b.state='blank';b.frame=null;b.starting=false;b.pageLoading=false;b.error=null;b.bookmarkError=null;tree=b.render(cx);assert.equal(find(tree,'browser-message'),undefined,'A genuinely empty unstarted pane shows no readiness message');assert.equal(find(tree,'browser-notice'),undefined);
b.state='error';b.error='Genuine launch failure';tree=b.render(cx);assert.equal(words(tree).filter(w=>w==='Genuine launch failure').length,1,'Real launch failure has one Browser error surface');
console.log('PASS Browser shared sections/rows, intrinsic bounded width reservation, Other actions and label-only Quality with reserved checks and unchanged availability');
