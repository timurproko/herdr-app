import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
function element(asset){const node={attrs:{},kids:[]};let el;el=new Proxy(node,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,f)=>yes?f(el):el:k==='child'?c=>{n.kids.push(c);return el;}:k==='children'?cs=>{n.kids.push(...cs);return el;}:(...args)=>{n.attrs[k]=args;return el;}});if(typeof asset==='string')el.asset(asset);return el;}
const find=(n,id)=>n?.attrs?.id?.[0]===id?n:n?.kids?.map(c=>find(c,id)).find(Boolean);
const text=n=>typeof n==='string'?n:(n?.kids??[]).map(text).join(' ');
const base={'gpui-kit':{View:class{},div:element,svg:element,image:element},'gpui-base':{h_flex:element,v_flex:element,Input:{new:element},InputState:{new:()=>({on(){},set_value(){},value:()=>'',focus(){}})}}};
const host={shared:k=>k==='custom.plugins'?{browser:{enabled:true}}:0,props:()=>({}),spaces:()=>[{id:'s',active:true,tabs:[]}],panes:()=>[],settings:()=>({zoom:1}),theme:()=>({foreground:'#ffffff',background:'#000000',dim:'#888888',border:'#222222'}),window:()=>({platform:'windows'}),checking:()=>true};
const {Browser}=await loadMod({mod:'custom-browser',host,modules:base,entry:'export {default as Browser} from "./main.js";'});
const b=new Browser();b.init(null,{focus_handle:()=>({focus(){}})});b.state='ready';
assert.doesNotMatch(text(b.render()),/Type a URL above/);
for(const state of ['starting','ready']){b.state=state;b.url='https://example.com';assert.equal(find(b.render(),'browser-message'),undefined,'No startup or navigation body placeholder');assert.doesNotMatch(text(b.render()),/Starting|Loading/);}b.state='ready';
assert.equal(find(b.render(),'browser-fps'),undefined,'Default and upgraded clients reserve no FPS slot');
b.preferences.showFps=()=>true;
for(const fps of [0,.5,9.9,10,99.9,999.9]){b.fps.value=()=>fps;assert.equal(find(b.render(),'browser-fps'),undefined,'Enabled FPS lives in the status bar, never the toolbar');}
for(const background of ['#222222','#f5f5f5']){
 const {Browser:Themed}=await loadMod({mod:'custom-browser',host:{...host,theme:()=>({background,foreground:background==='#222222'?'#fff':'#111',dim:'#888',border:'#777'})},modules:base,entry:'export {default as Browser} from "./main.js";'});
 const view=new Themed();view.init(null,{focus_handle:()=>({focus(){}})});view.url='about:blank';
 for(const state of ['starting','blank','ready']){view.state=state;const tree=view.render();assert.equal(find(tree,'browser-root').attrs.bg[0],background);assert.equal(find(tree,'browser-page').attrs.bg[0],background,'First paint/start/empty page share the live theme content token');assert.equal(find(tree,'browser-frame-stack'),undefined);}
}
b.error='A real error';assert.match(text(b.render()),/A real error/);
b.pageSize={width:400,height:300};b.frame={path:'retained.jpg',width:400,height:300};b.layers=[b.frame];const warm=b.render();assert.ok(find(warm,'browser-frame-stack'),'A notice never replaces the last good image');assert.match(text(warm),/A real error/);
let pluginRows=[{id:'browser',icon:'mods/custom-browser/browser.svg',label:'Open Browser',run(){}}];
const terminal={key:'terminal',name:'Terminal',available:true};
const {Menu}=await loadMod({mod:'custom-new-menu',host:{...host,openOverlay(){},closeOverlay(){},keys:()=>[],readTextFile:async()=>null},modules:{...base,
 'profiles.js':{cachedProfiles:()=>[terminal],composeProfiles:()=>[terminal],loadProfiles:async()=>[terminal],PROFILE_ROLES:[],plainProfile:p=>p,launchList:p=>p},
 'plugins.js':{pluginGateReady:()=>false,pluginMenuItems:()=>pluginRows},'directory.js':{spaceDirectory:()=>({cwd:null}),warmSpaceStartFolder:async()=>{}},
 'profile-actions.js':{launchSpaceProfile(){}},'space-actions.js':{requestSpaceStart(){}},'settings-dialog.js':{openSettings(){}},'shell-switch.js':{ShellSwitch:class{}},'panel-switch.js':{PanelSwitch:class{}}
},entry:'export {default as Menu} from "./main.js";'});
const m=new Menu();m.init(null,{focus_handle:()=>({focus(){}})});const tree=m.render(),order=tree.kids.map(k=>k?.attrs?.id?.[0]);
assert.ok(order.indexOf('worktree-open')>order.indexOf('worktree'));
assert.equal(order.at(-1),'plugin-browser');assert.ok(order.indexOf('plugin-browser')>order.indexOf('worktree-open')+1,'A separate final group follows both worktree actions');
pluginRows=[];const off=new Menu();off.init(null,{focus_handle:()=>({focus(){}})});assert.equal(find(off.render(),'plugin-browser'),undefined);assert.ok(off.menuHeight<m.menuHeight,'No empty plugin separator/footprint when disabled');
console.log('PASS Browser blank/error/toolbar-without-fps chrome and separated bottom + menu plugin group');
