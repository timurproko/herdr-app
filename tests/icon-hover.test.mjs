import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realUi} from './support/panel-kit.mjs';
import {element,find,nodes,rowGeometry,t} from './support/git-row.mjs';
import {hoverCalls,activationCounts,auditIconHovers} from './support/icon-hover-contract.mjs';
const source=fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8');
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-5,`${message}: ${a} != ${b}`),right=b=>b.x+b.width;
for(const zoom of [1,1.3])for(const changed of [false,true]) {
 const ui=realUi(element,changed?source.replace('size: TRAILING.slot, radius: 4','size: 20, radius: 3'):source),size=changed?20:24;
 let activated=0,stops=0;const cx={stop_propagation(){stops++;}};
 const cases=[
  ui.iconButton(t,{id:'small',icon:'glyph',label:'Small',onClick(){activated++;}}),
  ui.iconButton(t,{id:'large',icon:'glyph',label:'Large',large:true,onClick(){}}),
  ui.refreshButton(t,{id:'refresh',icon:'glyph',onClick(){}}),
  ui.refreshButton(t,{id:'header-refresh',icon:'glyph',size:24,onClick(){}}),
  ui.iconActionChrome(t,element().id('pin').size(28),{id:'pin',pressed:true,edge:'content'}),
  find(ui.dialogHeader(t,'Dialog',()=>{}),'dialog-close'),
  ui.chevronSlot(t,'down','disclosure',{contentInset:4}),
 ];
 for(const control of cases) {
  const id=control.attrs.id[0],paint=find(control,`${id}-hover`),g=rowGeometry(element().w(80).h(32).flex().child(control),80,zoom,32),box=g.get(paint),target=g.get(control);
  assert.ok(paint,`${id} paints through shared helper`);near(box.width,size*zoom,`${id} shared paint width`);near(box.height,size*zoom,`${id} shared paint height`);
  assert.equal(paint.attrs.rounded[0],changed?3:4);assert.equal(control.attrs.bg,undefined,`${id} never paints hover on its click box`);
  const style=element();paint.attrs.hover[0](style);assert.ok(style.attrs.bg,`${id} native hover paints only the inset layer`);
  if(id==='small')near(target.width,24*zoom,'Existing small hit target retained');else if(id!=='header-refresh')near(target.width,28*zoom,'Existing large hit target retained');
  if(['pin','refresh'].includes(id))near(right(box),right(target),'Card content anchor');
  if(id==='disclosure')near(right(box),right(target)-4*zoom,'Disclosure derives enclosing content edge, not its hanging target');
 }
 const bar=element().w(320).h(40),barTarget=ui.iconActionChrome(t,element().id('bar-tool').size(28),{id:'bar-tool',target:28,container:ui.headerPaintContainer(bar,{panel:true,height:40})});bar.child(barTarget);
 const barGeometry=rowGeometry(bar,320,zoom,40),barPaint=find(bar,'bar-tool-hover');
 assert.equal(bar.kids[0],barPaint,'Header paint belongs to the full-width row coordinate space');assert.equal(find(barTarget,'bar-tool-hover'),undefined,'Native trigger must not independently round the paint');
 near(right(barGeometry.get(barPaint)),(320-ui.TRAILING.inset+ui.ICON_HOVER.panelBorder)*zoom,'Shared bordered-header column');
 const block=ui.collapsible(t,{id:'reset-column',title:'Resets',open:false,chevron:'end',onToggle(){},inset:8,endInset:4},()=>element());
 const header=find(block,'reset-column-toggle'),arrow=find(block,'reset-column-chevron'),resetPaint=find(block,'reset-column-chevron-hover');
 assert.equal(header.kids[0],resetPaint,'Disclosure paints in its enclosing content/header coordinate space');assert.equal(find(arrow,'reset-column-chevron-hover'),undefined);
 assert.equal(arrow.attrs.on_click,undefined,'The full header remains the only disclosure activation owner');
 near(right(rowGeometry(block,320,zoom,32).get(resetPaint)),(320-8)*zoom,'Disclosure uses the shared content edge, not its hanging hit target');
 const button=cases[0];button.attrs.on_click[0]({},cx);assert.equal(activated,1);assert.equal(stops,1);
 const off=ui.iconButton(t,{id:'off',icon:'glyph',label:'Disabled',available:false,onClick(){activated++;}});off.attrs.on_click[0]({},cx);assert.equal(activated,1);assert.equal(find(off,'off-hover').attrs.hover,undefined);
 const busy=ui.refreshButton(t,{id:'busy',icon:'glyph',busy:true,onClick(){activated++;}});busy.attrs.on_click[0]({},cx);assert.equal(activated,1);assert.equal(find(busy,'busy-hover').attrs.hover,undefined);
 // The compact pin's selected fill/border share the inset rectangle, not its hit box.
 assert.equal(find(cases[4],'pin-hover').attrs.bg[0],t.selected);assert.equal(find(cases[4],'pin-hover').attrs.border_color[0],t.input);
 const controls=element().w(80).h(32).flex().child(ui.iconButton(t,{id:'menu-icon',large:true,icon:'glyph',label:'Menu action',onClick(){}}));
 assert.ok(find(controls,'menu-icon-hover'),'Menu trailing actions use the same primitive');
 assert.equal(nodes(cases[0]).filter(n=>n.attrs.on_click).length,1,'Paint layer never gains activation/event ownership');
}
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):e.name.endsWith('.js')?[d+'/'+e.name]:[]);
const sources=Object.fromEntries(walk('src').map(file=>[file,fs.readFileSync(file,'utf8')])),inventory=JSON.parse(fs.readFileSync(new URL('./support/icon-hover-inventory.json',import.meta.url)));
assert.deepEqual(auditIconHovers(sources,inventory),[],'Every direct hover/activation in src must be classified by the reviewed inventory');
for(const bypass of ["div().size(28).hover(s=>s.bg(t.hover)).on_click(go).child(svg('close'))", "div().size(28).on_click(go).child(svg('close'))"]){
 assert.deepEqual(auditIconHovers({...sources,'src/ui/new-private-icon.js':bypass},inventory),['src/ui/new-private-icon.js'],'A new private icon is rejected, with or without a private hover');
}
const existing='src/features/settings/main.js';assert.deepEqual(auditIconHovers({...sources,[existing]:sources[existing]+"\nconst bypass=div().hover(s=>s.bg(t.hover)).on_click(go);"},inventory),[existing],'A bypass in an existing file cannot borrow a classified row hover');
assert.ok(hoverCalls('x.hover(s=>s.bg(f(t)))').length===1);assert.equal(activationCounts('x.on_click(go)').on_click,1);
console.log('PASS universal icon hover size/radius mutation, content/panel edges, preserved targets/states/actions at 100/130%, complete source inventory and deliberate bypass rejection');
