import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {prefs,resetChoiceGroups} from '../src/plugins/usage/model.js';
function element(asset){const n={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const shared=new Map(),ui=realUi(element);
const {renderer,geometry}=await loadMod({host:{shared:k=>shared.get(k),setShared:(k,v)=>shared.set(k,v),spaces:()=>[],panes:()=>[],terminals:()=>[],focused:()=>null,settings:()=>({zoom:1})},modules:{
 'plugins-ui.js':'src/features/settings/plugins-ui.js','reorder.js':'src/ui/reorder.js','settings-kit.js':'src/ui/settings-kit.js','modal-layout.js':'src/ui/modal-layout.js',
 'space-color-state.js':{currentSpaceColor(){}},'directory.js':{spaceDirectory:()=>({cwd:null})},
 'machine-picker.js':{machinePicker:element},'folder-browser.js':{folderBrowser:element,openBrowser(){},closeBrowser(){}},
 'gpui-kit':{div:element,svg:element,image:element},
 'gpui-base':{h_flex:element,v_flex:element,Input:{new:element},InputState:{new:element},Textarea:{new:element},TextareaState:{new:element},Checkbox:{new:id=>element().id(id).nativeCheckbox(true)}},
 'ui.js':ui,
},entry:"export * as renderer from './plugins-ui.js';export * as geometry from './modal-layout.js';"});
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
 set:(m,key,on)=>{const p=settings.get(m);p.resetSelections=on?[...p.resetSelections,key]:p.resetSelections.filter(k=>k!==key);}},
 get:m=>settings.get(m).automaticReset,set:(m,on)=>settings.get(m).automaticReset=on};
const page={id:'fixture',title:'Fixture',machine:true,enabled:()=>enabled,fields:[field]};
const owner={settingsMachine:null,heading:element,
 row:(t,label,about,widget,last)=>geometry.sectionRow(t,element(),{last}).id(`row-${label}`).child(label).child(widget),
 toggle:(_t,id,on,click)=>element().id(id).pressed(on).on_click(click)};
