// Production Settings rows, shared card/field/disclosure kit and geometry; no host IO.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {rowGeometry} from './support/git-row.mjs';
function element(asset){const n={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(n,{get:(n,k)=>k in n?n[k]:k==='when'?(yes,fn)=>yes?fn(p):p:k==='child'?c=>{n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...a)=>{n.attrs[k]=a;return p;}});}
const h=()=>element().flex(),v=()=>element().flex().flex_col();
const flatten=n=>n&&typeof n==='object'?[n,...n.kids.flatMap(flatten)]:[],find=(n,id)=>flatten(n).find(n=>n.attrs.id?.[0]===id),right=b=>b.x+b.width;
const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-6,`${message}: ${actual} != ${expected}`);
const sections=['look','machines','core','spaces','profiles','terminals','usage','plugins','alerts','updates','privacy'];
const uiSource=fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8');
for(const delta of [0,3]){
 const ui=realUi(element,uiSource.replace('inset: U.control / 2, bleed: U.gap',`inset: U.control / 2 + ${delta}, bleed: U.gap`));
 const {kit,modal}=await loadMod({host:{settings:()=>({zoom:1})},modules:{'settings-kit.js':'src/ui/settings-kit.js','modal-layout.js':'src/ui/modal-layout.js','ui.js':ui,'gpui-kit':{div:element,svg:element},'gpui-base':{h_flex:h,v_flex:v,Popup:{},HoverCard:{}}},entry:"export * as kit from './settings-kit.js';export * as modal from './modal-layout.js';"});
 const main=fs.readFileSync(new URL('../src/features/settings/main.js',import.meta.url),'utf8').replace(/^import .*\r?\n/gm,'').replace('export default class Settings','class Settings');
 const context={...ui,View:class{},div:element,svg:element,h_flex:h,v_flex:v,sectionRow:modal.settingsSectionRow,settingsSections:()=>[],window:()=>({platform:'windows'}),pluginIsEnabled:()=>true};
 const Settings=vm.runInNewContext(main+'\nSettings',context),owner=new Settings();
 for(const zoom of [1,1.3])for(const width of [400,740]){
  const inset=(14+delta)*zoom;
  for(const section of sections)for(const kind of ['switch','choice','dropdown','button']){
   owner.section=section;
   const widget=element().id(kind).w({switch:36,choice:148,dropdown:150,button:80}[kind]).h(32).flex_none();
   const tree=owner.row({},'A setting','Description',widget),g=rowGeometry(tree,width,zoom),box=g.get(tree);
   near(right(g.get(widget)),right(box)-inset,`${section}/${kind} ends at the shared boundary`);
   assert.equal(box.width,width*zoom,'Divider keeps the full content width');assert.equal(tree.attrs.border_b[0],1);
   assert.ok(right(g.get(tree.kids[0]))<=g.get(widget).x,'Label cannot overlap the trailing widget');
  }
  // The actual Plugins card boundary, including the border, is unchanged at baseline.
  const card=v().w_full().p(kit.settingsCardInset()).border_1().child(kit.fieldRow({}, {label:'VS Code window',widget:element().id('reuse-new').w(148).h(32)}));
  const g=rowGeometry(card,width,zoom),field=find(card,'reuse-new');
  near(right(g.get(field)),right(g.get(card))-(15+delta)*zoom,'Nested fields get card inset exactly once');
  const state={pluginOpen:{},pluginHeights:{}},page=kit.disclosure(state,{},'page','Claude',{bleed:false},element),pg=rowGeometry(page,width,zoom);
  near(right(pg.get(find(page,'st-plugin-page-chevron'))),width*zoom-(10+delta)*zoom,'Page chevron sits in the Plugins-derived column');
  const nested=kit.disclosure(state,{},'card','Settings',{},element),ng=rowGeometry(nested,width,zoom);
  near(right(ng.get(find(nested,'st-plugin-card-chevron'))),width*zoom-4*zoom,'Existing Plugins header end padding remains unchanged');
  const link=ui.settingsRow({},'link',{label:'Left sidebar'}).child(element().flex_1()).child(ui.chevronSlot({},'right','link-chevron')),lg=rowGeometry(v().w_full().child(link),width,zoom);
  near(right(lg.get(find(link,'link-chevron'))),right(lg.get(link))-(18+delta)*zoom,'Page link content plus hanging-fill padding follows the same column');
 }
}
// Special list rows use the same component, not page-local inset literals.
for(const file of ['main.js','profiles-ui.js','terminals-ui.js','sidebar-ui.js'])assert.match(fs.readFileSync(new URL('../src/features/settings/'+file,import.meta.url),'utf8'),/settingsSectionRow as sectionRow/);
console.log('PASS: eleven Settings contexts, four widget types, full-width rules, card/link/disclosure columns, narrow widths, 100/130% and shared-token mutation');
