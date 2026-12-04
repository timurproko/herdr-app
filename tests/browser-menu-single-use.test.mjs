import assert from 'node:assert/strict';
import {browserView} from './support/browser-view.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {emptyBookmarks} from '../src/plugins/browser/bookmark-model.js';
import {nodes,find,theme} from './support/choice-menu.mjs';
import {singleUseElements} from './support/single-use-elements.mjs';
const sdk=singleUseElements(),{element,svg,Popover}=sdk;
const child=element();element().child(child);
assert.throws(()=>element().child(child),/single-use/,'Reparenting cannot pass this mock');
assert.throws(()=>child.bg('changed'),/single-use/,'A parented element cannot be restyled');
const root=element();sdk.finish(root);assert.throws(()=>sdk.finish(root),/single-use/,'A completed root cannot be reused in another frame');
const modules={'gpui-kit':{View:class{},div:element,svg,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover,Input:{new:()=>element()},InputState:{new:()=>{let value='';return {value:()=>value,set_value:v=>value=v,on(){},focus(){}};}}}};
const context={timer:{after:(_ms,fn)=>{fn();return {cancel(){}};}}};
for(const zoom of [1,1.3]){
const {browser:b,cx}=await browserView({settings:()=>({zoom})},context,modules);b.pane='p';b.url='https://fixture.example/';b.display={zoom:1,quality:'high'};b.capture={};
function cycle(render,id){
 const frame=()=>sdk.finish(render());
 let tree=frame();
 for(let turn=0;turn<3;turn++){
  nodes(tree).find(n=>n.attrs.on_open_change).attrs.on_open_change[0](true,cx);
  tree=frame();assert.ok(find(tree,id),'Opening renders with only fresh element instances');
  tree=frame();assert.ok(find(tree,id),'Rerendering an open menu never reuses prior frame elements');
  find(tree,id).attrs.on_key_down[0]({key:'down'},cx);tree=frame();
  find(tree,id).attrs.on_key_down[0]({key:'escape'},cx);tree=frame();assert.equal(find(tree,id),undefined);
 }
}
try{cycle(()=>b.displayMenu(theme),'browser-options-menu');}finally{await b.close();}
const tab={id:'tab',space:'s',pane:'p',context:'bookmarks'};
const mod=await loadMod({mod:'custom-browser-bookmarks',host:{checking:()=>false,props:()=>({}),shared:()=>1,theme:()=>theme,settings:()=>({zoom}),openOverlay(){},closeOverlay(){},commands:()=>[]},modules:{...modules,'plugins.js':{pluginIsEnabled:()=>true},'panel-state.js':{panelTab:()=>tab,contextualPanel:()=>({id:'bookmarks'}),panelSnapshot:()=>({open:true,view:'bookmarks'}),activePanelContext:()=>({tab,pane:{pane:'p',tab:'tab',mod:'custom-browser'}}),projectPanelChoice:()=>({open:true,view:'bookmarks'}),changePanel(){}}},entry:"export {default as Bookmarks} from './main.js';"});
const panel=new mod.Bookmarks();panel.init({},cx);panel.load=()=>{};panel.client={collection:emptyBookmarks(),busy:false,retired(){}};
try{cycle(()=>panel.render(cx),'bookmarks-options-menu');}finally{panel.close();}
}
console.log('PASS strict single-use SDK ownership: fresh Browser and Bookmarks options at 100/130% over repeated closed/open/keyboard/dismissed frames; reparenting and post-parent mutation rejected');
