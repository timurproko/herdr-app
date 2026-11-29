import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {prefs,resetChoiceGroups} from '../src/plugins/usage/model.js';
function element(asset){const n={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const shared=new Map(),ui=realUi(element);
const {renderer,geometry,kit}=await loadMod({host:{shared:k=>shared.get(k),setShared:(k,v)=>shared.set(k,v),spaces:()=>[],panes:()=>[],terminals:()=>[],focused:()=>null,settings:()=>({zoom:1})},modules:{
 'plugins-ui.js':'src/features/settings/plugins-ui.js','reorder.js':'src/ui/reorder.js','settings-kit.js':'src/ui/settings-kit.js','modal-layout.js':'src/ui/modal-layout.js',
 'space-color-state.js':{currentSpaceColor(){}},'directory.js':{spaceDirectory:()=>({cwd:null})},
 'machine-picker.js':{machinePicker:element},'folder-browser.js':{folderBrowser:element,openBrowser(){},closeBrowser(){}},
 'gpui-kit':{div:element,svg:element,image:element},
 'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Input:{new:element},InputState:{new:element},Textarea:{new:element},TextareaState:{new:element},Checkbox:{new:id=>element().id(id).nativeCheckbox(true)}},
 'ui.js':ui,
},entry:"export * as renderer from './plugins-ui.js';export * as geometry from './modal-layout.js';export * as kit from './settings-kit.js';"});
const flatten=n=>n&&typeof n==='object'?[n,...n.kids.flatMap(flatten)]:[];
const find=(n,id)=>flatten(n).find(n=>n.attrs.id?.[0]===id);
const words=n=>typeof n==='string'?n:(n?.kids??[]).map(words).join(' ');
const checks=n=>flatten(n).filter(n=>n.attrs.nativeCheckbox);
const cx={notify(){},stop_propagation(){}};
const report=(provider,id)=>({id,sourceId:provider,account:{id,email:`${id}@example.test`},report:{status:'available',
 [provider==='claude'?'claudeResets':'codexResets']:{groups:[
  {typeId:'full',name:'Full reset',grantId:'a'},{typeId:'full',name:'Full reset',grantId:'b'},
  {typeId:'overage',name:'Overage_included reset',grantId:'c'},
 ]}}});
let reports=['claude','codex'].flatMap(p=>[report(p,`${p}-one`),report(p,`${p}-two`)]),enabled=true;
const settings=new Map([[null,prefs({automaticReset:true})],['pc2',prefs({automaticReset:true})]]);
const field={key:'automatic-reset',type:'toggle',label:'Automatic reset',checkboxGroups:{
 groups:()=>resetChoiceGroups(reports),selected:m=>settings.get(m).resetSelections,
 set:(m,key,on)=>{const p=settings.get(m);p.resetSelections=on?[...new Set([...p.resetSelections,key])]:p.resetSelections.filter(k=>k!==key);}},
 get:m=>settings.get(m).automaticReset,set:(m,on)=>settings.get(m).automaticReset=on};
const page={id:'fixture',title:'Fixture',machine:true,enabled:()=>enabled,fields:[field]};
const owner={settingsMachine:null,heading:element,
 row:(t,label,about,widget,last)=>geometry.sectionRow(t,element(),{last}).id(`row-${label}`).child(label).child(widget),
 toggle:(_t,id,on,click)=>element().id(id).pressed(on).on_click(click)};
const render=()=>renderer.pluginPage(owner,{},page),id='st-fixture-automatic-reset';
const groupKey=(provider,machine=owner.settingsMachine)=>`${id}-group-${JSON.stringify([machine,provider])}`;
const blockId=(provider,machine)=>`st-plugin-${groupKey(provider,machine)}`;
const header=(tree,provider)=>find(tree,`${blockId(provider)}-toggle`);
const clip=(tree,provider)=>find(tree,`${blockId(provider)}-clip`);
const open=provider=>owner.pageCheckboxDisclosures?.pluginOpen[groupKey(provider)]===true;
const dispatch=(tree,target,type,key)=>{
 assert.ok(target,'Event target exists');
 const path=(n,trail=[])=>n&&typeof n==='object'?(n===target?[n,...trail]:n.kids.map(c=>path(c,[n,...trail])).find(Boolean)):null;
 let stopped=false;
 for(const node of path(tree)??[]){node.attrs[type]?.[0]({key},{...cx,stop_propagation(){stopped=true;}});if(stopped)break;}
 return stopped;
};
const toggleGroup=(provider,type='on_click',key)=>{const tree=render();dispatch(tree,header(tree,provider),type,key);};
// The switch always uses the ordinary row, never a collapsible header or colored panel.
settings.get(null).automaticReset=false;let tree=render();
const plainAttrs=find(tree,'row-Automatic reset').attrs;
assert.equal(find(tree,`${id}-details`),undefined);assert.equal(checks(tree).length,0);
assert.equal(find(tree,`${id}-resets`),undefined);
assert.equal(find(tree,`${id}-switch`).attrs.accessibility_label[0],'Automatic reset, off');
assert.equal(find(tree,`${id}-switch`).attrs.tab_index[0],0);
dispatch(tree,find(tree,`${id}-switch`),'on_key_down','enter');tree=render();
assert.deepEqual(find(tree,'row-Automatic reset').attrs,plainAttrs);
assert.equal(words(tree).split('Automatic reset').length-1,1);
assert.equal(words(tree).split(/\bResets\b/).length-1,0);
assert.equal(find(tree,'row-Automatic reset').kids.length,2,'Plain title and switch only');
for(const provider of ['claude','codex']){
 assert.equal(clip(tree,provider).attrs.h[0],0,'Standard initial collapsed state');
 assert.equal(header(tree,provider).attrs.accessibility_label[0],`${provider==='claude'?'Claude':'Codex'}, collapsed. Expand`);
 assert.equal(header(tree,provider).attrs.tab_index[0],0);
 const reference=kit.disclosure({pluginOpen:{},pluginHeights:{}},{},groupKey(provider),provider,{},element);
 for(const suffix of ['toggle','panel','chevron','clip','body']){
  const actual=find(tree,`${blockId(provider)}-${suffix}`),expected=find(reference,`${blockId(provider)}-${suffix}`);
  for(const prop of ['px','pt','pb','h','size','bg','rounded','gap','on_size_change'])
   if(prop!=='on_size_change')assert.deepEqual(actual.attrs[prop],expected.attrs[prop],`Exact shared ${suffix} ${prop}`);
  assert.equal(Boolean(actual.attrs.on_size_change),Boolean(expected.attrs.on_size_change));
 }
}
assert.equal(checks(tree).length,8,'Mounted for shared measurement, but hidden and inert');
for(const checkbox of checks(tree)){
 assert.equal(checkbox.attrs.disabled[0],true);assert.equal(checkbox.attrs.tab_index[0],-1);
 checkbox.attrs.on_change[0](true,cx);
}
assert.deepEqual(settings.get(null).resetSelections,[]);
toggleGroup('claude');assert.equal(open('claude'),true);assert.equal(open('codex'),false);
tree=render();assert.equal(header(tree,'claude').attrs.accessibility_label[0],'Claude, expanded. Collapse');
const checkbox=checks(find(tree,blockId('claude')))[0],key=checkbox.attrs.id[0].slice(`${id}-check-`.length);
assert.equal(checkbox.attrs.checked[0],false);assert.equal(checkbox.attrs.disabled[0],false);
assert.equal(checkbox.attrs.on_click,undefined,'Native on_change owns activation');
checkbox.attrs.on_change[0](true,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
for(const action of [()=>{owner.settingsMachine='pc2';},()=>{settings.get(null).automaticReset=false;},()=>{enabled=false;},()=>{reports=[];}]){
 const saved=reports;action();checkbox.attrs.on_change[0](false,cx);
 assert.deepEqual(settings.get(null).resetSelections,[key]);
 owner.settingsMachine=null;settings.get(null).automaticReset=true;enabled=true;reports=saved;
}
checkbox.attrs.on_change[0]('false',cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
const captured=header(render(),'claude');
toggleGroup('claude');checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key],'Folded stale checkbox is inert');
captured.attrs.on_click[0]({},cx);assert.equal(open('claude'),false,'Obsolete header cannot overwrite newer fold');
for(const activation of ['enter','space',' ']){
 toggleGroup('claude','on_key_down',activation);assert.equal(open('claude'),true);
 toggleGroup('claude','on_key_down',activation);assert.equal(open('claude'),false);
}
toggleGroup('claude','on_key_down','escape');assert.equal(open('claude'),false);
owner.settingsMachine='pc2';assert.equal(clip(render(),'claude').attrs.h[0],0);toggleGroup('claude');
assert.equal(open('claude'),true);owner.settingsMachine=null;assert.equal(open('claude'),false);
toggleGroup('codex');assert.equal(open('codex'),true);assert.equal(open('claude'),false);
for(const activation of ['enter','space',' ']){
 tree=render();dispatch(tree,find(tree,`${id}-switch`),'on_key_down',activation);
 assert.equal(settings.get(null).automaticReset,false);assert.equal(find(render(),`${id}-details`),undefined);
 tree=render();dispatch(tree,find(tree,`${id}-switch`),'on_key_down',activation);
 assert.equal(open('claude'),false);assert.equal(open('codex'),true,'Switch leaves provider folds untouched');
}
tree=render();assert.equal(dispatch(tree,find(tree,id),'on_click'),true);
assert.equal(settings.get(null).automaticReset,false);tree=render();dispatch(tree,find(tree,id),'on_click');
assert.equal(open('codex'),true);assert.deepEqual(settings.get(null).resetSelections,[key]);
const oldHeader=header(render(),'codex'),oldSwitch=find(render(),id);
for(const action of [()=>{owner.settingsMachine='pc2';},()=>{enabled=false;},()=>{settings.get(null).automaticReset=false;}]){
 action();oldHeader.attrs.on_click[0]({},cx);assert.equal(owner.pageCheckboxDisclosures.pluginOpen[groupKey('codex',null)],true);
 owner.settingsMachine=null;enabled=true;settings.get(null).automaticReset=true;
}
owner.settingsMachine='pc2';oldSwitch.attrs.on_click[0]({},cx);owner.settingsMachine=null;assert.equal(settings.get(null).automaticReset,true);
enabled=false;oldSwitch.attrs.on_click[0]({},cx);enabled=true;assert.equal(settings.get(null).automaticReset,true);
const surrounding={...page,fields:[{...field,key:'before',label:'Before',checkboxGroups:null},field,{...field,key:'after',label:'After',checkboxGroups:null}]};
const withNeighbours=renderer.pluginPage(owner,{},surrounding);
assert.equal(find(withNeighbours,'row-Automatic reset').attrs.border_b[0],1);
assert.equal(find(withNeighbours,'row-Before').attrs.border_b[0],1);
assert.equal(find(withNeighbours,'row-After').attrs.border_b,undefined);
assert.equal(prefs().automaticReset,false);assert.deepEqual(prefs().resetSelections,[]);
console.log('PASS: plain switch row, exact Plugins disclosures, independent provider/machine folds, off/on memory, hidden controls, keyboard and stale consent guards');
