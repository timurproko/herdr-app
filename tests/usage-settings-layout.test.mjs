import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {rowGeometry} from './support/git-row.mjs';
import {prefs,resetChoiceGroups} from '../src/plugins/usage/model.js';
function element(asset){const n={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const shared=new Map(),ui=realUi(element);let appZoom=1;
const {renderer,geometry,kit}=await loadMod({host:{shared:k=>shared.get(k),setShared:(k,v)=>shared.set(k,v),spaces:()=>[],panes:()=>[],terminals:()=>[],focused:()=>null,settings:()=>({zoom:appZoom})},modules:{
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
const surrounding={...page,fields:[{...field,key:'before',label:'Before',checkboxGroups:null},field,{...field,key:'after',label:'Percentages',checkboxGroups:null}]};
const withNeighbours=renderer.pluginPage(owner,{},surrounding);
assert.equal(find(withNeighbours,'row-Automatic reset').attrs.border_b,undefined,'Switch has no internal divider');
assert.equal(find(withNeighbours,`${id}-row`).attrs.border_b[0],1,'Composite ends after provider groups');
assert.equal(find(withNeighbours,`${id}-row`).kids.at(-1).attrs.id[0],`${id}-details`);
assert.equal(find(withNeighbours,'row-Before').attrs.border_b[0],1);
assert.equal(find(withNeighbours,'row-Percentages').attrs.border_b,undefined);
settings.get(null).automaticReset=false;
const offNeighbours=renderer.pluginPage(owner,{},surrounding);
assert.equal(find(offNeighbours,'row-Automatic reset').attrs.border_b[0],1,'Off state has the ordinary divider');
assert.equal(find(offNeighbours,`${id}-details`),undefined);
settings.get(null).automaticReset=true;
// Email-first account layout with left-indented child options.
toggleGroup('claude');tree=render();
assert.match(words(tree),/Fable reset/);assert.doesNotMatch(words(tree),/Overage_included|Included overage/);
for(const provider of ['claude','codex']){
 const group=find(tree,blockId(provider));
 const summary=find(tree,`${blockId(provider)}-status-rail`);
 assert.ok(words(summary).includes(`${provider==='claude'?1:0} selected`));
 for(const suffix of ['one','two']){
  const accountId=`${provider}-${suffix}`,row=find(group,`${id}-account-${accountId}`),options=find(row,`${id}-options-${accountId}`);
  assert.ok(row.attrs.flex_col,'Email and options form one vertical account');
  assert.equal(row.attrs.pl,undefined);assert.equal(options.attrs.pl[0],ui.U.gutter,'One shared indent for child options');
  assert.equal(words(row.kids[0]),`${accountId}@example.test`);
  assert.equal(row.kids[1],options,'Checkboxes directly follow their email');
  assert.equal(options.attrs.items_start.length,0,'Child options stay left aligned');
  assert.equal(checks(options).length,2,'Several credits share one type checkbox');
  assert.deepEqual(checks(options).map(n=>n.attrs.accessibility_label[0]),[
   `${accountId}@example.test, Full reset`,`${accountId}@example.test, Fable reset`,
  ]);
 }
}
// Count distinct visible semantic choices, never grants or stale saved consent.
const choices=resetChoiceGroups(reports)[0].groups.flatMap(a=>a.options);
settings.get(null).resetSelections=[choices[0].key,choices[0].key,choices[3].key,'obsolete-key'];tree=render();
assert.ok(words(find(tree,`${blockId('claude')}-status-rail`)).includes('2 selected'));
assert.ok(words(find(tree,`${blockId('codex')}-status-rail`)).includes('0 selected'));
reports[0].report.claudeResets.groups.push({typeId:'new-model',name:'FUTURE_MODEL_reset',grantId:'new'});
tree=render();const newType=checks(tree).find(c=>c.attrs.accessibility_label[0].endsWith('Future model reset'));
assert.ok(newType);assert.equal(newType.attrs.checked[0],false,'New types remain unchecked');
reports[0].report.claudeResets.groups.pop();
// Existing synthetic flex layout at both zooms: email titles and header share a left edge,
// account controls sit beneath their email; summary and chevron are unchanged.
const longEmail='a.long.account.address.for.layout.regression@example.test';
reports[0].account.email=longEmail;
for(const zoom of [1,1.3]){
 appZoom=zoom;tree=render();const body=find(tree,`${blockId('claude')}-body`);
 body.attrs.on_size_change[0]({height:160*zoom},cx);tree=render();
 assert.equal(clip(tree,'claude').attrs.h[0],160,'Shared measurement converts window pixels to logical height');
 const actual=find(tree,blockId('claude')),boxes=rowGeometry(actual,740,zoom);
 const head=header(tree,'claude'),account=find(actual,`${id}-account-claude-one`),title=account.kids[0];
 assert.equal(boxes.get(title).x,boxes.get(head.kids[0]).x,'Email uses normal header/body title anchor');
 const optionBox=boxes.get(find(account,`${id}-options-claude-one`));
 const checkBox=boxes.get(checks(account)[0]);
 assert.ok(optionBox.y>=boxes.get(title).y+boxes.get(title).height,'Options are below email, not vertically centred beside it');
 assert.equal(checkBox.x,boxes.get(title).x+ui.U.gutter*zoom,'Checkbox children use shared left indent');
 const second=find(actual,`${id}-account-claude-two`),accountGap=boxes.get(second).y-(boxes.get(account).y+boxes.get(account).height);
 assert.ok(accountGap>account.attrs.gap[0]*zoom,'Inter-account gap exceeds internal gap');
 assert.equal(title.attrs.min_w[0],0);assert.ok(title.attrs.whitespace_normal,'Long email wraps without a trailing column');
 assert.equal(words(title),longEmail);
 const reference=kit.disclosure({pluginOpen:{[groupKey('claude')]:true},pluginHeights:{}},{},groupKey('claude'),'Claude',
  {summary:element().child('2 selected')},element);
 const refBoxes=rowGeometry(reference,740,zoom);
 const pageChevron=boxes.get(find(actual,`${blockId('claude')}-chevron`)),cardChevron=refBoxes.get(find(reference,`${blockId('claude')}-chevron`));
 assert.deepEqual({...pageChevron,x:pageChevron.x+6*zoom},cardChevron,'Page compensates the Plugins card/hanging inset while retaining its target size');
 const rail=find(actual,`${blockId('claude')}-status-rail`),refRail=find(reference,`${blockId('claude')}-status-rail`);
 assert.equal(boxes.get(rail).x+6*zoom,refBoxes.get(refRail).x,'Summary follows the same page/card column compensation');
 // Page-level rows: the hover fill is the toggle-content column itself, never bleeding past it
 // (under the scrollbar); the padded Plugins card keeps its hanging fill.
 assert.equal(actual.attrs.mx,undefined,'Usage provider fill does not bleed past the content column');assert.equal(reference.attrs.mx[0],-8,'Card disclosures keep their hanging fill');
 const details=find(tree,`${id}-details`),columns=rowGeometry(details,740,zoom),fill=columns.get(find(details,blockId('claude')));
 assert.equal(fill.x,columns.get(details).x,'Fill starts at the content column');assert.equal(fill.x+fill.width,columns.get(details).x+columns.get(details).width,'Fill ends at the toggle column edge');
 const chevron=columns.get(find(details,`${blockId('claude')}-chevron`)),label=columns.get(header(tree,'claude').kids[0]);
 assert.ok(Math.abs(10*zoom-((fill.x+fill.width)-(chevron.x+chevron.width)))<1e-6,'Page end targets use the Plugins-derived right column, not the divider edge');
}
// Empty/unavailable providers keep normal operable headers but never invent account rows.
const saved=reports;reports=reports.filter(r=>r.sourceId==='claude');tree=render();
assert.ok(header(tree,'codex'));assert.equal(checks(find(tree,blockId('codex'))).length,0);
assert.ok(words(find(tree,`${blockId('codex')}-status-rail`)).includes('0 selected'));
for(const inventory of [[],saved.map(r=>({...r,report:{status:'error',lastSuccessful:r.report}}))]){
 reports=inventory;tree=render();
 for(const provider of ['claude','codex']){
  assert.ok(header(tree,provider));assert.equal(checks(find(tree,blockId(provider))).length,0);
  assert.ok(words(find(tree,`${blockId(provider)}-status-rail`)).includes('0 selected'));
  const was=open(provider);toggleGroup(provider);assert.equal(open(provider),!was);
  assert.equal(words(find(render(),`${blockId(provider)}-body`)),'','No new empty-state explanation');
 }
}
reports=saved;
// Counts share the existing summary column's LEFT text edge, not just its box.
for(const provider of ['claude','codex'])for(const zoom of [1,1.3]) {
 appZoom=zoom;
 const live=report(provider,provider+'-counts');live.checkedAt=Date.now();live.report.resetCredits={available:2,applicable:2};
 const list=live.report[provider==='claude'?'claudeResets':'codexResets'];
 list.available=2;list.groups=[{typeId:'full',name:'Full reset',grantId:'one',left:2,usable:true,covers:['weekly']}];
 reports=[live];let options=resetChoiceGroups(reports)[provider==='claude'?0:1].groups[0].options;
 settings.get(null).resetSelections=[options[0].key];
 if(!open(provider))toggleGroup(provider);
 tree=render();assert.match(words(tree),/2 available/);assert.match(words(find(tree,`${blockId(provider)}-status-rail`)),/1 selected/);
 const block=find(tree,blockId(provider)),boxes=rowGeometry(block,740,zoom);
 const count=flatten(block).find(n=>n.kids.includes('2 available'));
 const selected=flatten(block).find(n=>n.kids.includes('1 selected'));
 assert.equal(selected.attrs.text_size[0],ui.U.meta);assert.ok(!selected.attrs.font_semibold);
 assert.deepEqual(selected.attrs.text_color,count.attrs.text_color);
 assert.equal(count.attrs.text_size[0],ui.U.meta);assert.equal(count.attrs.text_right,undefined);
 const a=boxes.textLines.find(line=>line.ancestors.includes(count));
 const b=boxes.textLines.find(line=>line.ancestors.includes(selected));
 assert.equal(a.x,b.x,'Count and selected text share a left edge at both zooms');
 assert.equal(a.x,boxes.get(count).x,'Count text starts at the column left edge');
 assert.equal(b.x,boxes.get(selected).x,'Selected text starts at the column left edge');
 list.available=0;list.groups=[];list.inventory=[{id:'full',label:'Full reset'}];
 tree=render();assert.match(words(tree),/0 available/);assert.match(words(find(tree,`${blockId(provider)}-status-rail`)),/1 selected/);
 assert.equal(checks(tree)[0].attrs.checked[0],true);assert.equal(checks(tree)[0].attrs.disabled[0],false);
 list.complete=false;tree=render();assert.doesNotMatch(words(tree),/available/,'Unknown count is omitted, row remains');
 assert.equal(checks(tree).length,1);
}
reports=saved;
// Mixed one/two-digit rows and summaries keep all other anchors and heights fixed.
for(const provider of ['claude','codex'])for(const zoom of [1,1.3]) {
 appZoom=zoom;
 reports=Array.from({length:10},(_,i)=>{
  const live=report(provider,`${provider}-mixed-${i}`),available=[0,1,2,10][i%4];
  live.checkedAt=Date.now();live.report.resetCredits={available,applicable:available};
  const list=live.report[provider==='claude'?'claudeResets':'codexResets'];
  list.available=available;list.groups=[{typeId:'full',name:'Full reset',grantId:`grant-${i}`,left:available,usable:true,covers:['weekly']}];
  return live;
 });
 const options=resetChoiceGroups(reports)[provider==='claude'?0:1].groups.flatMap(a=>a.options);
 if(!open(provider))toggleGroup(provider);
 let baseline;
 for(const selectedCount of [0,1,10])for(const unknown of [false,true]) {
  settings.get(null).resetSelections=options.slice(0,selectedCount).map(o=>o.key);
  for(const live of reports)live.report[provider==='claude'?'claudeResets':'codexResets'].complete=!unknown;
  tree=renderer.pluginPage(owner,{muted:'#999999'},page);
  const block=find(tree,blockId(provider)),boxes=rowGeometry(block,740,zoom),head=header(tree,provider);
  const rail=find(block,`${blockId(provider)}-status-rail`),selected=flatten(rail).find(n=>n.kids.includes(`${selectedCount} selected`));
  const column=boxes.get(selected),summary=boxes.textLines.find(line=>line.ancestors.includes(selected));
  assert.equal(column.width,kit.KIT.badge*zoom,'Existing fixed status width is retained');
  assert.equal(summary.x,column.x,'Every selected count starts at the fixed column left edge');
  assert.ok(summary.x+summary.naturalWidth<=column.x+column.width,'Two-digit selected text fits the column');
  const reference=kit.disclosure({pluginOpen:{[groupKey(provider)]:true},pluginHeights:{}},{},groupKey(provider),provider,
   {summary:element().child(`${selectedCount} selected`)},element),refBoxes=rowGeometry(reference,740,zoom);
  const pageBox=boxes.get(find(block,`${blockId(provider)}-chevron`));
  assert.deepEqual({...pageBox,x:pageBox.x+6*zoom},refBoxes.get(find(reference,`${blockId(provider)}-chevron`)),
   'Chevron follows the shared page/card compensation');
  const anchors=[boxes.get(head),boxes.get(head.kids[0]),boxes.get(rail)];
  for(const [i,live] of reports.entries()) {
   const account=find(block,`${id}-account-${live.id}`),checkbox=checks(account)[0],row=account.kids[1].kids[0];
   // Blank rails preserve the glyph, label, account title and whole row geometry.
   anchors.push(boxes.get(account.kids[0]),boxes.get(row),boxes.get(checkbox.kids[0]),boxes.get(checkbox.kids[1]));
   assert.equal(checkbox.attrs.checked[0],i<selectedCount);
   const text=boxes.textLines.find(line=>line.ancestors.includes(row)&&/available$/.test(line.text));
   if(unknown)assert.equal(text,undefined,'Unknown count stays blank');
   else {
    assert.equal(text.text,`${[0,1,2,10][i%4]} available`);
    assert.equal(text.x,column.x,'All row numbers line up directly below the summary number');
    assert.ok(text.x+text.naturalWidth<=column.x+column.width,'Two-digit available text fits before the chevron');
    const count=text.ancestors.at(-1);
    assert.equal(count.attrs.text_size[0],ui.U.meta);assert.equal(count.attrs.text_color[0],'#999999','Muted style is unchanged');
    assert.deepEqual(count.attrs.text_color,selected.attrs.text_color);
   }
  }
  if(!baseline)baseline=anchors;
  else assert.deepEqual(anchors,baseline,'Counts and unknown blanks do not move headers, rows, checkbox glyphs or labels');
 }
}
reports=saved;
assert.equal(prefs().automaticReset,false);assert.deepEqual(prefs().resetSelections,[]);
console.log('PASS: ordinary switch, composite divider, Plugins disclosure, 100%/130% email-first indented account geometry, left-aligned one/two-digit counts, stable blank rows, empty providers, machine folds, keyboard and consent guards');
