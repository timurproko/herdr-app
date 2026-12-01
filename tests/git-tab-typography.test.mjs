import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
import {spacesGeometryHarness} from './support/spaces-geometry.mjs';
import {rowHarness,element,find,rowGeometry,t} from './support/git-row.mjs';

// Resolve inherited renderer typography, not browser CSS: these panels are GPUI.
// GPUI TextStyle defaults to phi() line-height (not rowGeometry's simplified
// 1.5 fixture default). Native callbacks separately confirm snapped line boxes.
const NATIVE_LINE_HEIGHT=(1+Math.sqrt(5))/2;
function typography(tree,text,zoom){
 const found=[];
 const walk=(node,style={fontSize:13,fontWeight:400,lineHeight:NATIVE_LINE_HEIGHT,letterSpacing:0})=>{
  if(typeof node==='string'){if(node===text)found.push({...style,fontSize:style.fontSize*zoom,
   lineHeight:(typeof style.lineHeight==='number'?style.fontSize*style.lineHeight:parseFloat(style.lineHeight))*zoom,
   letterSpacing:style.letterSpacing*zoom});return;}
  if(!node)return;
  const a=node.attrs,s={...style};
  for(const [key,attr]of [['fontSize','text_size'],['lineHeight','line_height'],['color','text_color'],['fontWeight','font_weight']])if(a[attr])s[key]=a[attr][0];
  for(const [attr,weight]of [['font_normal',400],['font_medium',500],['font_semibold',600],['font_bold',700]])if(a[attr])s.fontWeight=weight;
  for(const child of node.kids??[])walk(child,s);
 };
 walk(tree);assert.equal(found.length,1,`One visible ${text} label`);return found[0];
}
const no=()=>{},near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-5,`${message}: ${a} != ${b}`);
const source=fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8');
async function sidebarTrees(ui){
 const spaces=await spacesGeometryHarness({ui,width:320,compact:false});
 const {Main}=await loadMod({mod:'custom-agents',host:{props:()=>({}),theme:()=>t,settings:()=>({zoom:1}),layout:()=>({size:{px:320}}),window:()=>({platform:'windows'}),
  agents:()=>[],terminals:()=>[],panes:()=>[],focused:()=>null,spaces:()=>[],shared:()=> 'grouped',setShared:no,setAgentOrder:no,run:no,openOverlay:no,closeOverlay:no},
  globals:{localStorage:{getItem:()=>null,setItem:no,removeItem:no}},modules:{'main.js':'src/features/agents/main.js','ui.js':ui,
   'gpui-kit':{View:class{},div:element,svg:element,image:element},'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover:{},Input:{}},
   'program-icon.js':{programIcon:element},'directory.js':{paneDirectory:()=>({})},'sidebar-scroll.js':'src/ui/sidebar-scroll.js',
   'plugins.js':{pluginWorkspaceLinks:()=>[],pluginMenuItems:()=>[]}},entry:'export {default as Main} from "./main.js";'});
 const agents=new Main();agents.init({}, {focus_handle:()=>({focus:no}),timer:{every:no}});
 return {Spaces:spaces.render(),Agents:agents.render({})};
}
async function git(ui,coordinator,view,zoom){
 const h=await rowHarness({modules:{'ui.js':ui,'panel-kit.js':'src/ui/panel-kit.js','panel-pin.js':'src/ui/panel-pin.js',
  'panel-state.js':{changePanel:no,panelTab:()=>({tab:'tab'}),panelPinned:()=>false,togglePanelPin:no},
  'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Popover:{},Input:{},Toggle:{new:id=>element().id(id)}}}}),p=h.panel;
 h.place.space='fixture-space';h.setZoom(zoom);p.context=coordinator?'tasks:home':JSON.stringify(['/repo',null]);p.headerHovered=true;p.sectionEntry=true;p.motionPreference={reduced:true};p.view=view;
 for(const method of ['syncAgent','loadRelatedPull','syncWebhooks','syncChecksFallback','syncMotionPreference','scheduleDiscovery'])p[method]=no;
 p.pullsDue=()=>false;p.agentLinks.refresh=no;p.notices={sync:no,presentation:no};p.enrollmentPresentation=no;p.enrollmentPicker={render:no,stop:no};
 const rows=[17,18].map(number=>({...h.facts.pullRow({number,title:'A PR',state:view==='open'?'OPEN':'CLOSED',author:{login:'fixture'}}),...(coordinator?{key:`owner/repo#${number}`,repo:'owner/repo'}:{})}));
 p.pulls[view]=rows;p.agentResolved=JSON.stringify(h.place);
 p.aggregate={context:{scope:'home',tasks:[]},currentContext:()=>({scope:'home',tasks:[]}),repositories:()=>['owner/repo'],rows:()=>rows,readNotice:no,
  counts:()=>({open:2,closed:2}),entries:new Map(rows.map(pr=>[pr.key,{pr,link:{repo:'owner/repo'}}])),target:no};p.syncAggregate=()=>coordinator;
 p.commitRepository();p.selectionOwner().commit(p.selectionInput());p.publishedEntryIdentity=p.captureInput().entryIdentity;
 return {h,p,build:()=>p.render(h.cx)};
}
const measurements=[];
for(const font of [13,15]){
 const ui=realUi(element,source.replace('font: 13, meta: 12',`font: ${font}, meta: 12`)),sidebars=await sidebarTrees(ui);
 for(const zoom of [1,1.3])for(const coordinator of [false,true])for(const view of ['open','closed']){
  const {h,p,build}=await git(ui,coordinator,view,zoom),{tree,geometry}=h.settle(build,320,zoom,600);
  const reference=typography(sidebars.Spaces,'Spaces',zoom),agents=typography(sidebars.Agents,'Agents',zoom);
  assert.deepEqual(agents,reference,'Spaces and Agents share typography');
  const labels=['Open','Closed'].map(label=>({label,...typography(tree,label,zoom)}));
  if(font===13)measurements.push({zoom,coordinator,view,Spaces:reference,Agents:agents,tabs:labels});
  if(!process.argv.includes('--measure-only'))for(const label of labels){
   near(label.fontSize,reference.fontSize,'Tabs consume the sidebar U.font token, including token mutation');
   near(label.lineHeight,reference.lineHeight,'Inherited line-height parity');near(label.letterSpacing,reference.letterSpacing,'Letter-spacing parity');
   const active=label.label.toLowerCase()===view;assert.equal(label.fontWeight,active?600:400);assert.equal(label.color,active?t.foreground:t.muted);
  }
  for(const id of ['git-view-open','git-view-closed']){const tab=find(tree,id);near(geometry.get(tab).height,28*zoom,'Existing tab height');assert.deepEqual(tab.attrs.px,[8],'Equal label side padding');assert.deepEqual(tab.attrs.accessibility_label,[id.endsWith('open')?'Open':'Closed']);}
  // Recreate only the old font choice, preserving all other real panel code.
  const segment=p.segment;p.segment=function(...args){return segment.apply(this,args).text_size(ui.U.meta);};
  const before=h.settle(build,320,zoom,600);p.segment=segment;
  for(const id of ['git-disclosure','git-close',`pr-${rowsId(coordinator,17)}`,`pr-${rowsId(coordinator,18)}`]){
   assert.ok(find(tree,id),`Mounted ${id}`);assert.deepEqual(geometry.get(find(tree,id)),before.geometry.get(find(before.tree,id)),`${id} geometry unchanged from metadata-sized tabs`);
  }
  // Inject the native inherited line-height into the isolated geometry model;
  // no production element gains an explicit line-height override.
  const lines=rowGeometry(element().line_height(NATIVE_LINE_HEIGHT).child(tree),320,zoom,600).visibleTextLines.filter(line=>['Open','Closed'].includes(line.text));
  for(const line of lines)near(line.lineHeight,labels.find(label=>label.label===line.text).lineHeight,'Resolved label line-box measurement');
 }
}
function rowsId(coordinator,number){return coordinator?`owner/repo#${number}`:number;}
if(process.env.GIT_TAB_MEASUREMENTS)fs.writeFileSync(process.env.GIT_TAB_MEASUREMENTS,JSON.stringify(measurements,null,2));
console.log(JSON.stringify(measurements.slice(0,1).concat(measurements.slice(4,5)),null,2));
console.log(process.argv.includes('--measure-only')?'MEASURE renderer typography before parity assertion':'PASS real ordinary/coordinator Open/Closed typography, muted inactive state, shared-token mutation and unchanged trailing/PR geometry at 100/130%');