const render=()=>renderer.pluginPage(owner,{},page),id='st-fixture-automatic-reset';
let tree=render();
for(const provider of ['claude','codex']){
 const group=find(tree,`${id}-group-${provider}`);assert.ok(group);assert.equal(group.attrs.pl,undefined,'Provider is the root');
 assert.equal(group.kids[0].kids[0],provider==='claude'?'Claude':'Codex');
 for(const suffix of ['one','two']){
  const key=`${provider}-${suffix}`,account=find(group,`${id}-account-${key}`),options=find(account,`${id}-options-${key}`);
  assert.equal(account.attrs.pl[0],ui.U.gutter,'Account is one shared Settings inset below provider');
  assert.equal(account.kids[0].kids[0],`${key}@example.test`);
  assert.equal(options.attrs.pl[0],ui.U.gutter,'Checkboxes are one more inset below account');
  assert.equal(checks(options).length,2,'Duplicate credits share one type checkbox');
  assert.deepEqual(checks(options).map(n=>n.attrs.accessibility_label[0]),['Full reset','Fable reset']);
 }
}
assert.equal(checks(tree).length,8);
assert.match(words(tree),/Fable reset/);assert.doesNotMatch(words(tree),/Overage_included|Included overage/);
const checkbox=checks(tree)[0],key=checkbox.attrs.id[0].slice(`${id}-check-`.length);
assert.equal(checkbox.attrs.checked[0],false);assert.equal(checkbox.attrs.on_click,undefined,'Native on_change owns checkbox activation');
checkbox.attrs.on_change[0](true,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
owner.settingsMachine='pc2';checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);owner.settingsMachine=null;
settings.get(null).automaticReset=false;checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);settings.get(null).automaticReset=true;
enabled=false;checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);enabled=true;
const saved=reports;reports=[];checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);reports=saved;
checkbox.attrs.on_change[0]('false',cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
// Three states use the real collapsible and shared trailing slot, never a second header.
const foldKey=JSON.stringify([page.id,field.key,null]),blockId=`${id}-resets`;
const header=tree=>find(tree,`${blockId}-toggle`),body=tree=>find(tree,`${blockId}-body`);
const dispatch=(tree,target,type,key)=>{
 const path=(n,trail=[])=>n&&typeof n==='object'?(n===target?[n,...trail]:n.kids.map(c=>path(c,[n,...trail])).find(Boolean)):null;
 let stopped=false;
 for(const node of path(tree)??[]){node.attrs[type]?.[0]({key},{...cx,stop_propagation(){stopped=true;}});if(stopped)break;}
 return stopped;
};
settings.get(null).automaticReset=false;tree=render();
assert.equal(find(tree,blockId),undefined);assert.equal(checks(tree).length,0);
assert.equal(find(tree,`${id}-switch`).attrs.accessibility_label[0],'Automatic reset, off');
assert.equal(find(tree,`${id}-switch`).attrs.tab_index[0],0);
dispatch(tree,find(tree,`${id}-switch`),'on_key_down','enter');tree=render();
assert.ok(body(tree),'Enabling opens the choices');assert.equal(words(tree).split('Automatic reset').length-1,1);
assert.equal(words(tree).split(/\bResets\b/).length-1,0,'No separate Resets heading');
assert.deepEqual(settings.get(null).resetSelections,[key],'Enable did not change saved consent');
assert.equal(header(tree).attrs.h[0],geometry.M.rowMin,'Header keeps ordinary Settings minimum row height');
assert.equal(header(tree).attrs.accessibility_label[0],'Automatic reset, expanded. Collapse');
assert.equal(header(tree).attrs.tab_index[0],0);
const arrow=find(tree,`${blockId}-chevron`),sharedSlot=ui.chevronSlot({},'up',`${blockId}-chevron`);
assert.deepEqual(arrow.attrs,sharedSlot.attrs,'Trailing alignment comes entirely from the existing shared chevron slot');
assert.equal(arrow.kids[0].attrs.asset[0],'mods/custom-workspace-chrome/chevron-up.svg');
assert.equal(header(tree).kids.at(-2).attrs.id[0],`${id}-switch`,'Switch directly precedes the shared arrow');
assert.equal(header(tree).kids.at(-1),arrow);
for(const node of flatten(find(tree,blockId)))assert.equal(node.attrs.border_b,undefined,'No divider inside header/body block');
dispatch(tree,header(tree),'on_click');tree=render();
assert.equal(body(tree),undefined);assert.equal(checks(tree).length,0);assert.ok(owner.pageCheckboxFolds.has(foldKey));
assert.equal(header(tree).attrs.accessibility_label[0],'Automatic reset, collapsed. Expand');
assert.equal(find(tree,`${blockId}-chevron`).kids[0].attrs.asset[0],'mods/custom-workspace-chrome/chevron-down.svg');
assert.equal(settings.get(null).automaticReset,true,'Folding cannot disable the setting');
assert.equal(body(render()),undefined,'Fold survives a rerender');
owner.settingsMachine='pc2';assert.ok(body(render()),'A different machine does not inherit the fold');owner.settingsMachine=null;
assert.equal(body(render()),undefined,'Returning restores that machine’s fold');
for(const activation of ['enter','space',' ']){
 tree=render();dispatch(tree,header(tree),'on_key_down',activation);assert.ok(body(render()));
 tree=render();dispatch(tree,header(tree),'on_key_down',activation);assert.equal(body(render()),undefined);
}
tree=render();dispatch(tree,header(tree),'on_key_down','escape');assert.equal(body(render()),undefined,'Unrelated keys do not fold');
// Disabled/mismatched/off captured headers cannot change disclosure memory.
const captured=header(tree);owner.settingsMachine='pc2';captured.attrs.on_click[0]({},cx);owner.settingsMachine=null;assert.ok(owner.pageCheckboxFolds.has(foldKey));
enabled=false;captured.attrs.on_click[0]({},cx);enabled=true;assert.ok(owner.pageCheckboxFolds.has(foldKey));
settings.get(null).automaticReset=false;captured.attrs.on_click[0]({},cx);assert.ok(owner.pageCheckboxFolds.has(foldKey));settings.get(null).automaticReset=true;
// A pointer press on the child switch bubbles only through the switch action, not the header.
tree=render();assert.equal(dispatch(tree,find(tree,id),'on_click'),true);assert.equal(settings.get(null).automaticReset,false);
assert.ok(owner.pageCheckboxFolds.has(foldKey),'Switch off did not also activate disclosure');
tree=render();dispatch(tree,find(tree,id),'on_click');assert.ok(body(render()),'Re-enable retains the existing enable-to-unfold behavior');
for(const activation of ['enter','space',' ']){
 tree=render();dispatch(tree,find(tree,`${id}-switch`),'on_key_down',activation);assert.equal(settings.get(null).automaticReset,false);
 assert.equal(owner.pageCheckboxFolds.has(foldKey),false,'Switch key cannot bubble into header');
 tree=render();dispatch(tree,find(tree,`${id}-switch`),'on_key_down',activation);assert.ok(body(render()));
}
assert.deepEqual(settings.get(null).resetSelections,[key]);
const oldSwitch=find(render(),id);owner.settingsMachine='pc2';oldSwitch.attrs.on_click[0]({},cx);owner.settingsMachine=null;assert.equal(settings.get(null).automaticReset,true);
enabled=false;oldSwitch.attrs.on_click[0]({},cx);enabled=true;assert.equal(settings.get(null).automaticReset,true);
const surrounding={...page,fields:[{...field,key:'before',label:'Before',checkboxGroups:null},field,{...field,key:'after',label:'After',checkboxGroups:null}]};
const withNeighbours=renderer.pluginPage(owner,{},surrounding);
assert.equal(find(withNeighbours,`${id}-row`).attrs.border_b[0],1,'The boundary after the whole block remains');
assert.equal(find(withNeighbours,'row-Before').attrs.border_b[0],1,'Preceding row boundary remains');
assert.equal(find(withNeighbours,'row-After').attrs.border_b,undefined,'Last ordinary row still omits its boundary');
assert.equal(prefs().automaticReset,false);assert.deepEqual(prefs().resetSelections,[]);
console.log('PASS: three integrated disclosure states, shared trailing chevron, nesting, labels, keyboard/pointer independence, fold memory and stale consent guards');
