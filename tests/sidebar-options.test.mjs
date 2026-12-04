import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {GroupDisclosure} from '../src/shared/group-disclosure.js';
import {element,svg,Popover,nodes,find,words} from './support/choice-menu.mjs';
import {t} from './support/git-row.mjs';

const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
const key='custom.agents.groups.disclosure',a=new GroupDisclosure(storage,{key});
a.setAll(false);const old=values.get(key);a.setAll(true);const latest=values.get(key);
values.set(key,old);a.sync();assert.equal(a.collapsed,true,'Old frame cannot undo bulk action');
values.set(key,latest);const b=new GroupDisclosure(storage,{key});b.toggle('sp-Project');a.sync();assert.equal(a.has('sp-Project'),false);
assert.equal(a.has('sp-project'),true,'Rendered group identities retain case');
b.setAll(false);b.setAll(true);a.sync();assert.equal(a.collapsed,true);assert.equal(a.has('sp-Project'),true,'Newer ABA bulk save clears exceptions');
assert.equal(new GroupDisclosure(storage,{key}).collapsed,true);
a.storage={getItem:()=>null,setItem:()=>{throw Error('refused');}};a.setAll(false);a.sync();assert.equal(a.collapsed,false);
values.clear();
let sort='grouped',width=268,list=[['t1','Project',false],['pc2/t2','Remote',false],['t3','Pinned',true]].map(([address,space_name,pinned],seq)=>({address,space_name,space:space_name,pane:address,status:'idle',pinned,seq,title:address}));
const order=[],writes=[];const cx={focus_handle:()=>({focus(){}}),timer:{every(){},after:(_ms,fn)=>fn()},notify(){},stop_propagation(){}};
const {Main,optionsPopover}=await loadMod({mod:'custom-agents',globals:{localStorage:storage,window:{viewport_size:()=>({height:300})}},host:{agents:()=>list,terminals:()=>[{address:'kid',parent:'t1',state:'live',status:'idle'}],panes:()=>[],focused:()=>null,
  spaces:()=>list.map(a=>({id:a.space,name:a.space_name,named:true})),theme:()=>t,settings:()=>({zoom:1}),shared:()=>sort,
  setShared:(key,value)=>{writes.push([key,value]);sort=value;},setAgentOrder:value=>order.splice(0,order.length,...value),props:()=>({}),layout:()=>({id:'sidebar',size:{px:width}}),
  run:()=>{throw Error('Menu cannot navigate');},openOverlay:()=>{throw Error('No overlay menu');}},modules:{
  'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{}},
  'plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[]},'program-icon.js':{programIcon:element},'directory.js':{paneDirectory:()=>({})},
  'sidebar-scroll.js':{sidebarScroll:(_v,_id,_t,rows)=>element().children(rows)}},entry:'export {default as Main} from "./main.js";export {optionsPopover} from "./panel-kit.js";'});
let panel=new Main();panel.init({},cx);
const render=()=>panel.render(cx),open=()=>{find(render(),'agents-options-popup').attrs.on_open_change[0](true,cx);return render();};
for(const mode of ['grouped','priority']) {
  sort=mode;panel.groupFolds.setAll(false);render();const before=[...order];
  let tree=open();assert.equal(words(find(tree,'agents-options-disclosure')).join(''),'Collapse all');
  const choose=find(tree,'agents-options-disclosure');choose.attrs.on_click[0]({},cx);const revision=panel.groupFolds.revision;
  choose.attrs.on_click[0]({},cx);assert.equal(panel.groupFolds.revision,revision,'Retained callback applies once');
  tree=render();assert.equal(panel.options,null);assert.ok(panel.groupIds.every(id=>panel.groupFolds.has(id)));assert.deepEqual(order,before);
  assert.ok(!find(tree,'ag-t1'));assert.ok(!panel.folded.has('t1'),'Bulk groups do not fold sub-agents');
  const id=panel.groupIds.find(id=>id!=='pinned');find(tree,id).attrs.on_click[0]({},cx);assert.equal(panel.groupFolds.has(id),false);
  tree=open();assert.equal(words(find(tree,'agents-options-disclosure')).join(''),'Expand all');find(tree,'agents-options-disclosure').attrs.on_click[0]({},cx);
  assert.equal(panel.groupFolds.collapsed,false);assert.equal(panel.groupFolds.exceptions.size,0);
  panel.groupFolds.toggle(id);panel=new Main();panel.init({},cx);render();assert.equal(panel.groupFolds.has(id),true,'Recreation restores individual choice');panel.groupFolds.setAll(false);
}
let tree=open();find(tree,'agents-options-priority').attrs.on_click[0]({},cx);assert.equal(sort,'priority');assert.equal(panel.options,null);
tree=open();const stale=find(tree,'agents-options-grouped');list=[];render();stale.attrs.on_click[0]({},cx);assert.equal(sort,'priority','Retired group snapshot cannot act');
tree=open();assert.ok(!find(tree,'agents-options-disclosure'),'Empty pane has no bulk action');find(tree,'agents-options-grouped').attrs.on_click[0]({},cx);assert.equal(sort,'grouped');
assert.equal(writes.length,2);
console.log('PASS Agents shared revision policy, single-use bulk actions, Priority/Space/Pinned, independent toggles, unchanged navigation/sub-agents, recreation, stale and empty menus');

