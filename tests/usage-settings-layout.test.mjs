import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {prefs,resetChoiceGroups} from '../src/plugins/usage/model.js';
function element(){const n={attrs:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const shared=new Map(),ui=realUi(element);
const {renderer}=await loadMod({host:{shared:k=>shared.get(k),setShared:(k,v)=>shared.set(k,v),spaces:()=>[],panes:()=>[],terminals:()=>[],focused:()=>null,settings:()=>({zoom:1})},modules:{
 'plugins-ui.js':'src/features/settings/plugins-ui.js','reorder.js':'src/ui/reorder.js','settings-kit.js':'src/ui/settings-kit.js','modal-layout.js':'src/ui/modal-layout.js',
 'space-color-state.js':{currentSpaceColor(){}},'directory.js':{spaceDirectory:()=>({cwd:null})},
 'machine-picker.js':{machinePicker:element},'folder-browser.js':{folderBrowser:element,openBrowser(){},closeBrowser(){}},
 'gpui-kit':{div:element,svg:element,image:element},
 'gpui-base':{h_flex:element,v_flex:element,Input:{new:element},InputState:{new:element},Textarea:{new:element},TextareaState:{new:element},Checkbox:{new:id=>element().id(id).nativeCheckbox(true)}},
 'ui.js':ui,
},entry:"export * as renderer from './plugins-ui.js';"});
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
const field={key:'automatic-reset',type:'toggle',label:'Automatic reset',checkboxGroups:{title:'Resets',
 groups:()=>resetChoiceGroups(reports),selected:m=>settings.get(m).resetSelections,
 set:(m,key,on)=>{const p=settings.get(m);p.resetSelections=on?[...p.resetSelections,key]:p.resetSelections.filter(k=>k!==key);}},
 get:m=>settings.get(m).automaticReset,set:(m,on)=>settings.get(m).automaticReset=on};
const page={id:'fixture',title:'Fixture',machine:true,enabled:()=>enabled,fields:[field]};
const owner={settingsMachine:null,heading:element,row:element,toggle:(_t,id,on,click)=>element().id(id).pressed(on).on_click(click)};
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
  assert.deepEqual(checks(options).map(n=>n.attrs.accessibility_label[0]),['Full reset','Included overage reset']);
 }
}
assert.equal(checks(tree).length,8);
const checkbox=checks(tree)[0],key=checkbox.attrs.id[0].slice(`${id}-check-`.length);
assert.equal(checkbox.attrs.checked[0],false);assert.equal(checkbox.attrs.on_click,undefined,'Native on_change owns checkbox activation');
checkbox.attrs.on_change[0](true,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
owner.settingsMachine='pc2';checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);owner.settingsMachine=null;
settings.get(null).automaticReset=false;checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);settings.get(null).automaticReset=true;
enabled=false;checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);enabled=true;
const saved=reports;reports=[];checkbox.attrs.on_change[0](false,cx);assert.deepEqual(settings.get(null).resetSelections,[key]);reports=saved;
checkbox.attrs.on_change[0]('false',cx);assert.deepEqual(settings.get(null).resetSelections,[key]);
console.log('PASS: nested provider/account/reset choices, readable labels and native checkbox captured-context guards');