// The same production shell drives all three. Native pointer execution is covered
// separately; here inspect ownership, callbacks, row geometry and focus ordering.
for(const id of ['spaces-options','agents-options','git-options']) {
  const state={},queue=[];let current='source',allowed=true,actions=0,focus=0;
  let notifications=0;
  const eventCx={notify(){notifications++;},stop_propagation(){},timer:{after:(_ms,fn)=>queue.push(fn)}};
  const build=()=>optionsPopover(t,{id,triggerId:id+'-trigger',label:id,state,key:current,currentKey:()=>current,canOpen:()=>allowed,
    triggerFocus:{focus(){focus++;}},rows:[{id:'choice',label:'Choice',icon:'fixture.svg',available:true,selected:true,heading:'Section'}],onChoose:()=>actions++});
  const popup=tree=>nodes(tree).find(node=>node.attrs?.on_open_change);
  let tree=build(),trigger=find(tree,id+'-trigger');assert.equal(trigger.attrs.on_click,undefined,'No competing click-to-toggle handler');
  const beforeHover=notifications;trigger.attrs.on_hover[0](true,eventCx);trigger.attrs.on_hover[0](true,eventCx);tree=build();
  assert.equal(notifications,beforeHover+1,'Wrapper paint requests one change-only notification on pointer entry, never a frame loop');
  assert.notEqual(find(tree,id+'-trigger-hover').attrs.bg[0],'#00000000');
  find(tree,id+'-trigger').attrs.on_hover[0](false,eventCx);tree=build();assert.equal(find(tree,id+'-trigger-hover').attrs.bg[0],'#00000000','Pointer exit clears detached paint even if focus remains');
  assert.equal(notifications,beforeHover+2);
  assert.equal(popup(tree).attrs.anchor[0],'top_right');assert.equal(popup(tree).attrs.overlay_closable[0],true);
  popup(tree).attrs.on_open_change[0](true,eventCx);tree=build();const row=find(tree,id+'-choice'),menu=find(tree,id+'-menu');
  assert.equal(menu.attrs.w,undefined,'Options size to content, never the sidebar or a fixed 240px');
  assert.equal(menu.attrs.min_w[0],180);assert.equal(menu.attrs.max_w[0],360);assert.equal(menu.attrs.gap[0],2);
  assert.equal(menu.attrs.rounded[0],8);assert.ok(menu.attrs.font_normal,'Menu never inherits a bold header');assert.equal(menu.attrs.text_color[0],t.foreground);assert.equal(row.attrs.h[0],28);
  assert.equal(row.attrs.px[0],8);assert.equal(row.attrs.rounded[0],6);
  assert.equal(row.attrs.hover[0](element()).attrs.bg[0],t.selected,'Standard native menu selection token, not faint chrome hover');
  const paint=find(tree,id+'-trigger-hover');assert.equal(paint.attrs.bg[0],paint.attrs.hover[0](element()).attrs.bg[0],'Open menu keeps only its shared inset paint pressed');assert.equal(find(tree,id+'-trigger').attrs.bg,undefined,'Open state cannot restore the larger target fill');
  assert.equal(find(tree,id+'-trigger').attrs.focus,undefined,'Returned keyboard focus must not leave a pressed fill');
  row.attrs.on_hover[0](true,eventCx);tree=build();assert.equal(find(tree,id+'-choice').attrs.bg,undefined,'Pointer selection uses native hover, not a sticky keyboard fill');
  find(tree,id+'-menu').attrs.on_key_down[0]({key:'down'},eventCx);tree=build();assert.equal(find(tree,id+'-choice').attrs.bg[0],t.selected,'Keyboard and pointer use the same menu fill');
  find(tree,id+'-choice').attrs.on_hover[0](true,eventCx);tree=build();assert.equal(find(tree,id+'-choice').attrs.bg,undefined,'Pointer takes over keyboard highlighting');
  assert.equal(row.kids[0].attrs.size[0],16,'Shared icon column');assert.equal(row.kids.at(-1).attrs.size[0],14,'Shared check column');
  const stale=row;row.attrs.on_click[0]({},eventCx);assert.equal(actions,1);assert.equal(state.options,null);
  assert.equal(focus,0,'Focus return waits for native dismissal to finish');queue.shift()();assert.equal(focus,1);
  trigger=find(build(),id+'-trigger');assert.equal(trigger.attrs.bg,undefined,'Closed trigger has no pressed fill even after focus return');assert.equal(trigger.attrs.focus,undefined);
  stale.attrs.on_click[0]({},eventCx);assert.equal(actions,1,'Retained choice consumes once');
  tree=build();find(tree,id+'-trigger').attrs.on_key_down[0]({key:'enter'},eventCx);tree=build();assert.ok(find(tree,id+'-menu'),'Enter opens');
  find(tree,id+'-menu').attrs.on_key_down[0]({key:'enter'},eventCx);assert.equal(actions,2,'Enter chooses');
  tree=build();popup(tree).attrs.on_open_change[0](true,eventCx);tree=build();const retired=find(tree,id+'-choice');current='replacement';build();retired.attrs.on_click[0]({},eventCx);assert.equal(actions,2);
  allowed=false;tree=build();popup(tree).attrs.on_open_change[0](true,eventCx);assert.equal(state.options,null,'Disabled source cannot open');
  allowed=true;tree=build();find(tree,id+'-trigger').mouse.left({bounds:{y:260,height:28}},eventCx);
  popup(tree).attrs.on_open_change[0](true,eventCx);assert.equal(popup(build()).attrs.anchor[0],'bottom_right','Existing placement helper flips above near bottom');
}
console.log('PASS shared all-three-menu row/icon/check geometry, one native pointer owner, keyboard choice, one-shot/stale guards and deferred trigger-focus return');
